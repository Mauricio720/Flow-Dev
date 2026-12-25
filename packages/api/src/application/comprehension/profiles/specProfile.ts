import type { ComprehensionProfile } from "../comprehensionSource";
export const specProfile: ComprehensionProfile = {
  id: "spec", roles: [{ id: "goal", label: "objetivo" }, { id: "requirements", label: "requisitos" }, { id: "scenarios", label: "cenários" }, { id: "coverage", label: "cobertura" }],
  reading: "Extraia objetivo, telas, critérios, cenários, regras de negócio e cobertura.",
  teaching: "Explique a relação entre tela, critérios e cobertura; destaque o que fica sem prova. Havendo tela ou fluxo, o destaque é o storyboard; senão, a tabela de requisito e critério.",
  questions: ["Qual fluxo atende a cada requisito?", "Que critério ainda não tem cobertura?"], reportsState: true,
};
