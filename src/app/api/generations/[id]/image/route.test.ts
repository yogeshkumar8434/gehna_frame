import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { FindOwnedImage } from "@/lib/db/generation-types";
import { StorageError, type ImageStore } from "@/lib/storage/types";
import { createImageAccessHandler } from "./handler";

const OWNER = "0123456789abcdef01234567";
const OTHER = "ffffffffffffffffffffffff";
const GEN = "abcdefabcdefabcdefabcdef";
const KEY = `generated/${OWNER}/2b5d2c1e-8a0f-4a63-9a4b-6a3f3c0f9d11.png`;

/** Ownership store: only OWNER's generation exists. */
const findOwnedImage: FindOwnedImage = async ({ generationId, userId, variant }) =>
  generationId === GEN && userId === OWNER && variant === "generated"
    ? { key: KEY, mimeType: "image/png", jewelleryType: "jhumka earrings" }
    : null;

function store(overrides: Partial<ImageStore> = {}): ImageStore {
  return {
    async put() {},
    async delete() {},
    async exists(key) {
      return key === KEY;
    },
    async signedUrl(key, { downloadName } = {}) {
      return `https://s3.test/${key}?X-Amz-Expires=900${downloadName ? `&dl=${downloadName}` : ""}`;
    },
    ...overrides,
  };
}

function handler(userId: string | null, s = store()) {
  return createImageAccessHandler({ authenticate: async () => (userId ? { userId } : null), findOwnedImage, store: s });
}

const req = (query = "") => new Request(`http://localhost/api/generations/${GEN}/image${query}`);

describe("GET /api/generations/[id]/image", () => {
  it("requires a session", async () => {
    const response = await handler(null)(req(), GEN);
    assert.equal(response.status, 401);
  });

  it("redirects the owner to a 15-minute presigned URL", async () => {
    const response = await handler(OWNER)(req(), GEN);
    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), `https://s3.test/${KEY}?X-Amz-Expires=900`);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  });

  it("adds a download file name when asked", async () => {
    const response = await handler(OWNER)(req("?download=1"), GEN);
    assert.match(response.headers.get("location") ?? "", /dl=gehnaframe-jhumka-earrings\.png$/);
  });

  it("denies other users with the same 404 as a missing image", async () => {
    const response = await handler(OTHER)(req(), GEN);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("location"), null);
  });

  it("rejects malformed ids and variants", async () => {
    assert.equal((await handler(OWNER)(req(), "../../etc")).status, 404);
    assert.equal((await handler(OWNER)(req("?variant=secrets"), GEN)).status, 404);
  });

  it("returns 404 when the S3 object is gone", async () => {
    const response = await handler(OWNER, store({ exists: async () => false }))(req(), GEN);
    assert.equal(response.status, 404);
  });

  it("returns a generic 503 on storage errors", async () => {
    const failing = store({
      exists: async () => {
        throw new StorageError("credentials", "AWS credentials are not available to the server.");
      },
    });
    const response = await handler(OWNER, failing)(req(), GEN);
    assert.equal(response.status, 503);
    assert.doesNotMatch(await response.text(), /credential|AWS/i);
  });
});
