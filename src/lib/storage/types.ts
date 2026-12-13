import type { AllowedMimeType } from "@/lib/agent/config";

/** Client-safe storage failure categories. Messages never include keys, bucket names or credentials. */
export type StorageErrorCode =
  | "not_configured" // AWS_REGION / AWS_S3_BUCKET missing or bucket not found
  | "credentials" // no AWS credentials available to the server
  | "access_denied" // IAM policy / bucket policy refused the request
  | "not_found" // object does not exist
  | "conflict" // key already exists (uploads never overwrite)
  | "unavailable"; // network / throttling / other S3 failure

export class StorageError extends Error {
  constructor(
    readonly code: StorageErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "StorageError";
  }
}

/** Private image storage. Implemented by S3 in production and by fakes in tests. */
export interface ImageStore {
  /** Upload bytes to a new key. Never overwrites an existing object. */
  put(key: string, data: Buffer, mimeType: AllowedMimeType): Promise<void>;
  /** Delete an object; missing objects are not an error. */
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  /**
   * Short-lived GET URL. Pass `downloadName` to make browsers save it as a file.
   * `stable` returns the same URL for ~10 minutes so browsers can reuse a cached copy.
   */
  signedUrl(key: string, options?: { downloadName?: string; stable?: boolean }): Promise<string>;
  /** Read an object (used to make previews of older photos). Optional for test fakes. */
  get?(key: string): Promise<Buffer>;
  /** Upload with a long browser cache lifetime (content at this key never changes). Optional for test fakes. */
  putImmutable?(key: string, data: Buffer, mimeType: AllowedMimeType): Promise<void>;
}
