import "server-only";
import { serverEnv } from "@/lib/env";
import { createS3ImageStore, type S3Settings } from "./s3-store";
import { StorageError } from "./types";

function settings(): S3Settings {
  const { AWS_REGION, AWS_S3_BUCKET } = serverEnv();
  if (!AWS_REGION || !AWS_S3_BUCKET) {
    throw new StorageError("not_configured", "Image storage is not configured (set AWS_REGION and AWS_S3_BUCKET).");
  }
  return { region: AWS_REGION, bucket: AWS_S3_BUCKET };
}

/**
 * The app's private image store. The S3 client is created on first use with
 * the AWS SDK default credential chain (AWS_PROFILE / SSO / ~/.aws locally,
 * the runtime's IAM role in production). No credentials are read here.
 */
export const imageStore = createS3ImageStore(settings);
