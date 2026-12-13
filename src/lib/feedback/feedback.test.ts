import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FEEDBACK_MAX_PHOTOS, FEEDBACK_TEXT_MAX, parseFeedbackInput } from "./schema";
import { FEEDBACK_DAILY_LIMIT, submitPhotoFeedback, type FeedbackDeps, type NewFeedback, type OwnedPhoto } from "./service";

const OWNER = "0123456789abcdef01234567";
const OTHER = "ffffffffffffffffffffffff";
const id = (n: number) => n.toString(16).padStart(24, "a");
const TEXT = "The earrings lost their pearl drops.";

/** Generations: ids 1..8 belong to OWNER, id 9 to OTHER, id 10 is OWNER's but has no generated image. */
const PHOTOS: (OwnedPhoto & { userId: string; finished: boolean })[] = [
  ...Array.from({ length: 8 }, (_, i) => ({
    id: id(i + 1),
    userId: OWNER,
    finished: true,
    generatedImageKey: `generated/${OWNER}/k${i + 1}.png`,
    originalImageKey: `originals/${OWNER}/k${i + 1}.jpg`,
    style: "signature_studio",
    jewelleryType: "jhumka earrings",
  })),
  { id: id(9), userId: OTHER, finished: true, generatedImageKey: `generated/${OTHER}/x.png`, originalImageKey: null, style: null, jewelleryType: null },
  { id: id(10), userId: OWNER, finished: false, generatedImageKey: "", originalImageKey: null, style: null, jewelleryType: null },
];

function fakeDeps(overrides: Partial<FeedbackDeps> = {}) {
  const inserted: NewFeedback[] = [];
  const deps: FeedbackDeps = {
    async findOwnedPhotos(userId, ids) {
      return PHOTOS.filter((p) => ids.includes(p.id) && p.userId === userId && p.finished).map(({ id, generatedImageKey, originalImageKey, style, jewelleryType }) => ({
        id,
        generatedImageKey,
        originalImageKey,
        style,
        jewelleryType,
      }));
    },
    async countSince() {
      return 0;
    },
    async insert(feedback) {
      inserted.push(feedback);
      return "f".repeat(24);
    },
    now: () => new Date("2026-12-13T10:00:00Z"),
    ...overrides,
  };
  return { deps, inserted };
}

describe("feedback validation", () => {
  it("accepts a valid body, dedupes photo ids and trims text", () => {
    const result = parseFeedbackInput({ photoIds: [id(1), id(2), id(1)], reasons: ["wrong_colour"], text: `  ${TEXT}  ` });
    assert.equal(result.ok, true);
    if (result.ok) {
      assert.deepEqual(result.value.photoIds, [id(1), id(2)]);
      assert.equal(result.value.text, TEXT);
    }
  });

  it("caps photos at 5 (after deduping)", () => {
    const five = [1, 2, 3, 4, 5].map(id);
    assert.equal(parseFeedbackInput({ photoIds: [...five, id(1)], text: TEXT }).ok, true);
    const six = parseFeedbackInput({ photoIds: [...five, id(6)], text: TEXT });
    assert.deepEqual(six, { ok: false, code: "too_many_photos" });
    assert.equal(FEEDBACK_MAX_PHOTOS, 5);
  });

  it("requires at least one well-formed photo id", () => {
    assert.deepEqual(parseFeedbackInput({ photoIds: [], text: TEXT }), { ok: false, code: "no_photos" });
    assert.deepEqual(parseFeedbackInput({ text: TEXT }), { ok: false, code: "no_photos" });
    assert.deepEqual(parseFeedbackInput({ photoIds: ["generated/abc.png"], text: TEXT }), { ok: false, code: "invalid_photo" });
    assert.deepEqual(parseFeedbackInput({ photoIds: [{ $ne: null }], text: TEXT }), { ok: false, code: "invalid_photo" });
  });

  it("only accepts reasons from the fixed list, in list order", () => {
    assert.deepEqual(parseFeedbackInput({ photoIds: [id(1)], reasons: ["refund_please"], text: TEXT }), { ok: false, code: "invalid_reason" });
    assert.deepEqual(parseFeedbackInput({ photoIds: [id(1)], reasons: "wrong_colour", text: TEXT }), { ok: false, code: "invalid_reason" });
    const ok = parseFeedbackInput({ photoIds: [id(1)], reasons: ["other", "stones_wrong", "other"], text: TEXT });
    assert.equal(ok.ok, true);
    if (ok.ok) assert.deepEqual(ok.value.reasons, ["stones_wrong", "other"]);
    const none = parseFeedbackInput({ photoIds: [id(1)], text: TEXT });
    assert.equal(none.ok && none.value.reasons.length, 0);
  });

  it("requires at least 10 characters and caps the text at 1,000", () => {
    assert.deepEqual(parseFeedbackInput({ photoIds: [id(1)], text: "  too short " }), { ok: false, code: "text_short" });
    assert.deepEqual(parseFeedbackInput({ photoIds: [id(1)], text: 42 }), { ok: false, code: "text_short" });
    const long = parseFeedbackInput({ photoIds: [id(1)], text: "x".repeat(1500) });
    assert.equal(long.ok && long.value.text.length, FEEDBACK_TEXT_MAX);
    assert.deepEqual(parseFeedbackInput({ photoIds: [id(1)], text: "x".repeat(10_000) }), { ok: false, code: "text_long" });
  });

  it("rejects non-object bodies", () => {
    for (const body of [null, "text", [id(1)], 5]) assert.deepEqual(parseFeedbackInput(body), { ok: false, code: "invalid_request" });
  });
});

describe("submitPhotoFeedback", () => {
  it("stores the session user's own photos with their keys", async () => {
    const { deps, inserted } = fakeDeps();
    const result = await submitPhotoFeedback(deps, OWNER, { photoIds: [id(2), id(1)], reasons: ["warped"], text: TEXT, userId: OTHER }, "hi");
    assert.deepEqual(result, { ok: true, id: "f".repeat(24) });
    assert.equal(inserted.length, 1);
    assert.equal(inserted[0].userId, OWNER, "the user id in the body is ignored");
    assert.deepEqual(inserted[0].photos.map((p) => p.id), [id(2), id(1)]);
    assert.equal(inserted[0].photos[0].generatedImageKey, `generated/${OWNER}/k2.png`);
    assert.equal(inserted[0].locale, "hi");
  });

  it("refuses another user's photo, even mixed with the user's own", async () => {
    const { deps, inserted } = fakeDeps();
    assert.deepEqual(await submitPhotoFeedback(deps, OWNER, { photoIds: [id(9)], text: TEXT }, "en"), { ok: false, code: "photos_not_found" });
    assert.deepEqual(await submitPhotoFeedback(deps, OWNER, { photoIds: [id(1), id(9)], text: TEXT }, "en"), { ok: false, code: "photos_not_found" });
    assert.equal(inserted.length, 0);
  });

  it("refuses unknown ids and runs without a generated image", async () => {
    const { deps } = fakeDeps();
    assert.deepEqual(await submitPhotoFeedback(deps, OWNER, { photoIds: [id(99)], text: TEXT }, "en"), { ok: false, code: "photos_not_found" });
    assert.deepEqual(await submitPhotoFeedback(deps, OWNER, { photoIds: [id(10)], text: TEXT }, "en"), { ok: false, code: "photos_not_found" });
  });

  it("ignores rows a store returns for ids that were not asked for", async () => {
    const { deps, inserted } = fakeDeps({
      async findOwnedPhotos() {
        // A buggy store returning someone else's photo instead of the requested one.
        return [{ id: id(9), generatedImageKey: "generated/x.png", originalImageKey: null, style: null, jewelleryType: null }];
      },
    });
    assert.deepEqual(await submitPhotoFeedback(deps, OWNER, { photoIds: [id(1)], text: TEXT }, "en"), { ok: false, code: "photos_not_found" });
    assert.equal(inserted.length, 0);
  });

  it("enforces the 5-photo cap before touching the database", async () => {
    let lookups = 0;
    const { deps } = fakeDeps({
      async findOwnedPhotos() {
        lookups++;
        return [];
      },
    });
    const result = await submitPhotoFeedback(deps, OWNER, { photoIds: [1, 2, 3, 4, 5, 6].map(id), text: TEXT }, "en");
    assert.deepEqual(result, { ok: false, code: "too_many_photos" });
    assert.equal(lookups, 0);
  });

  it("stops at the daily limit", async () => {
    const { deps, inserted } = fakeDeps({ countSince: async () => FEEDBACK_DAILY_LIMIT });
    assert.deepEqual(await submitPhotoFeedback(deps, OWNER, { photoIds: [id(1)], text: TEXT }, "en"), { ok: false, code: "daily_limit" });
    assert.equal(inserted.length, 0);
  });

  it("falls back to English for an unknown locale", async () => {
    const { deps, inserted } = fakeDeps();
    await submitPhotoFeedback(deps, OWNER, { photoIds: [id(1)], text: TEXT }, "fr");
    assert.equal(inserted[0].locale, "en");
  });
});
