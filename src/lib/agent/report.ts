import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AgentResult } from "./jewellery-agent";

export const DEFAULT_OUTPUT_DIR = path.join(process.cwd(), "output");

/** JSON-safe report of a run (image bytes excluded). */
export function buildReport(result: AgentResult, source?: string) {
  return {
    status: result.status,
    createdAt: new Date().toISOString(),
    source,
    models: result.models,
    style: { id: result.style.id, name: result.style.name },
    jewellery: result.analysis,
    photographyPlan: result.plan,
    finalPrompt: result.finalPrompt,
    image: {
      mimeType: result.image.mimeType,
      bytes: result.image.data.length,
      modelText: result.image.modelText,
    },
    verification: {
      status: result.verification.status,
      failedChecks: result.verification.failedChecks,
      error: result.verification.error,
      ...(result.verification.report ?? {}),
      note: "Automated visual review; not a guarantee of exact product accuracy. Inspect manually before publishing.",
    },
    timingsMs: result.timingsMs,
  };
}
export type AgentReport = ReturnType<typeof buildReport>;

function extensionFor(mimeType: string): string {
  if (mimeType === "image/jpeg") return "jpg";
  if (mimeType === "image/webp") return "webp";
  return "png";
}

/** Save the generated image and its JSON report to a local (gitignored) directory. */
export async function saveRunArtifacts(
  result: AgentResult,
  options: { source?: string; outputDir?: string } = {},
): Promise<{ imagePath: string; reportPath: string; report: AgentReport }> {
  const outputDir = options.outputDir ?? DEFAULT_OUTPUT_DIR;
  await mkdir(outputDir, { recursive: true });

  const slug = result.analysis.jewelleryType
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "jewellery";
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const base = path.join(outputDir, `${stamp}-${slug}`);

  const imagePath = `${base}.${extensionFor(result.image.mimeType)}`;
  const reportPath = `${base}.json`;
  const report = buildReport(result, options.source);

  await writeFile(imagePath, result.image.data);
  await writeFile(reportPath, `${JSON.stringify({ ...report, imagePath }, null, 2)}\n`);
  return { imagePath, reportPath, report };
}
