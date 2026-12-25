const OBLIGATION = ["deve", "obrigatório", "sempre", "nunca", "não pode", "proibido", "must", "shall", "always", "never", "required"];
const RECOMMENDATION = ["recomenda", "prefira", "evite", "convém", "should", "prefer", "avoid", "recommended"];

function normalize(value: string) { return value.normalize("NFD").replace(/[\u0300-\u036f]/gu, "").toLocaleLowerCase("pt-BR"); }
function hasWord(text: string, word: string) { return new RegExp(`(?:^|[^\\p{L}\\p{N}_])${word.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}(?=$|[^\\p{L}\\p{N}_])`, "iu").test(text); }

export function containsAnyWord(text: string, words: string[]) {
  const plain = normalize(text);
  return words.some((word) => hasWord(plain, normalize(word)));
}

export function ruleWords(text: string) {
  const plain = stripCode(text);
  return { obligation: containsAnyWord(plain, OBLIGATION), recommendation: containsAnyWord(plain, RECOMMENDATION) };
}

export function forceIsDoubtful(force: string | null, evidence: string) {
  if (!force) return false;
  const words = ruleWords(stripCode(evidence));
  const obligation = ["obligation", "prohibition", "restriction"].includes(force);
  return obligation ? words.recommendation && !words.obligation : words.obligation && !words.recommendation;
}

function stripCode(value: string) {
  return value.replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/gu, " ").replace(/`[^`]*`/gu, " ");
}
