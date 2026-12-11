import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth/auth";
import { withApiMonitoring } from "@/lib/monitoring/api-monitor";

const handlers = toNextJsHandler(auth);

// Wrong passwords, unverified emails and rate limits are 4xx: logged as "info", never emailed.
export const GET = withApiMonitoring(handlers.GET);
export const POST = withApiMonitoring(handlers.POST);
