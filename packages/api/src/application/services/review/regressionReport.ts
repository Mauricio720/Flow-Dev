export type RegressionCounts = { feature: number; base: number; unstable: number };
export type RegressionReportReading = { ok: true; counts: RegressionCounts } | { ok: false; reason: string };

const FAILURE_ROW = /^\|\s*(F-\d+)\s*\|\s*([^|]+)\|\s*(feature|base|inst[aá]vel)\s*\|\s*([^|]+)\|\s*$/i;
const FAILURE_HEADER = /^\|\s*ID\s*\|\s*Teste\s*\|\s*Classifica[cç][aã]o\s*\|\s*Evid[eê]ncia\s*\|\s*$/i;
const TABLE_SEPARATOR = /^\|\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*){3}\|\s*$/;
const FEATURE_SECTION = /^###\s+(F-\d+)\s*$/gim;

function failureTableLines(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const section = lines.findIndex((line) => /^##\s+Falhas\s*$/i.test(line));
  if (section < 0) return null;
  const nextSection = lines.findIndex((line, index) => index > section && /^##\s+/.test(line));
  const table = lines.slice(section + 1, nextSection < 0 ? lines.length : nextSection);
  const header = table.findIndex((line) => FAILURE_HEADER.test(line));
  if (header < 0 || !TABLE_SEPARATOR.test(table[header + 1] ?? "")) return null;
  const content = table.slice(header + 2);
  const end = content.findIndex((line) => !line.trim());
  return { rows: (end < 0 ? content : content.slice(0, end)).filter((line) => line.trim()), trailing: end < 0 ? [] : content.slice(end + 1) };
}

function failureRows(lines: string[]) {
  return lines.flatMap((line) => {
    const match = FAILURE_ROW.exec(line);
    return match ? [{ id: match[1]!.toUpperCase(), classification: match[3]!.toLowerCase().replace("á", "a") }] : [];
  });
}

function hasSuggestedFix(markdown: string, id: string) {
  const sections = [...markdown.matchAll(FEATURE_SECTION)];
  return sections.some((section, index) => section[1]!.toUpperCase() === id && Boolean(markdown.slice(section.index! + section[0].length, sections[index + 1]?.index ?? markdown.length).trim()));
}

function countsFor(rows: ReturnType<typeof failureRows>): RegressionCounts {
  return rows.reduce((counts, row) => {
    if (row.classification === "feature") counts.feature += 1;
    if (row.classification === "base") counts.base += 1;
    if (row.classification === "instavel") counts.unstable += 1;
    return counts;
  }, { feature: 0, base: 0, unstable: 0 });
}

function reportReason(markdown: string, table: ReturnType<typeof failureTableLines>, rows: ReturnType<typeof failureRows>) {
  if (!table) return "O relatório não contém a tabela de falhas obrigatória.";
  const unrecognizedRow = table.rows.find((line) => !FAILURE_ROW.test(line));
  if (unrecognizedRow) return `O relatório contém uma classificação de falha desconhecida: ${unrecognizedRow.trim()}`;
  if (table.trailing.some((line) => line.includes("|"))) return "O relatório contém uma linha de tabela após as falhas.";
  const missing = rows.find((row) => row.classification === "feature" && !hasSuggestedFix(markdown, row.id));
  return missing ? `A falha ${missing.id} não tem correção sugerida.` : null;
}

export function readRegressionReport(markdown: string): RegressionReportReading {
  const table = failureTableLines(markdown);
  const rows = failureRows(table?.rows ?? []);
  const reason = reportReason(markdown, table, rows);
  if (reason) return { ok: false, reason };
  return { ok: true, counts: countsFor(rows) };
}
