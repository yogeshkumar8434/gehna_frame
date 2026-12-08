import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { S3Client } from "@aws-sdk/client-s3";
import { isCompleteImage, verifiedImageMime } from "./image-integrity";
import { isOwnedImageKey, newImageKey } from "./image-keys";
import { createS3ImageStore, SIGNED_URL_TTL_SECONDS } from "./s3-store";
import { tinyJpeg, tinyPng } from "./test-images";
import { StorageError } from "./types";

const USER = "0123456789abcdef01234567";

describe("image keys", () => {
  it("uses the prefix, user id, a UUID and the sniffed extension", () => {
    const key = newImageKey("original", USER, "image/png");
    assert.match(key, /^originals\/0123456789abcdef01234567\/[0-9a-f-]{36}\.png$/);
    assert.match(newImageKey("generated", USER, "image/jpeg"), /^generated\/[^/]+\/[0-9a-f-]{36}\.jpg$/);
    assert.notEqual(key, newImageKey("original", USER, "image/png"));
  });

  it("only accepts keys of the right shape for this user and variant", () => {
    const key = newImageKey("generated", USER, "image/webp");
    assert.equal(isOwnedImageKey(key, "generated", USER), true);
    assert.equal(isOwnedImageKey(key, "original", USER), false);
    assert.equal(isOwnedImageKey(key, "generated", "ffffffffffffffffffffffff"), false);
    assert.equal(isOwnedImageKey(`${key}/../x`, "generated", USER), false);
    assert.equal(isOwnedImageKey("generated/../originals/x.png", "generated", USER), false);
  });

  it("rejects unsafe user ids", () => {
    assert.throws(() => newImageKey("original", "../other", "image/png"));
  });
});

describe("image integrity", () => {
  it("accepts complete PNG and JPEG data", () => {
    assert.equal(verifiedImageMime(tinyPng()), "image/png");
    assert.equal(verifiedImageMime(tinyJpeg()), "image/jpeg");
  });

  it("rejects truncated or mislabelled data", () => {
    const png = tinyPng();
    assert.equal(verifiedImageMime(png.subarray(0, png.length - 5)), null);
    assert.equal(verifiedImageMime(tinyJpeg().subarray(0, 8)), null);
    assert.equal(isCompleteImage(png, "image/jpeg"), false);
    assert.equal(verifiedImageMime(Buffer.from("not an image")), null);
  });

  it("checks the WebP RIFF length", () => {
    const body = Buffer.concat([Buffer.from("WEBPVP8 "), Buffer.alloc(8)]);
    const header = Buffer.alloc(8);
    header.write("RIFF", 0, "ascii");
    header.writeUInt32LE(body.length, 4);
    const webp = Buffer.concat([header, body]);
    assert.equal(verifiedImageMime(webp), "image/webp");
    assert.equal(verifiedImageMime(webp.subarray(0, webp.length - 4)), null);
  });
});

/** Real S3Client with fake static credentials (signing works offline); `send` is stubbed. */
function mockedStore(send: (command: { constructor: { name: string }; input: Record<string, unknown> }) => unknown) {
  const client = new S3Client({
    region: "ap-southeast-2",
    credentials: { accessKeyId: "AKIDEXAMPLE", secretAccessKey: "test-secret" },
  });
  const calls: { name: string; input: Record<string, unknown> }[] = [];
  client.send = (async (command: { constructor: { name: string }; input: Record<string, unknown> }) => {
    calls.push({ name: command.constructor.name, input: command.input });
    return send(command);
  }) as unknown as S3Client["send"];
  const store = createS3ImageStore(() => ({ region: "ap-southeast-2", bucket: "test-bucket" }), client);
  return { store, calls };
}

function awsError(name: string, httpStatusCode: number) {
  return Object.assign(new Error(`${name}: secret detail about test-bucket/key`), { name, $metadata: { httpStatusCode } });
}

describe("S3 image store (mocked)", () => {
  it("uploads privately with SSE, the real content type and no overwrite", async () => {
    const { store, calls } = mockedStore(() => ({}));
    const data = tinyPng();
    await store.put("originals/u/x.png", data, "image/png");
    assert.equal(calls[0].name, "PutObjectCommand");
    const input = calls[0].input;
    assert.equal(input.Bucket, "test-bucket");
    assert.equal(input.Key, "originals/u/x.png");
    assert.equal(input.ContentType, "image/png");
    assert.equal(input.ServerSideEncryption, "AES256");
    assert.equal(input.IfNoneMatch, "*");
    assert.equal(input.ACL, undefined);
    assert.equal(input.Body, data, "bytes are uploaded unchanged");
  });

  it("maps S3 errors to safe categories without leaking details", async () => {
    const cases: [string, number, string][] = [
      ["AccessDenied", 403, "access_denied"],
      ["CredentialsProviderError", 0, "credentials"],
      ["NoSuchBucket", 404, "not_configured"],
      ["PreconditionFailed", 412, "conflict"],
      ["SlowDown", 503, "unavailable"],
    ];
    for (const [name, status, code] of cases) {
      const { store } = mockedStore(() => {
        throw awsError(name, status);
      });
      await assert.rejects(store.put("k", tinyPng(), "image/png"), (error: unknown) => {
        assert.ok(error instanceof StorageError);
        assert.equal(error.code, code);
        assert.doesNotMatch(error.message, /test-bucket|secret/);
        return true;
      });
    }
  });

  it("reports missing configuration", async () => {
    const store = createS3ImageStore(() => {
      throw new StorageError("not_configured", "Image storage is not configured.");
    });
    await assert.rejects(store.put("k", tinyPng(), "image/png"), { code: "not_configured" });
  });

  it("treats missing objects as absent / already deleted", async () => {
    const { store } = mockedStore(() => {
      throw awsError("NotFound", 404);
    });
    assert.equal(await store.exists("k"), false);
    await store.delete("k");
  });

  it("signs 15-minute GET URLs, with attachment disposition for downloads", async () => {
    const { store, calls } = mockedStore(() => ({}));
    const preview = new URL(await store.signedUrl("generated/u/x.png"));
    assert.match(preview.host, /^test-bucket\.s3\.ap-southeast-2\.amazonaws\.com$/);
    assert.equal(preview.pathname, "/generated/u/x.png");
    assert.equal(preview.searchParams.get("X-Amz-Expires"), String(SIGNED_URL_TTL_SECONDS));
    assert.equal(SIGNED_URL_TTL_SECONDS, 900);
    assert.equal(preview.searchParams.get("response-content-disposition"), null);

    const download = new URL(await store.signedUrl("generated/u/x.png", { downloadName: "gehnaframe-ring.png" }));
    assert.match(download.searchParams.get("response-content-disposition") ?? "", /^attachment; filename="gehnaframe-ring\.png"/);
    assert.equal(calls.length, 0, "signing makes no network calls");
  });
});
