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
  | { type: "image"; generationId: string; image: string; downloadUrl?: string; mimeType: string; credits?: { balance: number } }
  | { type: "complete"; status: QualityStatus; verification?: { summary?: string }; credits?: { balance: number } }
  | { type: "error"; error?: string; errorCode?: string; credits?: { balance: number } }
  /** Keep-alive sent while the server works; nothing to do. */
  | { type: "heartbeat" };

/** Returns a friendly problem with the file, or null when it can be uploaded. */
export function checkUpload(file: File): string | null {
  const name = file.name.toLowerCase();
  const typeOk =
    ["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    [".jpg", ".jpeg", ".png", ".webp"].some((ext) => name.endsWith(ext));
  if (!typeOk) return "Please choose a JPG, PNG or WebP photo.";
  if (file.size > MAX_UPLOAD_BYTES) return "That photo is over 8 MB. Please choose a smaller one.";
  if (file.size === 0) return "That file is empty. Please choose another photo.";
  return null;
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
