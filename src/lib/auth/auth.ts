import "server-only";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { dash } from "@better-auth/infra";
import { after } from "next/server";
import { db, mongoClient } from "@/lib/db/mongodb";
import { isGoogleAuthConfigured, serverEnv } from "@/lib/env";
import { actionEmail, sendEmail } from "./email";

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
      console.error("[auth/email] send failed:", error instanceof Error ? error.message : error);
    }),
  );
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
          outro: "This link expires in 1 hour. If you didn't ask for a reset, you can ignore this email — your password won't change.",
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
        },
      }
    : {},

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
