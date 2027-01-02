import { z } from "zod";
import { mapOperationSchema } from "../application-map/mapOperationSchema";
import type { MapProposalReport, MapProposalReportResult } from "../../application/map-reconciliation/mapProposalReport";

const MAX_REPORT_BYTES = 100 * 1024;
const MAX_OPERATIONS = 60;
const MAX_NOTES = 20;
const MAX_NOTE_LENGTH = 300;
const proposalReportSchema = z.object({
  targets: z.array(z.object({
    target: z.string().min(1),
    outcome: z.enum(["created", "changed", "removed", "unchanged"]),
    explanation: z.string(),
    operations: z.array(mapOperationSchema),
  }).strict()),
  notes: z.array(z.string().max(MAX_NOTE_LENGTH)).max(MAX_NOTES),
}).strict();

export function mapProposalReportContract() {
  return { schema: z.toJSONSchema(proposalReportSchema, { io: "input" }), maxBytes: MAX_REPORT_BYTES, maxOperations: MAX_OPERATIONS, maxNotes: MAX_NOTES, maxNoteLength: MAX_NOTE_LENGTH };
}

export function parseMapProposalReport(raw: string | null): MapProposalReportResult {
  if (raw === null) return { ok: false, reason: "O relatório da proposta não foi encontrado." };
  if (Buffer.byteLength(raw, "utf8") > MAX_REPORT_BYTES) return { ok: false, reason: "O relatório da proposta passou de 100 KB." };
  const parsed = parseJson(raw);
  if (!parsed.ok) return parsed;
  const result = proposalReportSchema.safeParse(parsed.value);
  if (!result.success) return { ok: false, reason: reportReason(result.error.issues[0]?.path ?? []) };
  if (result.data.targets.reduce((count, target) => count + target.operations.length, 0) > MAX_OPERATIONS) return { ok: false, reason: "O relatório da proposta passou de 60 operações." };
  return { ok: true, report: result.data as MapProposalReport };
}

function parseJson(raw: string): { ok: true; value: unknown } | { ok: false; reason: string } {
  try { return { ok: true, value: JSON.parse(raw) as unknown }; }
  catch { return { ok: false, reason: "O relatório da proposta não contém JSON válido." }; }
}

function reportReason(path: PropertyKey[]) {
  if (path[0] === "notes" && path[1] === undefined) return "O relatório da proposta passou de 20 observações.";
  if (path[0] === "notes") return "Cada observação deve ter até 300 caracteres.";
  return "O relatório da proposta tem formato inválido.";
}
