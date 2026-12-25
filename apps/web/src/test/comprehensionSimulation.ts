import type { ModuleOf } from "@/features/comprehension/moduleContract";
import { moduleBase } from "./comprehensionV2";

const rule = (id: string, optionId: string, title: string, highlights: string[]) => ({ id, when: [{ conditionId: "alteracao", optionId }], outcome: { title, detail: `Detalhe de ${title}.`, highlights, unitIds: ["u1"] }, unitIds: ["u1"] });

export const webSimulation = (overrides: Partial<ModuleOf<"simulation">> = {}): ModuleOf<"simulation"> => ({
  ...moduleBase("simulacao", "O que ler"), type: "simulation", mapId: "mapa", match: "all",
  conditions: [{ id: "alteracao", label: "O que vou alterar", multiple: true, options: [{ id: "frontend", label: "frontend" }, { id: "trpc", label: "cliente tRPC" }, { id: "docs", label: "documentos" }] }],
  rules: [rule("r1", "frontend", "Leia o AGENTS.md do web", ["rota"]), rule("r2", "trpc", "Leia a skill de tRPC", ["servico"])],
  fallback: null,
  ...overrides,
});
