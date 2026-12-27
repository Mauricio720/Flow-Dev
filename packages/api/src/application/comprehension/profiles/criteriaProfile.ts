import type { ComprehensionProfile } from "../comprehensionSource";
import { PENDING_STEP } from "../readingSteps";
export const criteriaProfile: ComprehensionProfile = {
  id: "criteria",
  roles: [{ id: "goal", label: "objetivo" }, { id: "change", label: "o que muda" }, { id: "accepted", label: "critérios de aceite" }, { id: "pending", label: "o que ainda depende de decisão da pessoa" }, { id: "evidence", label: "testes previstos" }],
  reading: "Extraia objetivo, o que muda, cada critério de aceite, os testes previstos e o que fica sem prova automática. Em `goal` entram o objetivo, o problema, para quem é, o resultado esperado e o que ficou fora do escopo. Em `pending` entram só perguntas em aberto que a pessoa ainda precisa responder; decisão já registrada não é pendência.",
  teaching: "A pessoa lê para decidir se aprova os critérios antes da implementação. Agrupe os critérios pelo que a pessoa vai perceber, não pela ordem dos códigos.",
  questions: ["Para que este trabalho serve?", "O que muda em relação a hoje?", "O que precisa ser verdade para aceitar?", "O que nenhum teste prova?"],
  reportsState: true, opensWithGoal: true,
  steps: [
    { id: "goal", label: "Objetivo", roles: ["goal"], empty: "O documento não diz o objetivo.", guide: "Preencha `goal` e traga a ilustração do modelo mental; outros módulos aqui são só apoio." },
    { id: "change", label: "O que muda", roles: ["change"], empty: "O documento não diz o que muda.", guide: "Mostre o que a pessoa vai perceber de diferente, comparando hoje e depois quando o documento permitir." },
    { id: "accepted", label: "O que será aceito", roles: ["accepted"], empty: "O documento não define critérios.", guide: "Mostre todos os critérios, agrupados por assunto, dizendo em palavras o que cada um exige." },
    PENDING_STEP,
    { id: "proof", label: "Como se prova", roles: ["evidence"], empty: "O documento não prevê testes.", guide: "Ligue cada grupo de critérios aos testes previstos e destaque o que fica sem prova automática." },
  ],
};
