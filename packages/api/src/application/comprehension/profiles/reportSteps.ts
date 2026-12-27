import { PENDING_STEP, type StepDefinition } from "../readingSteps";

type ReportSteps = { wrong: Pick<StepDefinition, "roles" | "guide">; checked: Pick<StepDefinition, "roles" | "guide"> };

export const REPORT_ROLES = {
  result: { id: "result", label: "resultado da rodada" },
  pending: { id: "pending", label: "o que ainda depende de decisão da pessoa" },
};

export function reportSteps({ wrong, checked }: ReportSteps): StepDefinition[] {
  return [
    { id: "result", label: "Resultado", roles: [REPORT_ROLES.result.id], empty: "O relatório não diz o resultado.", guide: "Diga o veredito e o motivo principal em palavras simples." },
    { id: "wrong", label: "O que deu errado", empty: "O relatório não aponta problemas.", ...wrong },
    PENDING_STEP,
    { id: "checked", label: "O que foi conferido", empty: "O relatório não diz o que foi conferido.", ...checked },
  ];
}
