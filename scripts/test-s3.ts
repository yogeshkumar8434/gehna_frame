/**
 * Live S3 smoke test (no Gemini calls, no database):
 *   npm run test:s3
 *
 * Uses AWS_REGION / AWS_S3_BUCKET from .env.local and the AWS SDK default
 * credential chain (e.g. `AWS_PROFILE=gehnaframe-dev npm run test:s3`).
 * Uploads a tiny PNG to originals/smoke-test/…, checks it exists, downloads it
 * through a presigned URL, confirms an unsigned request is denied, then
 * deletes it.
 */
import { createS3ImageStore } from "../src/lib/storage/s3-store";
import { newImageKey } from "../src/lib/storage/image-keys";
import { tinyPng } from "../src/lib/storage/test-images";

const region = process.env.AWS_REGION;
const bucket = process.env.AWS_S3_BUCKET;
function step(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) process.exitCode = 1;
}

async function main(region: string, bucket: string) {
  const store = createS3ImageStore(() => ({ region, bucket }));
  const key = newImageKey("original", "smoke-test", "image/png");
  const data = tinyPng(16, 16);

  try {
    await store.put(key, data, "image/png");
    step("upload (SSE-S3, no overwrite)", true);

    step("object exists", await store.exists(key));

    const url = await store.signedUrl(key, { downloadName: "smoke-test.png" });
    step("presigned URL expires in 15 minutes", new URL(url).searchParams.get("X-Amz-Expires") === "900");
    const download = await fetch(url);
    const bytes = Buffer.from(await download.arrayBuffer());
    step("download via presigned URL", download.ok && bytes.equals(data), `${download.status}, ${bytes.length} bytes`);
    step("served as attachment", /attachment/.test(download.headers.get("content-disposition") ?? ""));
    step(
      "encrypted at rest",
      download.headers.get("x-amz-server-side-encryption") !== null,
      download.headers.get("x-amz-server-side-encryption") ?? "missing",
    );

    const unsigned = await fetch(url.split("?")[0]);
    step("unsigned request is denied (bucket is private)", unsigned.status === 403, String(unsigned.status));

    let overwriteBlocked = false;
    try {
      await store.put(key, data, "image/png");
    } catch {
      overwriteBlocked = true;
    }
    step("existing keys are never overwritten", overwriteBlocked);
  } catch (error) {
    step("S3 request", false, error instanceof Error ? `${error.name}: ${error.message}` : String(error));
  } finally {
    await store.delete(key).catch(() => {});
    step("cleanup", !(await store.exists(key).catch(() => true)));
  }
}

if (!region || !bucket) {
  console.error("Set AWS_REGION and AWS_S3_BUCKET in .env.local first.");
  process.exitCode = 1;
} else {
  void main(region, bucket);
}
