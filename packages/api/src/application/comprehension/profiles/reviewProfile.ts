import type { ComprehensionProfile } from "../comprehensionSource";
import { REPORT_ROLES, reportSteps } from "./reportSteps";
export const reviewProfile: ComprehensionProfile = {
  id: "review", roles: [REPORT_ROLES.result, { id: "expected", label: "o que era esperado" }, { id: "observed", label: "o que deu errado" }, REPORT_ROLES.pending, { id: "evidence", label: "o que foi conferido" }],
  reading: "Extraia o veredito, o esperado, os achados ou critérios pendentes e bloqueados, a severidade e as evidências. Em `observed` entram só problemas; o que passou na conferência é `evidence`.",
  teaching: "Compare esperado × observado e explique cada achado com severidade e evidência.",
  questions: ["Qual foi o resultado?", "O que divergiu do esperado?", "Que evidência sustenta o resultado?"], reportsState: true,
  steps: reportSteps({
    wrong: { roles: ["observed"], guide: "O módulo principal é a lista de casos dos achados ou dos critérios não cumpridos." },
    checked: { roles: ["expected", "evidence"], guide: "Mostre o que foi conferido, com a evidência, e o que não foi possível conferir." },
  }),
};
