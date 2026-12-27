import type { ComprehensionProfile } from "../comprehensionSource";
import { REPORT_ROLES, reportSteps } from "./reportSteps";
export const regressionProfile: ComprehensionProfile = {
  id: "regression", roles: [REPORT_ROLES.result, { id: "failed", label: "falhas" }, REPORT_ROLES.pending, { id: "checked", label: "suítes e comandos rodados" }],
  reading: "Extraia o resultado, cada falha com a classificação (feature, base ou instável), a causa, a correção sugerida e os comandos rodados com o resultado.",
  teaching: "Separe a quebra causada pelo trabalho da falha que já existia e da instável; só a primeira pede correção aqui.",
  questions: ["Qual foi o resultado?", "O que este trabalho quebrou?", "O que foi rodado?"], reportsState: true,
  steps: reportSteps({
    wrong: { roles: ["failed"], guide: "O módulo principal é a lista de casos das falhas, com a causa e a correção sugerida." },
    checked: { roles: ["checked"], guide: "Mostre os comandos rodados, o resultado de cada um e o que não rodou." },
  }),
};
