import type { ComprehensionProfile } from "../comprehensionSource";
export const reviewProfile: ComprehensionProfile = {
  id: "review", roles: [{ id: "expected", label: "esperado" }, { id: "observed", label: "observado" }, { id: "evidence", label: "evidência" }],
  reading: "Extraia esperado, observado, achados, severidade e evidências.",
  teaching: "Compare esperado × observado e explique cada achado com severidade e evidência. O destaque é a lista de casos dos achados.",
  questions: ["O que divergiu do esperado?", "Que evidência sustenta a severidade?"], reportsState: true,
};
