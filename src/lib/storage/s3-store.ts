import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { StorageError, type ImageStore } from "./types";

/** Presigned GET URLs live 15 minutes. */
export const SIGNED_URL_TTL_SECONDS = 15 * 60;
/** Stable URLs are signed at the start of a 10-minute window, so they stay valid at least 15 minutes. */
const STABLE_WINDOW_MS = 10 * 60 * 1000;

type S3Error = { name?: string; Code?: string; $metadata?: { httpStatusCode?: number } };

/** Map SDK errors to safe categories; never surface SDK messages (they can include bucket/key names). */
export function toStorageError(error: unknown): StorageError {
  if (error instanceof StorageError) return error;
  const e = (error ?? {}) as S3Error;
  const name = e.name ?? e.Code ?? "";
  const status = e.$metadata?.httpStatusCode;
  if (name === "CredentialsProviderError" || /credential/i.test(name)) {
    return new StorageError("credentials", "AWS credentials are not available to the server.");
  }
  if (name === "NoSuchBucket") return new StorageError("not_configured", "The configured S3 bucket does not exist.");
  if (name === "NotFound" || name === "NoSuchKey" || status === 404) return new StorageError("not_found", "Image not found.");
  if (name === "PreconditionFailed" || status === 412) return new StorageError("conflict", "Image key already exists.");
  if (name === "AccessDenied" || name === "Forbidden" || status === 403) {
    return new StorageError("access_denied", "S3 denied the request (check the IAM policy).");
  }
  return new StorageError("unavailable", `S3 request failed (${name || status || "unknown"}).`);
}

export type S3Settings = { region: string; bucket: string };

/** Content-Disposition with a safe ASCII fallback name and an RFC 5987 UTF-8 name. */
function attachment(name: string): string {
  const ascii = name.replace(/[^\w.-]+/g, "_").slice(0, 100) || "image";
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name.slice(0, 100))}`;
}

/**
 * S3-backed store. Credentials come from the AWS SDK default provider chain:
 * env vars, AWS_PROFILE / SSO / ~/.aws (local), or the IAM role of the
 * runtime (production). None are read or passed by this code.
 */
export function createS3ImageStore(getSettings: () => S3Settings, client?: S3Client): ImageStore {
  let resolved: { client: S3Client; bucket: string } | undefined;
  const get = () => {
    if (resolved) return resolved;
    const { region, bucket } = getSettings();
    resolved = { client: client ?? new S3Client({ region }), bucket };
    return resolved;
  };

  async function upload(key: string, data: Buffer, mimeType: string, cacheControl: string) {
    try {
      const { client, bucket } = get();
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: data,
          ContentType: mimeType,
          ContentLength: data.length,
          ServerSideEncryption: "AES256",
          CacheControl: cacheControl,
          // Fail instead of overwriting if the key somehow exists.
          IfNoneMatch: "*",
        }),
      );
    } catch (error) {
      throw toStorageError(error);
    }
  }

  return {
    put: (key, data, mimeType) => upload(key, data, mimeType, "private, max-age=900"),

    // Previews never change once written; let the browser keep them for a week.
    putImmutable: (key, data, mimeType) => upload(key, data, mimeType, "private, max-age=604800, immutable"),

    async get(key) {
      try {
        const { client, bucket } = get();
        const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
        if (!response.Body) throw new StorageError("not_found", "Image not found.");
        return Buffer.from(await response.Body.transformToByteArray());
      } catch (error) {
        throw toStorageError(error);
      }
    },

    async delete(key) {
      try {
        const { client, bucket } = get();
        await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      } catch (error) {
        const storageError = toStorageError(error);
        if (storageError.code !== "not_found") throw storageError;
      }
    },

    async exists(key) {
      try {
        const { client, bucket } = get();
        await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
        return true;
      } catch (error) {
        const storageError = toStorageError(error);
        if (storageError.code === "not_found") return false;
        throw storageError;
      }
    },

    async signedUrl(key, { downloadName, stable } = {}) {
      try {
        const { client, bucket } = get();
        const signingDate = stable ? new Date(Math.floor(Date.now() / STABLE_WINDOW_MS) * STABLE_WINDOW_MS) : undefined;
        return await getSignedUrl(
          client,
          new GetObjectCommand({
            Bucket: bucket,
            Key: key,
            ...(downloadName ? { ResponseContentDisposition: attachment(downloadName) } : {}),
          }),
          signingDate
            ? { expiresIn: SIGNED_URL_TTL_SECONDS + STABLE_WINDOW_MS / 1000, signingDate }
            : { expiresIn: SIGNED_URL_TTL_SECONDS },
        );
      } catch (error) {
        throw toStorageError(error);
      }
    },
  };
}
