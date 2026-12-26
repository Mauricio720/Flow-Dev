import type { ComprehensionProfile } from "../comprehensionSource";
export const specProfile: ComprehensionProfile = {
  id: "spec", roles: [{ id: "goal", label: "objetivo" }, { id: "requirements", label: "requisitos" }, { id: "scenarios", label: "cenários" }, { id: "coverage", label: "cobertura" }],
  reading: "Extraia objetivo, telas, critérios, cenários, regras de negócio e cobertura. De cada tela, extraia onde ela aparece e o texto literal de títulos, campos, opções, botões, avisos e estados (vazio, em andamento, erro, sem permissão), e o que acontece depois de cada ação. Extraia também premissas, perguntas em aberto e o que ficou fora do escopo.",
  teaching: [
    "A pessoa lê para decidir se a spec pode seguir para execução. Mostre primeiro como o produto fica, depois as regras que mudam o resultado, depois o que ainda depende de decisão dela e, por último, a cobertura.",
    "Havendo qualquer tela, o destaque é a prévia de telas (`screens`), o primeiro módulo da primeira seção, em arranjo `wide`; a ilustração do modelo mental vem depois dela: uma tela por momento do percurso, inclusive os estados de erro, pausa ou vazio que a spec define, com os botões ligando uma à outra. Sem tela, o destaque é a jornada do fluxo.",
    "Premissas e perguntas em aberto aparecem em módulo próprio, `essential`, dizendo o que muda conforme a resposta. Sem nenhuma, não crie o módulo.",
    "A tabela de requisito e critério é `detail`, a última seção, e diz em palavras o que cada critério prova; destaque o que fica sem prova.",
  ].join("\n"),
  questions: ["Como o produto fica para quem usa?", "Que regra muda o que acontece?", "O que ainda depende de uma decisão?", "Que requisito fica sem prova?"], reportsState: true,
};
