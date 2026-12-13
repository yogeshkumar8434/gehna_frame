import assert from "node:assert/strict";
import { describe, it } from "node:test";
import sharp from "sharp";
import { applyLogo, chooseTreatment } from "./apply-logo";
import { LOGO_MAX_BYTES, LogoError, normaliseLogo } from "./logo";
import { isOwnedLogoKey, newLogoKey } from "./logo-keys";
import { logoPlacement } from "./placement";
import { isProfileComplete, maskMobile, nationalMobile, parseBusinessDetails } from "@/lib/profile/validation";
import { INDIAN_STATES } from "@/lib/profile/states";

type RGBA = { r: number; g: number; b: number; alpha?: number };

function solid(width: number, height: number, color: RGBA, channels: 3 | 4 = 3) {
  return sharp({ create: { width, height, channels, background: { alpha: 1, ...color } } });
}

/** A transparent canvas with an opaque square in the middle (a "logo" with empty edges). */
async function transparentLogo(canvas: number, inner: number, color: RGBA = { r: 20, g: 20, b: 20 }) {
  const mark = await solid(inner, inner, color, 4).png().toBuffer();
  const offset = Math.round((canvas - inner) / 2);
  return sharp({ create: { width: canvas, height: canvas, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: mark, left: offset, top: offset }])
    .png()
    .toBuffer();
}

async function pixel(data: Buffer, x: number, y: number) {
  const { data: raw, info } = await sharp(data).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const o = (y * info.width + x) * 4;
  return { r: raw[o], g: raw[o + 1], b: raw[o + 2], a: raw[o + 3] };
}

async function rejects(bytes: Buffer, code: string) {
  await assert.rejects(normaliseLogo(bytes), (error: unknown) => error instanceof LogoError && error.code === code);
}

describe("normaliseLogo", () => {
  it("refuses SVG, GIF and random bytes", async () => {
    await rejects(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>'), "unsupported_type");
    await rejects(Buffer.from("GIF89a\x01\x00\x01\x00\x00\x00\x00;", "binary"), "unsupported_type");
    await rejects(Buffer.from("hello world, not an image"), "unsupported_type");
  });

  it("refuses files over 2 MB before decoding", async () => {
    const big = Buffer.alloc(LOGO_MAX_BYTES + 1);
    big.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    await rejects(big, "too_large");
  });

  it("refuses a truncated PNG and a tiny image", async () => {
    const png = await solid(200, 200, { r: 10, g: 10, b: 10 }).png().toBuffer();
    await rejects(png.subarray(0, 40), "unreadable");
    await rejects(await solid(20, 20, { r: 10, g: 10, b: 10 }).png().toBuffer(), "too_small");
  });

  it("trims transparent edges and outputs PNG with alpha", async () => {
    const result = await normaliseLogo(await transparentLogo(400, 200));
    const meta = await sharp(result.data).metadata();
    assert.equal(meta.format, "png");
    assert.equal(meta.hasAlpha, true);
    assert.equal(result.hasTransparency, true);
    // 200 px mark + 1% padding each side.
    assert.ok(result.width >= 200 && result.width <= 206, `width ${result.width}`);
    assert.ok(result.height >= 200 && result.height <= 206, `height ${result.height}`);
  });

  it("fits big logos inside 800 x 800", async () => {
    const result = await normaliseLogo(await solid(2000, 1000, { r: 120, g: 30, b: 30 }).jpeg().toBuffer());
    assert.equal(result.width, 800);
    assert.equal(result.height, 400);
  });

  it("only trims a plain white frame on JPEGs, keeping a margin", async () => {
    const mark = await solid(200, 100, { r: 30, g: 30, b: 30 }).png().toBuffer();
    const jpeg = await solid(600, 600, { r: 255, g: 255, b: 255 })
      .composite([{ input: mark, left: 200, top: 250 }])
      .jpeg({ quality: 95 })
      .toBuffer();
    const result = await normaliseLogo(jpeg);
    assert.ok(result.width > 200 && result.width < 260, `width ${result.width}`);
    assert.ok(result.height > 100 && result.height < 160, `height ${result.height}`);

    // A photo-like JPEG (dark corners) is not trimmed at all.
    const photo = await solid(300, 200, { r: 90, g: 60, b: 40 }).jpeg().toBuffer();
    const kept = await normaliseLogo(photo);
    assert.deepEqual([kept.width, kept.height], [300, 200]);
  });
});

describe("logoPlacement", () => {
  it("defaults to small: a wide logo is 11% of the width, with a 3% margin", () => {
    const p = logoPlacement(2000, 2000, 400, 100);
    assert.equal(p.margin, 60);
    assert.equal(p.width, 220);
    assert.equal(p.height, 55);
    assert.equal(p.left, 2000 - 60 - 220);
    assert.equal(p.top, 2000 - 60 - 55);
  });

  it("limits square and tall logos by height, so they don't dominate the photo", () => {
    // The 1932 px square photo from the user's report: a square mark is now ~126 px, not ~310 px.
    const square = logoPlacement(1932, 1932, 500, 500);
    assert.equal(square.height, Math.round(1932 * 0.065));
    assert.equal(square.width, square.height);
    const tall = logoPlacement(1920, 1080, 100, 200);
    assert.equal(tall.height, Math.round(1080 * 0.065));
  });

  it("grows with medium and large, and stays inside the photo", () => {
    const small = logoPlacement(2000, 2000, 1, 1, "small");
    const medium = logoPlacement(2000, 2000, 1, 1, "medium");
    const large = logoPlacement(2000, 2000, 1, 1, "large");
    assert.ok(small.width < medium.width && medium.width < large.width);
    assert.equal(large.height, Math.round(2000 * 0.12));
    for (const p of [small, medium, large]) assert.ok(p.left >= p.margin && p.top >= p.margin);
  });

  it("keeps tiny photos readable and ignores unknown sizes", () => {
    assert.equal(logoPlacement(300, 300, 100, 50).width, 48);
    assert.deepEqual(logoPlacement(2000, 2000, 1, 1, "huge" as never), logoPlacement(2000, 2000, 1, 1));
  });
});

describe("applyLogo", () => {
  it("keeps size and format, and draws only in the bottom-right corner", async () => {
    const logo = (await normaliseLogo(await transparentLogo(300, 200, { r: 200, g: 20, b: 20 }))).data;
    for (const [format, expected] of [
      ["png", "png"],
      ["jpeg", "jpeg"],
      ["webp", "webp"],
    ] as const) {
      const photo = await solid(1200, 900, { r: 240, g: 240, b: 240 })[format]().toBuffer();
      const out = await applyLogo(photo, logo);
      assert.notEqual(out, photo);
      const meta = await sharp(out).metadata();
      assert.equal(meta.format, expected);
      assert.deepEqual([meta.width, meta.height], [1200, 900]);

      const p = logoPlacement(1200, 900, 1, 1);
      const centre = await pixel(out, p.left + Math.round(p.width / 2), p.top + Math.round(p.height / 2));
      assert.ok(centre.r > 150 && centre.g < 90, `${format}: logo colour in the corner ${JSON.stringify(centre)}`);
      const topLeft = await pixel(out, 10, 10);
      assert.ok(Math.abs(topLeft.r - 240) < 6 && Math.abs(topLeft.g - 240) < 6, `${format}: rest unchanged`);
    }
  });

  it("adds a backing plate when the logo blends into the corner", async () => {
    // An "L" shaped dark mark: about half the logo is transparent.
    const bar = (w: number, h: number) => solid(w, h, { r: 30, g: 30, b: 30 }, 4).png().toBuffer();
    const lShape = await sharp({ create: { width: 200, height: 200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([
        { input: await bar(60, 200), left: 0, top: 0 },
        { input: await bar(200, 60), left: 0, top: 140 },
      ])
      .png()
      .toBuffer();
    const logo = (await normaliseLogo(lShape)).data;
    const photo = await solid(1000, 1000, { r: 25, g: 25, b: 25 }).png().toBuffer();
    const out = await applyLogo(photo, logo);
    const p = logoPlacement(1000, 1000, 1, 1);
    // In the plate's bottom padding, below the logo: lighter than the photo.
    const edge = await pixel(out, 1000 - p.margin - Math.round(p.width / 2), 1000 - p.margin - 2);
    assert.ok(edge.r > 120, `plate visible ${JSON.stringify(edge)}`);
  });

  it("draws a soft halo (no box) for medium contrast", async () => {
    const warnings: string[] = [];
    const ring = await sharp(
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><circle cx="100" cy="100" r="80" fill="none" stroke="#3a2a10" stroke-width="16"/></svg>'),
    )
      .png()
      .toBuffer();
    const logo = (await normaliseLogo(ring)).data;
    const photo = await solid(1000, 1000, { r: 150, g: 110, b: 75 }).png().toBuffer();
    const out = await applyLogo(photo, logo, { onWarning: (m) => warnings.push(m) });
    assert.deepEqual(warnings, []);
    assert.notEqual(out, photo);
    const p = logoPlacement(1000, 1000, 1, 1);
    // Centre of the ring is empty: the photo shows through (no plate).
    const centre = await pixel(out, p.left + Math.round(p.width / 2), p.top + Math.round(p.height / 2));
    assert.ok(Math.abs(centre.r - 150) < 12, `no plate ${JSON.stringify(centre)}`);
  });

  it("returns the original bytes on odd input instead of throwing", async () => {
    const warnings: string[] = [];
    const onWarning = (m: string) => warnings.push(m);
    const garbage = Buffer.from("not an image");
    assert.equal(await applyLogo(garbage, garbage, { onWarning }), garbage);
    const photo = await solid(400, 300, { r: 200, g: 200, b: 200 }).png().toBuffer();
    assert.equal(await applyLogo(photo, Buffer.from("broken logo"), { onWarning }), photo);
    assert.equal(warnings.length, 2);
  });

  it("chooses the lightest treatment that keeps the logo readable", () => {
    assert.equal(chooseTreatment({ luma: 0.1, coverage: 0.4 }, { luma: 0.9, spread: 0.05 }), "none");
    assert.equal(chooseTreatment({ luma: 0.3, coverage: 0.4 }, { luma: 0.55, spread: 0.05 }), "shadow");
    assert.equal(chooseTreatment({ luma: 0.5, coverage: 0.4 }, { luma: 0.55, spread: 0.05 }), "plate");
    assert.equal(chooseTreatment({ luma: 0.9, coverage: 1 }, { luma: 0.1, spread: 0.3 }), "none");
  });
});

describe("logo keys", () => {
  it("are per user and checked before use", () => {
    const key = newLogoKey("0123456789abcdef01234567");
    assert.match(key, /^logos\/0123456789abcdef01234567\/[0-9a-f-]{36}\.png$/);
    assert.equal(isOwnedLogoKey(key, "0123456789abcdef01234567"), true);
    assert.equal(isOwnedLogoKey(key, "ffffffffffffffffffffffff"), false);
    assert.equal(isOwnedLogoKey("logos/../generated/x.png", "0123456789abcdef01234567"), false);
    assert.throws(() => newLogoKey("../x"));
  });
});

describe("business profile validation", () => {
  it("normalises Indian mobile numbers", () => {
    for (const raw of ["9876543210", "+91 98765 43210", "+91-98765-43210", "09876543210", "919876543210"]) {
      assert.equal(nationalMobile(raw), "9876543210", raw);
    }
    for (const raw of ["5876543210", "98765", "+1 9876543210", "98765432101"]) assert.equal(nationalMobile(raw), null, raw);
    assert.equal(maskMobile("+919876543210"), "+91 98******10");
  });

  it("requires shop name, mobile and state; city/address/pincode are optional", () => {
    const empty = parseBusinessDetails({});
    assert.equal(empty.ok, false);
    if (!empty.ok) assert.deepEqual(empty.errors, { shopName: "required", mobile: "required", state: "required" });

    const ok = parseBusinessDetails({ shopName: "  Shree   Jewellers ", mobile: "98765 43210", state: "RJ", city: "", address: " ", pincode: "" });
    assert.equal(ok.ok, true);
    if (ok.ok) assert.deepEqual(ok.value, { shopName: "Shree Jewellers", mobile: "+919876543210", state: "RJ", city: null, address: null, pincode: null });

    const bad = parseBusinessDetails({ shopName: "A", mobile: "12345", state: "XX", city: "c".repeat(61), address: "a".repeat(201), pincode: "012345" });
    assert.equal(bad.ok, false);
    if (!bad.ok) {
      assert.deepEqual(bad.errors, {
        shopName: "tooShort",
        mobile: "invalidMobile",
        state: "invalidState",
        city: "tooLong",
        address: "tooLong",
        pincode: "invalidPincode",
      });
    }
  });

  it("knows 28 states and 8 union territories, and when a profile is complete", () => {
    assert.equal(INDIAN_STATES.filter((s) => s.kind === "state").length, 28);
    assert.equal(INDIAN_STATES.filter((s) => s.kind === "ut").length, 8);
    assert.equal(new Set(INDIAN_STATES.map((s) => s.code)).size, 36);
    assert.equal(isProfileComplete(null), false);
    assert.equal(isProfileComplete({ shopName: "Shree", mobile: "+919876543210", state: "RJ", completedAt: null }), false);
    assert.equal(isProfileComplete({ shopName: "Shree", mobile: "+919876543210", state: "RJ", completedAt: "2026-12-13T00:00:00.000Z" }), true);
  });
});
