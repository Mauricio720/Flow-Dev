import type { ComprehensionProfile } from "../comprehensionSource";
export const genericProfile: ComprehensionProfile = {
  id: "generic", roles: [{ id: "purpose", label: "propósito" }, { id: "structure", label: "estrutura" }, { id: "decisions", label: "decisões" }, { id: "evidence", label: "evidências" }],
  reading: "Extraia propósito, estrutura, regras, decisões, exemplos e evidências.",
  teaching: "Escolha uma composição que explique a estrutura e as consequências com clareza.",
  questions: ["Qual é a ideia central?", "Que decisão muda o resultado?"], reportsState: true,
};
