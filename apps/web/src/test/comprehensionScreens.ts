import type { ModuleOf } from "@/features/comprehension/moduleContract";
import { moduleBase } from "./comprehensionV2";

type Screen = ModuleOf<"screens">["screens"][number];
type Element = Screen["elements"][number];

const element = (id: string, kind: Element["kind"], label: string, overrides: Partial<Element> = {}): Element => ({ id, area: "main", kind, label, value: null, items: [], rows: [], tone: "neutral", active: false, goTo: null, ...overrides });

const form: Screen = {
  id: "form", title: "Automatizar até a PR", surface: "dialog", address: "Trabalho atribuído › Execução", purpose: "A operadora escolhe quem revisa.", unitIds: ["u1"],
  elements: [
    element("titulo", "heading", "Automatizar até a PR", { area: "top" }), element("etapas", "steps", "Etapas", { items: ["Revisão", "QA"], value: "QA" }),
    element("modelo", "select", "Modelo da revisão", { value: "Opus" }), element("rodadas", "field", "Máximo de rodadas", { value: "3" }),
    element("ressalvas", "checkbox", "Aceitar ressalvas", { active: true }), element("cancelar", "button", "Cancelar", { area: "bottom" }),
    element("confirmar", "button", "Confirmar", { area: "bottom", active: true, goTo: "faixa" }),
  ],
  notes: [{ elementId: "rodadas", text: "Ao chegar no limite, a automação pausa.", unitIds: ["u1"] }],
};

const band: Screen = {
  id: "faixa", title: "Em andamento", surface: "panel", address: null, purpose: "Mostra a etapa atual.", unitIds: ["u1"],
  elements: [
    element("estado", "status", "Automação em andamento", { tone: "success" }), element("abas", "tabs", "Seções", { items: ["Ações", "Limites"], value: "Ações" }),
    element("acoes", "table", "Ações registradas", { items: ["Hora", "Ação"], rows: ["10:02 | Revisão iniciada"] }), element("lista", "list", "Avisos", { items: ["Nenhum aviso"] }),
    element("erro", "notice", "A etapa falhou.", { tone: "danger" }), element("voltar", "link", "Ver configuração", { goTo: "form" }),
  ],
  notes: [],
};

export const automationScreens = (): ModuleOf<"screens"> => ({ ...moduleBase("telas", "Como fica"), type: "screens", screens: [form, band] });
