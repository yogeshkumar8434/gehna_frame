import sharp from "sharp";
import type { ImageInput } from "./schemas";

/**
 * "Object focus": a sharp close-up of just the jewellery, cut from the upload
 * using the analyser's bounding box. It is sent to the image model next to the
 * full photo, so small details (stone counts, drops, filigree) are seen at a
 * useful resolution instead of as a few pixels on a shop counter.
 *
 * Returns null whenever the crop would not help or might be wrong: no box,
 * an invalid box, a box that is nearly the whole photo, or a tiny box.
 */
export async function focusCrop(image: ImageInput, box: number[] | undefined): Promise<ImageInput | null> {
  if (!box || box.length !== 4) return null;
  const [ymin, xmin, ymax, xmax] = box.map((v) => Math.min(1000, Math.max(0, v)) / 1000);
  if (!(ymax > ymin && xmax > xmin)) return null;
  const area = (ymax - ymin) * (xmax - xmin);
  if (area > 0.8 || area < 0.01) return null;

  try {
    const meta = await sharp(image.data).rotate().metadata();
    const W = meta.autoOrient?.width ?? meta.width;
    const H = meta.autoOrient?.height ?? meta.height;
    if (!W || !H) return null;
    // Pad 8% on each side so nothing at the edge of the box is lost.
    const padX = (xmax - xmin) * 0.08;
    const padY = (ymax - ymin) * 0.08;
    const left = Math.max(0, Math.floor((xmin - padX) * W));
    const top = Math.max(0, Math.floor((ymin - padY) * H));
    const width = Math.min(W - left, Math.ceil((xmax - xmin + 2 * padX) * W));
    const height = Math.min(H - top, Math.ceil((ymax - ymin + 2 * padY) * H));
    if (width < 64 || height < 64) return null;
    // Enlarge small crops (up to 2x, long side ~1536 px) so fine details stay legible.
    const long = Math.max(width, height);
    const target = Math.min(1536, long * 2);
    const data = await sharp(image.data)
      .rotate()
      .extract({ left, top, width, height })
      .resize({ ...(width >= height ? { width: target } : { height: target }), kernel: "lanczos3", withoutEnlargement: false })
      .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
      .toBuffer();
    return { data, mimeType: "image/jpeg" };
  } catch {
    return null; // Focus is an enhancement; never fail a generation over it.
  }
}
