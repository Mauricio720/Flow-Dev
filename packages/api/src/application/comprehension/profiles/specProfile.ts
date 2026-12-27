import type { ComprehensionProfile } from "../comprehensionSource";
import { PENDING_STEP } from "../readingSteps";
export const specProfile: ComprehensionProfile = {
  id: "spec",
  roles: [{ id: "goal", label: "objetivo" }, { id: "change", label: "o que muda" }, { id: "screens", label: "telas" }, { id: "requirements", label: "requisitos" }, { id: "scenarios", label: "cenários" }, { id: "pending", label: "o que ainda depende de decisão da pessoa" }, { id: "coverage", label: "cobertura" }],
  reading: [
    "Extraia objetivo, o que muda, telas, critérios, cenários, regras de negócio e cobertura. Em `goal` entram o objetivo, o problema, para quem é, o resultado esperado e o que ficou fora do escopo. Em `change` entram como é hoje e como fica depois.",
    "De cada tela, extraia onde ela aparece e o texto literal de títulos, campos, opções, botões, avisos e estados (vazio, em andamento, erro, sem permissão), e o que acontece depois de cada ação.",
    "Em `pending` entram só perguntas em aberto e premissas que a pessoa ainda precisa confirmar; decisão já tomada não é pendência.",
  ].join("\n"),
  teaching: "A pessoa lê para entender para que a spec serve e decidir se ela pode seguir para execução.",
  questions: ["Para que esta spec serve?", "O que muda em relação a hoje?", "Como o produto fica para quem usa?", "Que regra muda o que acontece?", "Que requisito fica sem prova?"],
  reportsState: true, opensWithGoal: true,
  steps: [
    { id: "goal", label: "Objetivo", roles: ["goal"], empty: "O documento não diz o objetivo.", guide: "Preencha `goal`; módulos aqui são só apoio, como a ilustração do modelo mental." },
    { id: "change", label: "O que muda", roles: ["change"], empty: "O documento não compara hoje e depois.", guide: "Compare hoje e depois, com `comparison` ou `table`: de um lado como é, do outro como fica." },
    { id: "screens", label: "Como fica", roles: ["screens"], empty: "O documento não descreve telas nem um percurso.", guide: "Havendo qualquer tela, o módulo principal é a prévia de telas (`screens`): uma tela por momento do percurso, inclusive os estados de erro, pausa ou vazio que a spec define, com os botões ligando uma à outra. Sem tela, use a jornada do fluxo." },
    { id: "rules", label: "Regras", roles: ["requirements", "scenarios"], empty: "O documento não define regras.", guide: "Mostre as regras que mudam o que acontece, começando pela que mais muda o resultado." },
    PENDING_STEP,
    { id: "coverage", label: "Cobertura", roles: ["coverage"], empty: "O documento não diz como os requisitos serão provados.", guide: "Diga em palavras o que cada critério prova e destaque o que fica sem prova." },
  ],
};
