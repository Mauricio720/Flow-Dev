import { maskSecrets } from "../comprehension/secretMask";
import { assignedSecretRegions } from "./assignedSecretRegions";
import { knownSecretRegions, namedSecretRegions } from "./knownSecretRegions";
import { maskRegions, REMOVED_SECRET } from "./maskRegions";
import { maskPrivateKeys } from "./privateKeyMask";

const LINE_PIECE = /[^\n]{1,2000}\n?|\n/gu;
const CODE_WITH_EXPRESSIONS = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|py|rb|php|go|rs|java|kts?|scala|swift|cs|fs|vb|cc?|cpp|h|hpp|mm?|dart|exs?|erl|clj|lua|r|sql|html?)$/iu;

export function maskProjectText(text: string, path = "") {
  const withoutKeys = maskPrivateKeys(text);
  const regions = [...assignedSecretRegions(withoutKeys, CODE_WITH_EXPRESSIONS.test(path)), ...namedSecretRegions(withoutKeys), ...knownSecretRegions(withoutKeys)];
  return maskCommonSecrets(maskRegions(withoutKeys, regions));
}

export function maskProjectAnswer(text: string) {
  return text.split(REMOVED_SECRET).map((part) => {
    const withoutKeys = maskPrivateKeys(part);
    return maskCommonSecrets(maskRegions(withoutKeys, knownSecretRegions(withoutKeys)));
  }).join(REMOVED_SECRET);
}

function maskCommonSecrets(text: string) {
  const maskPart = (part: string) => (part.match(LINE_PIECE) ?? []).map(maskSecrets).join("");
  return text.split(REMOVED_SECRET).map(maskPart).join(REMOVED_SECRET);
}
