export type ExampleEntry = { id: string; profile: string; path: string; hasProductEntry: boolean };

export const COMPREHENSION_EXAMPLES: ExampleEntry[] = [
  { id: "instruction-root-agents", profile: "instruction", path: "AGENTS.md", hasProductEntry: true },
  { id: "skill-flow-pull-request", profile: "skill", path: ".agents/skills/flow-pull-request/SKILL.md", hasProductEntry: true },
  { id: "skill-layered-backend", profile: "skill", path: ".agents/skills/layered-backend/SKILL.md", hasProductEntry: true },
  { id: "rule-code-standards", profile: "rule", path: ".agents/rules/code-standards.md", hasProductEntry: true },
  { id: "rule-e2e-testing", profile: "rule", path: ".agents/rules/e2e-testing.md", hasProductEntry: true },
  { id: "spec-session-task-selection", profile: "spec", path: "docs/specs/selecao-de-tarefas-por-sessao/spec.md", hasProductEntry: false },
  { id: "task-token-usage", profile: "task", path: "docs/specs/consumo-de-tokens/_tasks.md", hasProductEntry: false },
  { id: "review-work-machines", profile: "review", path: "docs/specs/trabalho-por-maquina/reviews/review-002.md", hasProductEntry: false },
  { id: "qa-execution-review", profile: "qa", path: "docs/qa/reports/2026-12-17-revisao-simples-na-execucao-direta-rodada-1.md", hasProductEntry: false },
];
