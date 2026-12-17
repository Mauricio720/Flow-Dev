import { verdictFromCounts, type ReviewCounts } from "./executionReviewRules";
import type { ExecutionReviewVerdict } from "../../database/dao/executionReviewDao";

export type BlockedReason = { id: string; reason: string };
export type ExecutionReviewReport = { counts: ReviewCounts; verdict: ExecutionReviewVerdict; blockedReasons: BlockedReason[] };
export type ReportReading = ExecutionReviewReport | { refusal: "unreadable_verdict" };

const ROW_PATTERN = /^\|?\s*(CA-\d+)\s*\|\s*(cumprido|pendente|bloqueado)\s*\|\s*(.*?)\s*\|?\s*$/i;
const VERDICT_LINE_PATTERN = /^veredito:\s*(aprovada|pendente|bloqueada)\s*$/im;
const STATUS_KEYS = { cumprido: "fulfilled", pendente: "pending", bloqueado: "blocked" } as const;

function readRows(markdown: string) {
  return markdown.split(/\r?\n/).flatMap((line) => {
    const match = ROW_PATTERN.exec(line);
    return match ? [{ id: match[1]!.toUpperCase(), status: match[2]!.toLowerCase() as keyof typeof STATUS_KEYS, detail: match[3]! }] : [];
  });
}

export function readExecutionReviewReport(markdown: string): ReportReading {
  const rows = readRows(markdown);
  if (rows.length === 0 || !VERDICT_LINE_PATTERN.test(markdown)) return { refusal: "unreadable_verdict" };
  const counts: ReviewCounts = { fulfilled: 0, pending: 0, blocked: 0 };
  for (const row of rows) counts[STATUS_KEYS[row.status]] += 1;
  const blockedReasons = rows.filter((row) => row.status === "bloqueado").map((row) => ({ id: row.id, reason: row.detail }));
  return { counts, verdict: verdictFromCounts(counts), blockedReasons };
}
