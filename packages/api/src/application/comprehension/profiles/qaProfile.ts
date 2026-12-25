import type { ComprehensionProfile } from "../comprehensionSource";
export const qaProfile: ComprehensionProfile = {
  id: "qa", roles: [{ id: "journey", label: "jornada" }, { id: "passed", label: "passou" }, { id: "failed", label: "falhou" }, { id: "not_run", label: "não rodou" }],
  reading: "Extraia a jornada, cenários, observações, evidências e o estado de cada verificação.",
  teaching: "Separe o que passou, falhou e não rodou; ligue observações às evidências. Os cenários ficam numa lista de casos, um por cenário.",
  questions: ["Que parte da jornada foi exercitada?", "O que ficou sem rodar?"], reportsState: true,
};
