import { solidPng } from "./pngImage";

export const SKILL_PATH = ".claude/skills/revisar/SKILL.md";
export const TEST_RULE = "Sempre rode os testes antes de concluir.";
export const PENDING_RULE = "Com tasks pendentes e sem revisão parcial, interrompa a revisão.";
export const SKILL_TEXT = `---\nname: revisar\ndescription: Revisa a feature contra a spec.\n---\n\n# Revisar\n\n${TEST_RULE}\n${PENDING_RULE}\n`;
export const ILLUSTRATION_ALT = "Funil com achados virando um veredito";

const IMAGE_SIDE = 64;

function unit(id: string, statement: string) {
  return { id, role: "rules", statement, kind: "rule", force: "obligation", conditions: [], exceptions: [], basis: "explicit", evidence: [{ path: "SKILL.md", excerpt: statement }] };
}

const simulation = {
  id: "simulacao", depth: "functional", title: "Revisão final", unitIds: ["u2"], type: "simulation",
  conditions: [{ id: "tasks", label: "Tarefas", options: [{ id: "done", label: "Todas concluídas" }, { id: "pending", label: "Há tasks pendentes" }] }],
  rules: [{ id: "r1", when: [{ conditionId: "tasks", optionId: "pending" }], outcome: { title: "A revisão é interrompida", detail: "Conclua as tarefas antes.", unitIds: ["u2"] }, unitIds: ["u2"] }],
  fallback: { title: "A revisão segue", detail: "Nada impede a revisão.", unitIds: ["u1"] },
};

const content = {
  version: 1,
  units: [unit("u1", TEST_RULE), unit("u2", PENDING_RULE)],
  blocks: [
    { id: "resumo", depth: "overview", title: "Resumo", unitIds: ["u1"], type: "text", body: "A skill revisa a feature e exige testes." },
    simulation,
    { id: "desenho", depth: "functional", title: "Funil de achados", unitIds: ["u1"], type: "illustration", key: "funil", purpose: "Mostrar como os achados viram veredito", scene: "Um funil com cartões entrando e um selo saindo" },
  ],
};

export function skillHumanScenario() {
  const png = solidPng(IMAGE_SIDE, IMAGE_SIDE).toString("base64");
  return { claude: { mode: "answer", value: content }, codex: { mode: "image", value: { altText: ILLUSTRATION_ALT, png } } };
}
