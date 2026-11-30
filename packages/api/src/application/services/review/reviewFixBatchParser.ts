import { orderFixBatches } from "./reviewFixBatchOrder";

export type FixComplexity = "low" | "medium" | "high" | "critical";
export type ParsedFixBatch = { position: number; number: number; label: string; complexity: FixComplexity | null; findings: string; dependsOn: number[] };
export type FixBatchParseResult = { readable: true; batches: ParsedFixBatch[] } | { readable: false; reason: string };
const HEADERS = ["Lote", "Tipo", "Complexidade", "Achados", "Tarefas", "Depende de"];
const MAX_BATCHES = 30;
const MAX_FINDINGS_LENGTH = 200;
const FIX_COMPLEXITIES: FixComplexity[] = ["low", "medium", "high", "critical"];
// Aceita letras, dígitos e hífen; o tipo começa por letra e tem até 32 caracteres.
const TYPE_FORMAT = /^[a-z][a-z0-9-]{0,31}$/;

function unreadable(reason: string): FixBatchParseResult { return { readable: false, reason }; }
function cells(line: string) { return line.trim().split("|").slice(1, -1).map((cell) => cell.trim()); }
function promptLines(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === "## Prompt de correção");
  if (start < 0) return [];
  const end = lines.findIndex((line, index) => index > start && /^##\s/.test(line));
  return lines.slice(start + 1, end < 0 ? undefined : end);
}
function tableRows(lines: string[]): string[] | null {
  const tableStart = lines.findIndex((line) => line.trim().startsWith("|"));
  if (tableStart < 0 || cells(lines[tableStart]!).join("|") !== HEADERS.join("|")) return null;
  const separator = lines[tableStart + 1]?.trim() ?? "";
  if (!/^\|\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*){5}\|$/.test(separator)) return null;
  const rows: string[] = [];
  for (const line of lines.slice(tableStart + 2)) {
    if (!line.trim().startsWith("|")) break;
    rows.push(line);
  }
  return rows;
}
function dependencies(value: string): number[] | null {
  if (value === "—") return [];
  if (!/^\d+(?:\s*,\s*\d+)*$/.test(value)) return null;
  return value.split(",").map((item) => Number(item.trim()));
}
function parseRow(line: string, position: number): ParsedFixBatch | null {
  const [numberText, rawLabel, complexityText, findings, , dependencyText] = cells(line);
  if (cells(line).length !== 6 || !/^\d+$/.test(numberText ?? "")) return null;
  const number = Number(numberText);
  const label = (rawLabel ?? "").toLowerCase();
  const complexity = complexityText === "—" ? null : complexityText as FixComplexity;
  const dependsOn = dependencies(dependencyText ?? "");
  if (number < 1 || !TYPE_FORMAT.test(label) || (complexity !== null && !FIX_COMPLEXITIES.includes(complexity)) || dependsOn === null) return null;
  return { position, number, label, complexity, findings: (findings ?? "").slice(0, MAX_FINDINGS_LENGTH), dependsOn };
}

export function parseFixBatches(markdown: string): FixBatchParseResult {
  const rows = tableRows(promptLines(markdown));
  if (!rows || rows.length < 1) return unreadable("Tabela de lotes ausente ou inválida.");
  if (rows.length > MAX_BATCHES) return unreadable("A tabela excede o limite de 30 lotes.");
  const parsed = rows.map(parseRow);
  if (parsed.some((batch) => batch === null)) return unreadable("A tabela contém um lote inválido.");
  const batches = parsed as ParsedFixBatch[];
  if (new Set(batches.map((batch) => batch.number)).size !== batches.length) return unreadable("A tabela contém números de lote repetidos.");
  const ordered = orderFixBatches(batches);
  return ordered ? { readable: true, batches: ordered } : unreadable("A tabela contém dependências inválidas ou cíclicas.");
}
