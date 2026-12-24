import type { Block, ExperienceContent, ExperienceReport, Unit } from "@/features/comprehension/experienceContract";

export function experienceUnit(id: string, overrides: Partial<Unit> = {}): Unit {
  return { id, role: "rules", statement: `Afirmação ${id}`, kind: "rule", force: null, conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "SKILL.md", excerpt: `trecho ${id}` }], ...overrides };
}

export const experienceUnits: Unit[] = [
  experienceUnit("u1", { statement: "A revisão final compara a feature com a spec.", force: "obligation" }),
  experienceUnit("u2", { statement: "Com tasks pendentes e sem revisão parcial, a revisão é interrompida.", force: "prohibition" }),
  experienceUnit("u3", { statement: "Sem tasks pendentes, a revisão segue." }),
  experienceUnit("u4", { statement: "Leia a spec antes do diff.", basis: "interpretation" }),
];

export const textBlock: Block = { id: "resumo", depth: "overview", title: "Resumo", unitIds: ["u1"], type: "text", body: "A skill revisa a feature inteira." };
export const tableBlock: Block = { id: "tabela", depth: "functional", title: "Vereditos", unitIds: ["u1"], type: "table", columns: ["Veredito", "Quando"], rows: [["Aprovado", "Sem achados"]] };

export const flowBlock: Extract<Block, { type: "flow" }> = {
  id: "fluxo", depth: "functional", title: "Etapas da revisão", unitIds: ["u1", "u4"], type: "flow",
  nodes: [
    { id: "ler", label: "Ler a spec", detail: "Lê os requisitos.", inputs: ["spec.md"], outputs: ["lista de requisitos"], unitIds: ["u4"] },
    { id: "conferir", label: "Conferir o diff", detail: "Compara com o código.", inputs: ["diff"], outputs: ["achados"], unitIds: ["u1"] },
    { id: "relatar", label: "Emitir o veredito", detail: "Escreve o relatório.", inputs: ["achados"], outputs: ["relatório"], unitIds: ["u1"] },
  ],
  edges: [{ from: "ler", to: "conferir", label: null }, { from: "conferir", to: "relatar", label: "há achados" }, { from: "conferir", to: "ler", label: "falta contexto" }],
};

export const simulationBlock: Extract<Block, { type: "simulation" }> = {
  id: "simulacao", depth: "functional", title: "Revisão final", unitIds: ["u2", "u3"], type: "simulation",
  conditions: [
    { id: "tasks", label: "Tarefas", options: [{ id: "done", label: "Todas concluídas" }, { id: "pending", label: "Há tasks pendentes" }] },
    { id: "request", label: "Pedido", options: [{ id: "partial", label: "Pede revisão parcial" }, { id: "none", label: "Sem pedido de revisão parcial" }] },
  ],
  rules: [{ id: "r1", when: [{ conditionId: "tasks", optionId: "pending" }, { conditionId: "request", optionId: "none" }], outcome: { title: "A revisão é interrompida", detail: "Conclua as tarefas antes.", unitIds: ["u2"] }, unitIds: ["u2"] }],
  fallback: { title: "A revisão segue", detail: "Nada impede a revisão.", unitIds: ["u3"] },
};

export const comparisonBlock: Extract<Block, { type: "comparison" }> = {
  id: "comparacao", depth: "technical", title: "Guarda antecipada", unitIds: ["u1"], type: "comparison",
  scenarios: [
    { title: "Com retorno antecipado", verdict: "right", body: "Uma condição por linha.", unitIds: ["u1"], code: { language: "ts", lines: [{ text: "if (!user) return 0;", note: "Sai cedo." }, { text: "return 20;", note: null }] } },
    { title: "Com aninhamento", verdict: "wrong", body: "Condições empilhadas.", unitIds: ["u1"], code: { language: "ts", lines: [{ text: "if (user) { if (user.active) {} }", note: "Aninha sem necessidade." }] } },
  ],
};

export const illustrationBlock: Extract<Block, { type: "illustration" }> = { id: "desenho", depth: "functional", title: "Funil de achados", unitIds: ["u1"], type: "illustration", key: "funil", purpose: "Mostrar como os achados viram veredito", scene: "Um funil com cartões entrando e um selo saindo" };

export const experienceContent: ExperienceContent = { version: 1, units: experienceUnits, blocks: [flowBlock, textBlock, simulationBlock, comparisonBlock, tableBlock, illustrationBlock] };

export const experienceReport: ExperienceReport = { requiredUnits: 4, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: {} };

export const contentWith = (blocks: Block[], units: Unit[] = experienceUnits): ExperienceContent => ({ version: 1, units, blocks });
