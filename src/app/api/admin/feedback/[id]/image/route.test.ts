import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ImageStore } from "@/lib/storage/types";
import { createFeedbackImageHandler, type FeedbackImageDeps } from "./handler";

const OWNER = "0123456789abcdef01234567";
const FEEDBACK = "abcdefabcdefabcdefabcdef";
const GEN = "0123456789abcdef0123abcd";
const GENERATED = `generated/${OWNER}/2b5d2c1e-8a0f-4a63-9a4b-6a3f3c0f9d11.png`;
const ORIGINAL = `originals/${OWNER}/3c6e3d2f-9b1a-4b74-8b5c-7b4a4d1a0e22.jpg`;

const store: ImageStore = {
  async put() {},
  async delete() {},
  async exists(key) {
    return key === GENERATED || key === ORIGINAL;
  },
  async signedUrl(key) {
    return `https://s3.test/${key}?X-Amz-Expires=900`;
  },
};

function handler(overrides: Partial<FeedbackImageDeps> = {}) {
  return createFeedbackImageHandler({
    isAdmin: async () => true,
    findFeedbackPhoto: async (fid, gid) => (fid === FEEDBACK && gid === GEN ? { userId: OWNER, generatedImageKey: GENERATED, originalImageKey: ORIGINAL } : null),
    store,
    ...overrides,
  });
}

const url = (query: string) => new Request(`https://gehnaframe.test/api/admin/feedback/${FEEDBACK}/image?${query}`);

describe("admin feedback image route", () => {
  it("404s for anyone who is not an admin", async () => {
    const res = await handler({ isAdmin: async () => false })(url(`photo=${GEN}`), FEEDBACK);
    assert.equal(res.status, 404);
  });

  it("redirects an admin to the generated and original images", async () => {
    const generated = await handler()(url(`photo=${GEN}&variant=generated`), FEEDBACK);
    assert.equal(generated.status, 302);
    assert.ok(generated.headers.get("location")?.includes(GENERATED));
    const original = await handler()(url(`photo=${GEN}&variant=original`), FEEDBACK);
    assert.ok(original.headers.get("location")?.includes(ORIGINAL));
  });

  it("only serves photos attached to that feedback", async () => {
    const res = await handler()(url(`photo=ffffffffffffffffffffffff`), FEEDBACK);
    assert.equal(res.status, 404);
  });

  it("refuses stored keys that don't match the photo owner", async () => {
    const res = await handler({
      findFeedbackPhoto: async () => ({ userId: "ffffffffffffffffffffffff", generatedImageKey: GENERATED, originalImageKey: null }),
    })(url(`photo=${GEN}`), FEEDBACK);
    assert.equal(res.status, 404);
  });

  it("rejects malformed ids and variants", async () => {
    assert.equal((await handler()(url(`photo=${GEN}&variant=logo`), FEEDBACK)).status, 404);
    assert.equal((await handler()(url(`photo=../x`), FEEDBACK)).status, 404);
    assert.equal((await handler()(url(`photo=${GEN}`), "not-an-id")).status, 404);
  });
});
