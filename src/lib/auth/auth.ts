import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin } from "better-auth/plugins";
import { dash } from "@better-auth/infra";
import { after } from "next/server";
import { ObjectId } from "mongodb";
import { db, mongoClient } from "@/lib/db/mongodb";
import { isGoogleAuthConfigured, serverEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { authAvailability } from "./availability";
import { captureServerEvent } from "@/lib/posthog/server";
import { actionEmail, sendEmail } from "./email";
import { grantSignupCreditsQuietly } from "@/lib/billing/signup-credits";

const env = serverEnv();

if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build" && !env.RESEND_API_KEY) {
  // Sign-up verification and password-reset emails cannot be delivered without it.
  console.error("[auth] RESEND_API_KEY is not set: verification and password-reset emails will fail.");
}

/**
 * Send after the response is flushed: the auth endpoint answers in the same
 * time whether or not an email goes out (no account enumeration by timing),
 * and the work still completes on serverless platforms.
 */
function sendLater(email: Parameters<typeof sendEmail>[0]) {
  after(() =>
    sendEmail(email).catch((error: unknown) => {
      logger.error("auth/email", "send failed", error);
    }),
  );
}

/**
 * Google has just proved this person owns `email`. If the only account on that
 * address is an email + password sign-up that was never verified, remove it so
 * Google sign-in creates a fresh, verified account.
 *
 * Safe: an unverified account can't sign in (requireEmailVerification), so it
 * holds no photos, credits or payments; and if someone else pre-registered the
 * victim's address, deleting their row is exactly what stops the takeover.
 * Better Auth itself still refuses to link Google into any unverified row.
 * Never throws: on any doubt the account is left alone.
 */
async function releaseUnverifiedEmail(email: string) {
  try {
    const ctx = await auth.$context;
    const found = await ctx.internalAdapter.findUserByEmail(email.toLowerCase(), { includeAccounts: true });
    if (!found || found.user.emailVerified) return;
    if (found.accounts.some((account) => account.providerId !== "credential")) return;
    // Belt and braces: never remove an account that has any credits or photos.
    const userId = new ObjectId(found.user.id);
    const [credits, photos] = await Promise.all([
      db.collection("credit_accounts").countDocuments({ userId }, { limit: 1 }),
      db.collection("generations").countDocuments({ userId }, { limit: 1 }),
    ]);
    if (credits || photos) return;
    await ctx.internalAdapter.deleteUserSessions(found.user.id);
    await ctx.internalAdapter.deleteAccounts(found.user.id);
    await ctx.internalAdapter.deleteUser(found.user.id);
    logger.warn("auth", "removed an unverified email sign-up so Google sign-in can create the account");
  } catch (error) {
    logger.error("auth", "could not release unverified email for Google sign-in", error);
  }
}

export const auth = betterAuth({
  appName: "GehnaFrame",
  // Failed OAuth flows land on the branded sign-in page (it shows "Google sign-in
  // didn't complete") instead of the homepage with a bare ?error= code.
  onAPIError: { errorURL: "/sign-in" },
  // Links in emails are built from this. NEXT_PUBLIC_SITE_URL is baked in at build
  // time, so links still point at https://gehnaframe.in if BETTER_AUTH_URL is unset.
  baseURL: env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, ""),
  secret: env.BETTER_AUTH_SECRET,
  // Passing the client enables transactions (Atlas clusters are replica sets).
  // The adapter creates the indexes Better Auth needs on its own collections.
  database: mongodbAdapter(db, { client: mongoClient }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      sendLater(
        actionEmail({
          to: user.email,
          subject: "Reset your GehnaFrame password",
          preheader: "Use this link within 1 hour to choose a new password.",
          heading: "Reset your password",
          name: user.name,
          intro: "We received a request to reset the password for your GehnaFrame account. Choose a new one with the button below.",
          action: "Reset Password",
          url,
          outro: "This link expires in 1 hour. If you didn't ask for a reset, you can ignore this email and your password won't change.",
        }),
      );
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    // Unverified users who try to sign in get a fresh link instead of a dead end.
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      sendLater(
        actionEmail({
          to: user.email,
          subject: "Verify your email address for GehnaFrame",
          preheader: "One click to confirm your email and start creating jewellery photoshoots.",
          heading: "Confirm your email",
          name: user.name,
          intro: "Welcome to GehnaFrame. Please confirm this is your email address to activate your account and start turning phone photos into studio-quality jewellery photographs.",
          action: "Verify Email Address",
          url,
          outro: "This link expires in 1 hour. If you didn't create an account, you can ignore this email.",
        }),
      );
    },
  },

  socialProviders: isGoogleAuthConfigured()
    ? {
        google: {
          clientId: env.GOOGLE_CLIENT_ID!,
          clientSecret: env.GOOGLE_CLIENT_SECRET!,
          prompt: "select_account",
          // Runs on the server with the ID token Google returned, before Better Auth
          // looks the email up: lets a new person who once started an email sign-up
          // (never verified) continue with Google instead of hitting "account not linked".
          mapProfileToUser: async (profile) => {
            if (profile.email && profile.email_verified) await releaseUnverifiedEmail(profile.email);
            return {};
          },
        },
      }
    : {},

  // Remote kill switches (PostHog flags, see src/lib/auth/availability.ts). The
  // auth pages hide paused options; this enforces the same rules on the API.
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const isGoogle = ctx.path === "/sign-in/social" && (ctx.body as { provider?: string } | undefined)?.provider === "google";
      const isEmailSignIn = ctx.path === "/sign-in/email";
      const isEmailSignUp = ctx.path === "/sign-up/email";
      if (!isGoogle && !isEmailSignIn && !isEmailSignUp) return;

      const open = await authAvailability();
      if (isGoogle && !open.google) {
        throw new APIError("SERVICE_UNAVAILABLE", {
          code: "GOOGLE_SIGN_IN_PAUSED",
          message: "Google sign-in is paused for a short while. Please use your email and password.",
        });
      }
      if ((isEmailSignIn || isEmailSignUp) && !open.email) {
        throw new APIError("SERVICE_UNAVAILABLE", {
          code: "EMAIL_SIGN_IN_PAUSED",
          message: "Email sign-in is paused for a short while. Please continue with Google.",
        });
      }
      if (isEmailSignUp && !open.signUps) {
        throw new APIError("SERVICE_UNAVAILABLE", {
          code: "SIGN_UPS_PAUSED",
          message: "New sign-ups are paused for a short while. Please try again later.",
        });
      }
    }),
  },

  // Product analytics (PostHog): sign-ups and sign-ins, keyed by the internal
  // user id. Fire-and-forget; never affects authentication.
  databaseHooks: {
    user: {
      create: {
        // "pause-sign-ups" also covers first-time Google sign-ins. Admin-created
        // users are always allowed.
        before: async (_user, ctx) => {
          if (ctx?.path?.startsWith("/admin")) return;
          if (!(await authAvailability()).signUps) {
            throw new APIError("SERVICE_UNAVAILABLE", {
              code: "SIGN_UPS_PAUSED",
              message: "New sign-ups are paused for a short while. Please try again later.",
            });
          }
        },
        after: async (user) => {
          captureServerEvent(user.id, "user_signed_up", {});
          // Google accounts arrive already verified: add the free sign-up credits now.
          if (user.emailVerified) await grantSignupCreditsQuietly(user, "google");
        },
      },
      update: {
        // Email accounts get their free sign-up credits when the address is verified.
        // Idempotent and once per email address (src/lib/billing/signup-credits.ts).
        after: async (user) => {
          if (user.emailVerified) await grantSignupCreditsQuietly(user, "verification");
        },
      },
    },
    session: {
      create: {
        // Last line of defence for the sign-in kill switches: every way of getting
        // a session passes through here (password sign-in, the auto sign-in after
        // clicking an email-verification link, the Google callback), so a paused
        // method can't be reached by a route the request hook doesn't list.
        // Admin actions (e.g. impersonation) are never blocked.
        before: async (_session, ctx) => {
          const path = ctx?.path ?? "";
          if (!path || path.startsWith("/admin")) return;
          const viaEmail = path === "/sign-in/email" || path === "/sign-up/email" || path === "/verify-email";
          const viaGoogle = path.startsWith("/callback/google") || path === "/sign-in/social";
          if (!viaEmail && !viaGoogle) return;
          const open = await authAvailability();
          if (viaEmail && !open.email) {
            throw new APIError("SERVICE_UNAVAILABLE", {
              code: "EMAIL_SIGN_IN_PAUSED",
              message: "Email sign-in is paused for a short while. Please continue with Google.",
            });
          }
          if (viaGoogle && !open.google) {
            throw new APIError("SERVICE_UNAVAILABLE", {
              code: "GOOGLE_SIGN_IN_PAUSED",
              message: "Google sign-in is paused for a short while. Please use your email and password.",
            });
          }
        },
        after: async (session) => {
          captureServerEvent(session.userId, "user_logged_in", {});
        },
      },
    },
  },

  // Persist rate-limit counters in MongoDB so limits hold across serverless instances.
  // (Better Auth enables rate limiting in production only.)
  rateLimit: { storage: "database" },

  plugins: [
    // Adds `role`, `banned`, `banReason`, `banExpires` to users and refuses new
    // sessions for blocked users. Blocking itself is done from /admin.
    admin({
      bannedUserMessage: "Your account has been suspended. Please contact support if you think this is a mistake.",
    }),
    // Better Auth Infrastructure dashboard (users, sessions, analytics). Only
    // active when a dashboard API key is configured, so local and CI runs work without it.
    ...(env.BETTER_AUTH_API_KEY ? [dash({ apiKey: env.BETTER_AUTH_API_KEY })] : []),
    // Must stay last: lets Server Actions set auth cookies through next/headers.
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
