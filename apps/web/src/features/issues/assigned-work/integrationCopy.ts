export const INTEGRATION_RESOLVING = "Resolvendo conflitos com a base";
export const INTEGRATION_AWAITING_ANSWER = "Esperando sua resposta";
export const INTEGRATION_FAILED = "Não foi possível integrar a base";
export const INTEGRATION_OPEN_SESSION_LABEL = "Abrir sessão";
export const INTEGRATION_ANSWER_LABEL = "Responder";

export const INTEGRATION_LABEL = "Integração da base";
export const INTEGRATION_EXTRA_FILES_HEADING = "Outros arquivos que a IA alterou";
export const INTEGRATION_DECISION_LABEL = { trabalho: "Manteve o trabalho", base: "Manteve a base", combinado: "Combinou os dois" } as const;

const INTEGRATION_HEADLINE = {
  current: (base: string) => `Base ${base} sem conflitos`,
  integrated: (base: string) => `Base ${base} integrada`,
  resolved: (base: string) => `Base ${base} integrada com conflitos resolvidos`,
  resolving: (base: string) => `Conflitos com a base ${base}`,
  conflict: (base: string) => `A base ${base} conflita com o trabalho`,
  failed: (base: string) => `A base ${base} não foi integrada`,
  unavailable: (base: string) => `A base ${base} não foi conferida`,
  kept_local: (base: string) => `A base ${base} não foi conferida`,
} as const;

const SHORT_SHA_LENGTH = 7;

export function integrationHeadline({ result, baseBranch, baseSha }: { result: keyof typeof INTEGRATION_HEADLINE; baseBranch: string; baseSha: string | null }) {
  const headline = INTEGRATION_HEADLINE[result](baseBranch);
  return baseSha ? `${headline} (${baseSha.slice(0, SHORT_SHA_LENGTH)})` : headline;
}

export const conflictCountText = (count: number) => `${count} ${count === 1 ? "arquivo em conflito" : "arquivos em conflito"}`;

export const OTHER_PULL_REQUESTS_HEADING = "Outros PRs abertos em conflito com o trabalho";
export const OTHER_PULL_REQUESTS_UNCHECKED = "Os outros PRs abertos não foram conferidos.";
export const pullRequestConflictTitle = ({ number, title }: { number: number; title: string }) => `PR #${number}: ${title}`;
