import type { ComprehensionProfile } from "../comprehensionSource";
import { REPORT_ROLES, reportSteps } from "./reportSteps";
export const qaProfile: ComprehensionProfile = {
  id: "qa", roles: [REPORT_ROLES.result, { id: "journey", label: "jornada" }, { id: "passed", label: "passou" }, { id: "failed", label: "falhou" }, REPORT_ROLES.pending, { id: "not_run", label: "não rodou" }],
  reading: "Extraia o resultado, a jornada, cenários, observações, evidências e o estado de cada verificação.",
  teaching: "Separe o que passou, falhou e não rodou; ligue observações às evidências.",
  questions: ["Qual foi o resultado?", "O que falhou para quem usa?", "O que ficou sem rodar?"], reportsState: true,
  steps: reportSteps({
    wrong: { roles: ["failed"], guide: "O módulo principal é a lista de casos dos bugs e cenários que falharam, dizendo o que a pessoa percebe." },
    checked: { roles: ["journey", "passed", "not_run"], guide: "Mostre os cenários numa lista de casos, um por cenário, separando o que passou do que não rodou." },
  }),
};
