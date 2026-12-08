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
