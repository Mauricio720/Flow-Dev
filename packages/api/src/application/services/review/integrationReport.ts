import type { BaseIntegrationFile } from "../../database/dao/baseIntegrationDao";

export type IntegrationReport = { ok: true; files: BaseIntegrationFile[] } | { ok: false; reason: string };
const DECISIONS = new Set(["trabalho", "base", "combinado"]);

export function readIntegrationReport(input: { content: string; files: string[] }): IntegrationReport {
  const rows = input.content.split(/\r?\n/).filter((line) => line.trim().startsWith("|"));
  const entries = rows.slice(2).map(parseRow).filter((row): row is BaseIntegrationFile => row !== null);
  for (const file of input.files) {
    const row = entries.find((entry) => entry.path === file);
    if (!row) return { ok: false, reason: `O relatório não tem uma decisão válida para ${file}.` };
    if (!row.decision) return { ok: false, reason: `O relatório usa a decisão inválida "${row.reason}" para ${file}.` };
    if (!row.reason) return { ok: false, reason: `O relatório precisa informar o motivo para ${file}.` };
  }
  const duplicate = entries.find((entry, index) => entries.findIndex((candidate) => candidate.path === entry.path) !== index);
  if (duplicate) return { ok: false, reason: `O relatório repete o arquivo ${duplicate.path}.` };
  const extra = entries.find((entry) => !input.files.includes(entry.path));
  if (extra) return { ok: false, reason: `O relatório inclui arquivo fora da lista calculada: ${extra.path}.` };
  return { ok: true, files: entries };
}

function parseRow(line: string): BaseIntegrationFile | null {
  const cells = line.split("|").map((cell) => cell.trim()).filter(Boolean);
  const [path, decision, reason] = cells;
  if (cells.length !== 3 || !path || !decision || path === "Arquivo" || path.startsWith("---")) return null;
  return { path, decision: DECISIONS.has(decision) ? decision as BaseIntegrationFile["decision"] : null, reason: DECISIONS.has(decision) ? reason || null : decision };
}
