export const MAP_HINT = "Selecione um nó ou uma ligação para ver os vizinhos.";
export const ALL_CONNECTIONS_LABEL = "Todas as ligações";
export const CONNECTIONS_LABEL = "Ligações";
export const NO_CONNECTIONS = "Sem ligações.";
export const RESULT_MARK = "Resultado";
export const NO_REGION_LABEL = "Sem região";

export const connectionText = (from: string, to: string, label: string | null, conditional: boolean) => {
  const base = `${from} → ${to}`;
  if (!label) return conditional ? `${base} · ligação condicional` : base;
  return conditional ? `${base} · condição: ${label}` : `${base} · ${label}`;
};

export const JOURNEY_HINT = "Selecione um passo para ver entradas, saídas e desvios.";
export const JOURNEY_STEPS_LABEL = "Passos";
export const SCENARIOS_LABEL = "Cenários";
export const ALL_STEPS_LABEL = "Todos os passos";
export const scenarioText = (name: string) => `Cenário: ${name}`;

export const UNSPECIFIED_CASE = "A fonte não especifica este caso";
export const DEFAULT_RESULT = "Resultado padrão";
export const UNCHANGED_RESULT = "O resultado não mudou em relação ao anterior.";
export const DECIDED_BY = "Regra";
export const enteredText = (title: string) => `Entrou: ${title}`;
export const leftText = (title: string) => `Saiu: ${title}`;

export const ASPECTS_LABEL = "Aspectos";
export const ILLUSTRATIVE_EXAMPLE = "Exemplo ilustrativo";
export const MARKED_LINE = "destacada";
export const CHANGE_TEXT = { added: "linha adicionada", removed: "linha removida" } as const;

export const PROTOTYPE_NOTICE = "Protótipo ilustrativo";
export const SCREEN_LABEL = "Protótipo da tela";
export const CRITERIA_LABEL = "Critérios deste quadro";
export const FRAMES_LABEL = "Quadros";
export const PREVIOUS_FRAME = "Anterior";
export const NEXT_FRAME = "Avançar";
export const ACTOR_LABEL = "Ator";
export const ACTION_LABEL = "Ação";
export const OBSERVABLE_LABEL = "O que se observa";
export const EMPHASIZED = "em destaque";
export const nextFrameText = (label: string, frame: string) => `${label} → ${frame}`;

export const PREVIEW_NOTICE = "Prévia ilustrativa, com valores de exemplo. Nada é executado.";
export const SCREENS_LABEL = "Telas";
export const NOTES_LABEL = "O que observar";
export const PREVIEW_HINT = "Os botões com seta levam à tela seguinte.";
export const CHECKED = "marcado";
export const UNCHECKED = "desmarcado";
export const CURRENT_ITEM = "atual";
export const previewLabel = (title: string) => `Prévia da tela ${title}`;
export const noteMarkText = (position: number) => `nota ${position}`;
export const goToText = (screen: string) => `Abre a tela ${screen}`;

export const CASES_LABEL = "Casos";
export const EXPECTED_LABEL = "Esperado";
export const OBSERVED_LABEL = "Observado";
export const IMPACT_LABEL = "Impacto";
export const casesCountText = (shown: number, total: number) => total === 1 ? `${shown} de 1 caso` : `${shown} de ${total} casos`;
