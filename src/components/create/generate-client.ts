/** Browser-side helpers for the /create studio (upload checks + NDJSON stream reader). */

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
export const ACCEPTED_TYPES = "image/jpeg,image/png,image/webp";

export type AgentStep = "analysing" | "planning" | "generating" | "verifying";
export const AGENT_STEPS: AgentStep[] = ["analysing", "planning", "generating", "verifying"];

export type QualityStatus = "passed" | "needs_review" | "unverified" | "skipped";

export type StreamEvent =
  | { type: "progress"; step: AgentStep }
  | { type: "retrying"; step: AgentStep; attempt: number; delayMs: number }
  | { type: "analysis"; jewellery: { jewelleryType?: string } }
  | { type: "plan" }
  | { type: "image"; generationId: string; image: string; downloadUrl?: string; mimeType: string; credits?: { balance: number; freeBalance?: number; watermarked?: boolean } }
  | { type: "complete"; status: QualityStatus; verification?: { summary?: string }; credits?: { balance: number; freeBalance?: number; watermarked?: boolean } }
  | { type: "error"; error?: string; errorCode?: string; credits?: { balance: number; freeBalance?: number; watermarked?: boolean } }
  /** Keep-alive sent while the server works; nothing to do. */
  | { type: "heartbeat" };

/**
 * Problems found with a file before upload. Each is a key of
 * createText[locale].errors (src/i18n/messages/create.ts), which holds the text.
 */
export type UploadProblem = "wrong_type" | "file_too_large" | "empty_file" | "unreadable_format";

/** Returns the problem with the file, or null when it can be uploaded. */
export function checkUpload(file: File): UploadProblem | null {
  const name = file.name.toLowerCase();
  const typeOk =
    ["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    [".jpg", ".jpeg", ".png", ".webp"].some((ext) => name.endsWith(ext));
  if (!typeOk) return "wrong_type";
  if (file.size > MAX_UPLOAD_BYTES) return "file_too_large";
  if (file.size === 0) return "empty_file";
  return null;
}

/**
 * Check the file's first bytes really are JPEG, PNG or WebP (the same check the
 * server makes). Catches e.g. iPhone HEIC photos renamed to .jpg before upload.
 */
export async function looksLikeSupportedImage(file: File): Promise<boolean> {
  try {
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const ascii = (from: number, to: number) => String.fromCharCode(...head.slice(from, to));
    if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return true;
    if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((byte, i) => head[i] === byte)) return true;
    return ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
  } catch {
    return true; // Can't read it here: let the server decide.
  }
}

/** Read newline-delimited JSON events from the streaming API response. */
export async function* readEvents(response: Response): AsyncGenerator<StreamEvent> {
  const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) if (line.trim()) yield JSON.parse(line) as StreamEvent;
  }
  if (buffer.trim()) yield JSON.parse(buffer) as StreamEvent;
}

export function downloadFileName(jewelleryType: string | undefined, mimeType: string) {
  const slug =
    jewelleryType
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "jewellery";
  const ext = mimeType === "image/jpeg" ? "jpg" : mimeType === "image/webp" ? "webp" : "png";
  return `gehnaframe-${slug}.${ext}`;
}
