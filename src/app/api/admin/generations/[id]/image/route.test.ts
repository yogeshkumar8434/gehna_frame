import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ImageStore } from "@/lib/storage/types";
import { createAdminImageHandler, type AdminImageDeps } from "./handler";

const OWNER = "0123456789abcdef01234567";
const GEN = "0123456789abcdef0123abcd";
const GENERATED = `generated/${OWNER}/2b5d2c1e-8a0f-4a63-9a4b-6a3f3c0f9d11.png`;
const PREVIEW = `generated/${OWNER}/2b5d2c1e-8a0f-4a63-9a4b-6a3f3c0f9d11-preview.webp`;
const ORIGINAL = `originals/${OWNER}/3c6e3d2f-9b1a-4b74-8b5c-7b4a4d1a0e22.jpg`;

function setup(overrides: Partial<AdminImageDeps> = {}, existing = [GENERATED, PREVIEW, ORIGINAL]) {
  const views: string[] = [];
  const store: ImageStore = {
    async put() {},
    async delete() {},
    async exists(key) {
      return existing.includes(key);
    },
    async signedUrl(key) {
      return `https://s3.test/${key}`;
    },
  };
  const handler = createAdminImageHandler({
    getAdmin: async () => ({ id: "admin", email: "admin@example.com" }),
    findPhoto: async (id) => (id === GEN ? { userId: OWNER, generatedImageKey: GENERATED, originalImageKey: ORIGINAL } : null),
    recordView: async (_admin, userId, id, image) => void views.push(`${userId}/${id}/${image}`),
    store,
    ...overrides,
  });
  const get = (variant: string, id = GEN) => handler(new Request(`https://gehnaframe.test/api/admin/generations/${id}/image?variant=${variant}`), id);
  return { get, views };
}

describe("admin photo image route", () => {
  it("404s for anyone who is not an admin, without logging a view", async () => {
    const { get, views } = setup({ getAdmin: async () => null });
    assert.equal((await get("generated")).status, 404);
    assert.deepEqual(views, []);
  });

  it("opens the generated and uploaded images and audits each", async () => {
    const { get, views } = setup();
    const generated = await get("generated");
    assert.equal(generated.status, 302);
    assert.equal(generated.headers.get("location"), `https://s3.test/${GENERATED}`);
    assert.equal((await get("original")).headers.get("location"), `https://s3.test/${ORIGINAL}`);
    assert.deepEqual(views, [`${OWNER}/${GEN}/generated`, `${OWNER}/${GEN}/original`]);
  });

  it("serves list previews without an audit entry, but audits the full-size fallback", async () => {
    const withPreview = setup();
    assert.equal((await withPreview.get("preview")).headers.get("location"), `https://s3.test/${PREVIEW}`);
    assert.deepEqual(withPreview.views, []);
    const without = setup({}, [GENERATED]);
    assert.equal((await without.get("preview")).headers.get("location"), `https://s3.test/${GENERATED}`);
    assert.equal(without.views.length, 1);
  });

  it("does not serve the image when the view can't be audited", async () => {
    const { get } = setup({
      recordView: async () => {
        throw new Error("db down");
      },
    });
    assert.equal((await get("original")).status, 503);
  });

  it("404s for missing images, foreign keys, bad ids and unknown variants", async () => {
    assert.equal((await setup({}, []).get("original")).status, 404);
    const deleted = setup({ findPhoto: async () => ({ userId: OWNER, generatedImageKey: null, originalImageKey: null }) });
    assert.equal((await deleted.get("generated")).status, 404);
    const foreign = setup({ findPhoto: async () => ({ userId: "ffffffffffffffffffffffff", generatedImageKey: GENERATED, originalImageKey: null }) });
    assert.equal((await foreign.get("generated")).status, 404);
    assert.equal((await setup().get("generated", "not-an-id")).status, 404);
    assert.equal((await setup().get("logo")).status, 404);
  });
});
