import type { ManualTestPrepare } from "../../database/dao/manualTestGuideDao";
import { parseManualTestPrepareBlock } from "./manualTestPrepareBlock";

const MAX_REPORT_BYTES = 100 * 1024;
const NO_REPORT_REASON = "A sessão terminou sem as instruções.";
const OVERSIZED_REPORT_REASON = "As instruções passaram de 100 KB.";
const REQUIRED_SECTIONS = ["Preparar", "O que testar", "Como testar", "Produção"];

export type ManualTestReportOutcome = { ok: true; content: string; prepare: ManualTestPrepare | null } | { ok: false; reason: string };

export function parseManualTestReport(markdown: string | null, sizeBytes: number): ManualTestReportOutcome {
  if (markdown === null) return { ok: false, reason: NO_REPORT_REASON };
  if (sizeBytes > MAX_REPORT_BYTES) return { ok: false, reason: OVERSIZED_REPORT_REASON };
  const missingSection = REQUIRED_SECTIONS.find((section) => !hasSection(markdown, section));
  if (missingSection) return { ok: false, reason: `As instruções vieram sem a seção ${missingSection}.` };
  return { ok: true, content: markdown, prepare: parseManualTestPrepareBlock(markdown) };
}

function hasSection(markdown: string, section: string) {
  const escaped = section.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^##\\s+${escaped}\\s*$`, "im").test(markdown);
}
