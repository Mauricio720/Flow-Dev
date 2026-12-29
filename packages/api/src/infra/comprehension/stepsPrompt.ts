import type { ComprehensionProfile } from "../../application/comprehension/comprehensionSource";

const RULES = [
  "- `steps` traz uma entrada por etapa, com o `id` acima. `summary` é uma frase curta que já responde à etapa, com as afirmações que a sustentam em `unitIds`.",
  "- `sections` traz no máximo uma seção por etapa, e o `id` da seção é o `id` da etapa. Não crie outra seção, título nem abertura.",
  "- O primeiro módulo da seção é o principal: escolha o que responde melhor à etapa, nunca uma ilustração. Os visuais (`map`, `journey`, `simulation`, `comparison`, `storyboard`, `screens`, `chart` e `illustration`) ficam sempre abertos; `text`, `table`, `cases` e `code` que não forem o principal ficam fechados em “Ver mais”. Traga só os que acrescentam algo.",
  "- Prefira mostrar a descrever: quando a etapa tiver fluxo, dependência, condição, escolha ou quantidade, o principal é um visual que a pessoa possa explorar, e a tabela ou o texto vem depois, como apoio. Use tabela ou texto como principal só quando nenhum visual responder melhor, sem inventar dado para caber num visual.",
  "- Use `chart` quando a fonte trouxer duas ou mais quantidades comparáveis, na mesma unidade e escritas na evidência.",
  "- Inclua de 2 a 4 ilustrações no documento, em etapas diferentes, cada uma sobre uma ideia que ajuda a entender. Documento curto e simples pode ter menos.",
  "- Quando nenhuma afirmação tratar da etapa, use `empty` verdadeiro, `summary` nulo e nenhuma seção. Se alguma afirmação tiver um papel da etapa, ela não pode vir vazia.",
  "- Cada etapa precisa de um módulo que responda a uma pergunta do plano; várias etapas podem usar a mesma pergunta quando a representação for a mesma.",
  "- Não repita numa etapa o que outra já disse. Escreva frases curtas, sem código da fonte.",
].join("\n");
const GOAL_RULES = "- `goal` é a primeira etapa: `statement` é uma frase que diz para que o documento serve; `problem`, `audience`, `result` e `outOfScope` respondem em até duas frases qual é o problema, para quem é, o que muda no fim e o que fica de fora. Use nulo quando o documento não disser; não deduza.";
const NO_GOAL_RULE = "- `goal` é nulo neste documento.";

export function stepsPrompt({ steps, opensWithGoal }: Pick<ComprehensionProfile, "steps" | "opensWithGoal">) {
  if (!steps) return "";
  const sequence = steps.map(({ id, label, roles, guide }, index) => `${index + 1}. \`${id}\` — ${label} (papéis: ${roles.join(", ")}). ${guide}`);
  return ["Sequência de leitura: a pessoa vê uma etapa por vez, nesta ordem. Estas regras valem sobre as de seção, abertura e arranjo.", ...sequence, RULES, opensWithGoal ? GOAL_RULES : NO_GOAL_RULE].join("\n");
}
