export const question = (id: string, representation: string, learns: string | null) => ({ id, text: `O que muda em ${representation}?`, priority: learns ? 1 : 2, difficulty: "A regra depende das tarefas.", representation, why: "Mostra o caminho.", learns, unitIds: ["u1", "u2"], assumptions: [] });

const base = (id: string, questionId: string, title: string) => ({ id, questionId, title, unitIds: ["u1", "u2"], emphasis: "standard", depth: "essential" });

const node = (id: string, label: string, sense: string, unitId: string) => ({ id, label, detail: `${label}, segundo a skill.`, sense, regionId: null, unitIds: [unitId] });

const map = {
  ...base("mapa", "q-mapa", "Caminho da revisão"), type: "map", arrangement: "hub", regions: [],
  nodes: [node("revisar", "Revisar", "structure", "u1"), node("seguir", "Concluir", "behavior", "u1"), node("parar", "Interromper", "constraint", "u2")],
  edges: [{ from: "revisar", to: "seguir", label: null, conditional: false, unitIds: ["u1"] }, { from: "revisar", to: "parar", label: "há tasks pendentes", conditional: true, unitIds: ["u2"] }],
};

const outcome = (title: string, detail: string, highlight: string, unitId: string) => ({ title, detail, highlights: [highlight], unitIds: [unitId] });

const rule = (id: string, optionId: string, result: ReturnType<typeof outcome>) => ({ id, when: [{ conditionId: "tasks", optionId }], outcome: result, unitIds: result.unitIds });

const simulation = {
  ...base("simulacao", "q-simulacao", "Revisão final"), type: "simulation", mapId: "mapa", match: "first",
  conditions: [{ id: "tasks", label: "Tarefas", multiple: false, options: [{ id: "done", label: "Todas concluídas" }, { id: "pending", label: "Há tasks pendentes" }] }],
  rules: [rule("r1", "done", outcome("A revisão segue", "Nada impede a revisão.", "seguir", "u1")), rule("r2", "pending", outcome("A revisão é interrompida", "Conclua as tarefas antes.", "parar", "u2"))],
  fallback: null,
};

const illustration = { ...base("desenho", "q-desenho", "Funil de achados"), type: "illustration", key: "funil", purpose: "Mostrar como os achados viram veredito", scene: "Um funil com cartões entrando e um selo saindo", analogy: [{ element: "Funil", concept: "A revisão filtra os achados", unitIds: ["u1"] }] };

export function skillHumanComposition() {
  const questions = [question("q-mapa", "map", "Qual caminho a revisão toma."), question("q-simulacao", "simulation", "Quando a revisão para."), question("q-desenho", "illustration", null)];
  const sections = [
    { id: "decisao", title: "Como a revisão decide", opening: false, layout: "split", modules: [map, simulation] },
    { id: "analogia", title: "Uma analogia", opening: false, layout: "wide", modules: [illustration] },
  ];
  return { plan: { mentalModel: "A revisão só segue com as tarefas concluídas.", typicalMistake: null, questions }, sections };
}
