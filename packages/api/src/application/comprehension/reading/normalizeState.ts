import type { UnitV2 } from "../contract/unit";
import { containsAnyWord } from "./ruleWords";

const STATE_LABELS = new Map([
  ["planned", ["planejado", "planejada", "planejados", "planejadas", "planned"]],
  ["done", ["feito", "feita", "feitos", "feitas", "concluído", "concluída", "concluídos", "concluídas", "done", "completed"]],
  ["passed", ["passou", "passaram", "aprovado", "aprovada", "aprovados", "aprovadas", "pass", "passed"]],
  ["failed", ["falhou", "falharam", "reprovado", "reprovada", "reprovados", "reprovadas", "fail", "failed"]],
  ["not_run", ["não rodou", "não rodaram", "não executado", "não executada", "não executados", "não executadas", "skipped", "not run"]],
]);

export function normalizeState(unit: UnitV2, reportsState: boolean): UnitV2 {
  if (!reportsState) return { ...unit, severity: null, state: null };
  const evidence = unit.basis === "explicit" ? unit.evidence.map((item) => item.excerpt).join("\n").toLocaleLowerCase("pt-BR") : "";
  const severity = unit.severity && containsAnyWord(evidence, [unit.severity.toLocaleLowerCase("pt-BR")]) ? unit.severity : null;
  const state = unit.state ? matchesState(evidence, unit.state) ? unit.state : "unknown" : stateRequired(unit) ? "unknown" : null;
  return { ...unit, severity, state };
}

function matchesState(evidence: string, state: NonNullable<UnitV2["state"]>) {
  const labels = STATE_LABELS.get(state);
  if (!labels) return state === "unknown";
  if (state === "not_run") return containsAnyWord(evidence, labels);
  const positiveEvidence = labels.reduce((text, label) => text.replace(negatedLabel(label), " "), evidence);
  return containsAnyWord(positiveEvidence, labels);
}

function negatedLabel(label: string) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  return new RegExp(`\\b(?:n[aã]o|nenhum(?:a)?|not|never|(?:did|does|do|was|were|is|are|has|have|had)[ \\t]+not|[\\p{L}]+n['’]t)(?:[ \\t]+[\\p{L}\\p{N}]+){0,2}[ \\t]+${escaped}\\b`, "giu");
}

function stateRequired(unit: UnitV2) {
  return unit.kind === "requirement" || unit.kind === "criterion";
}
