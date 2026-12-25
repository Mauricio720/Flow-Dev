import type { ModuleOf } from "@/features/comprehension/moduleContract";
import { moduleBase } from "./comprehensionV2";

const node = (id: string, label: string, regionId: string, detail = `Detalhe de ${label}.`) => ({ id, label, detail, sense: "behavior" as const, regionId, unitIds: ["u1"] });
const edge = (from: string, to: string, label: string | null = null) => ({ from, to, label, conditional: label !== null, unitIds: ["u1"] });

export const layeredMap = (overrides: Partial<ModuleOf<"map">> = {}): ModuleOf<"map"> => ({
  ...moduleBase("mapa", "Camadas"), type: "map", arrangement: "layers",
  regions: [{ id: "entrada", label: "Entrada", sense: "structure" }, { id: "aplicacao", label: "Aplicação", sense: "behavior" }, { id: "dados", label: "Dados", sense: "constraint" }],
  nodes: [node("rota", "Rota", "entrada"), node("controller", "Controller", "entrada"), node("servico", "Serviço", "aplicacao", "Aplica as regras."), node("dao", "DAO", "dados"), node("banco", "Banco", "dados"), node("contrato", "Contrato", "aplicacao"), node("fila", "Fila", "dados"), node("log", "Log", "entrada")],
  edges: [edge("rota", "controller"), edge("controller", "servico", "se houver regra"), edge("servico", "dao"), edge("dao", "banco"), edge("contrato", "fila")],
  ...overrides,
});

const step = (id: string, label: string, inputs: string[], outputs: string[]) => ({ id, label, detail: `Detalhe de ${label}.`, sense: "behavior" as const, inputs, outputs, unitIds: ["u1"] });

export const reviewJourney = (): ModuleOf<"journey"> => ({
  ...moduleBase("jornada", "Etapas da revisão"), type: "journey", variant: "process",
  steps: [step("ler", "Ler a spec", ["spec.md"], ["lista de requisitos"]), step("conferir", "Conferir o diff", ["diff"], ["achados"]), step("corrigir", "Corrigir", ["achados"], []), step("relatar", "Emitir o veredito", ["achados"], ["relatório"])],
  edges: [{ from: "ler", to: "conferir", label: null }, { from: "conferir", to: "corrigir", label: "há achados" }, { from: "conferir", to: "relatar", label: "sem achados" }],
  scenarios: [{ id: "limpo", label: "Sem achados", stepIds: ["ler", "conferir", "relatar"], unitIds: ["u1"] }],
});

const codeLines = (...texts: string[]) => ({ language: "ts", lines: texts.map((text) => ({ text, change: null, note: null })) });

export const guardComparison = (): ModuleOf<"comparison"> => ({
  ...moduleBase("comparacao", "Guarda antecipada"), type: "comparison", axis: "right_wrong",
  panes: [
    { title: "Com retorno antecipado", verdict: "right", body: null, unitIds: ["u1"], code: codeLines("if (!user) return 0;", "return 20;") },
    { title: "Com aninhamento", verdict: "wrong", body: null, unitIds: ["u1"], code: codeLines("if (user) {", "  <script>alert(1)</script>", "}") },
  ],
  aspects: [
    { id: "sair", label: "Sair cedo", explanation: "Cada condição fica numa linha.", unitIds: ["u1"], marks: [{ pane: 0, lines: [1] }, { pane: 1, lines: [1, 3] }] },
    { id: "retorno", label: "Retorno", explanation: "O valor aparece no fim.", unitIds: ["u1"], marks: [{ pane: 0, lines: [2] }] },
  ],
});

const frame = (id: string, title: string, actor: string, action: string, observable: string) => ({
  id, title, actor, action, observable, criteriaUnitIds: ["u1"], unitIds: ["u1"], next: [],
  elements: [{ kind: "heading" as const, label: `Tela ${title}`, emphasized: false }, { kind: "field" as const, label: `Campo de ${title}`, emphasized: false }, { kind: "button" as const, label: `Botão de ${title}`, emphasized: true }],
});

export const signInStoryboard = (): ModuleOf<"storyboard"> => ({
  ...moduleBase("quadros", "Entrar"), type: "storyboard",
  frames: [frame("f1", "Formulário", "Pessoa", "Preenche o e-mail", "O botão habilita"), frame("f2", "Envio", "Sistema", "Valida o e-mail", "Aparece o aviso"), frame("f3", "Painel", "Pessoa", "Abre o painel", "Vê os projetos")],
});

const item = (id: string, title: string, mainUnitId: string, filled: boolean) => ({ id, title, mainUnitId, expected: filled ? `Esperado de ${title}` : null, observed: filled ? `Observado de ${title}` : null, impact: filled ? `Impacto de ${title}` : null, unitIds: ["u1"] });

export const reviewCases = (): ModuleOf<"cases"> => ({
  ...moduleBase("casos", "Achados"), type: "cases",
  items: [item("c1", "Login sem limite", "a1", true), item("c2", "Rótulo trocado", "a2", true), item("c3", "Sessão não expira", "a3", true), item("c4", "Sem registro", "a4", false)],
});
