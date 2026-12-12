import { sniffImageMime, type AllowedMimeType } from "@/lib/agent/config";

const PNG_IEND = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

/**
 * True when the bytes are a whole image file of the given type (not cut off
 * mid-stream). Checks the format's end marker / declared length; it does not
 * decode pixels.
 */
export function isCompleteImage(data: Buffer, mimeType: AllowedMimeType): boolean {
  if (sniffImageMime(data) !== mimeType) return false;
  switch (mimeType) {
    case "image/png":
      return data.length > PNG_IEND.length + 8 && data.subarray(data.length - PNG_IEND.length).equals(PNG_IEND);
    case "image/jpeg": {
      // EOI marker, ignoring trailing zero padding some encoders add.
      let end = data.length;
      while (end > 2 && data[end - 1] === 0x00) end--;
      return end >= 4 && data[end - 2] === 0xff && data[end - 1] === 0xd9;
    }
    case "image/webp":
      // RIFF chunk size counts everything after the 8-byte header.
      return data.length >= 12 && data.readUInt32LE(4) + 8 <= data.length;
  }
}

/** The real MIME type of a generated image (from its bytes), or null if it is not a complete JPEG/PNG/WebP. */
export function verifiedImageMime(data: Buffer): AllowedMimeType | null {
  const mime = sniffImageMime(data);
  return mime && isCompleteImage(data, mime) ? mime : null;
}

/**
 * Pixel size read from the image header (PNG, JPEG, WebP), or null if it can't
 * be read. Used to confirm the requested resolution was actually delivered.
 */
export function imageDimensions(data: Buffer): { width: number; height: number } | null {
  try {
    const mime = sniffImageMime(data);
    if (mime === "image/png" && data.length >= 24) {
      return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
    }
    if (mime === "image/jpeg") {
      let i = 2;
      while (i + 9 < data.length) {
        if (data[i] !== 0xff) return null;
        const marker = data[i + 1];
        // SOF0..SOF15, excluding DHT (C4), JPG (C8) and DAC (CC).
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { height: data.readUInt16BE(i + 5), width: data.readUInt16BE(i + 7) };
        }
        i += 2 + data.readUInt16BE(i + 2);
      }
      return null;
    }
    if (mime === "image/webp" && data.length >= 30) {
      const chunk = data.toString("ascii", 12, 16);
      if (chunk === "VP8X") return { width: 1 + data.readUIntLE(24, 3), height: 1 + data.readUIntLE(27, 3) };
      if (chunk === "VP8 ") return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff };
      if (chunk === "VP8L") {
        const bits = data.readUInt32LE(21);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
    }
  } catch {
    // fall through
  }
  return null;
}
