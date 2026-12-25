import { maskSecrets } from "../secretMask";
import type { SourceFile } from "../comprehensionSource";

const ADDRESS = /(?:https?:\/\/|\bwww\.)\S+/iu;
const FILE_NAME = /(?:^|[\s"'“”‘’()[\]{}:=])(?<name>(?:\.[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)*|[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)+)\.?)(?=$|[\s"'“”‘’()[\]{}:,;!?])/giu;
const SLASH_PHRASE = /^[\p{L}\p{N}_-]+\/[\p{L}\p{N}_-]+$/u;
const RATIO = /^\d+\/\d+$/u;

export function checkScene(purpose: string, scene: string, files: SourceFile[]) {
  return isUnsafe(purpose, files) || isUnsafe(scene, files);
}

function isUnsafe(value: string, files: SourceFile[]) {
  return hasPathOrAddress(value) || /```|`[^`]+`|\b(?:const|function|return|import|export)\b/iu.test(value) || maskSecrets(value) !== value || files.some((file) => hasEightSourceWords(value, file.text));
}

function hasPathOrAddress(value: string) {
  if (ADDRESS.test(value) || hasFileName(value)) return true;
  const slashTokens = value.match(/[^\s]+[\\/][^\s]*/gu) ?? [];
  return slashTokens.some((token) => {
    const normalized = token.replace(/^[([{]+|[)\]},.!?;:]+$/gu, "");
    return !SLASH_PHRASE.test(normalized) && !RATIO.test(normalized);
  }) || /(?:^|\s)\/[\p{L}\p{N}_.-]+(?:$|[\s.,!?;:])/u.test(value);
}

function hasFileName(value: string) {
  return [...value.matchAll(FILE_NAME)].some((match) => {
    const name = match.groups?.name ?? "";
    return !/^\d+(?:\.\d+)+\.?$/u.test(name);
  });
}

function hasEightSourceWords(value: string, source: string) {
  const words = (text: string) => text.toLocaleLowerCase("pt-BR").match(/[\p{L}\p{N}]+/gu) ?? [];
  const scene = words(value);
  const sourceWords = words(source);
  return scene.some((_word, index) => index + 8 <= scene.length && hasSequence(scene.slice(index, index + 8), sourceWords));
}

function hasSequence(sequence: string[], source: string[]) {
  return source.some((_word, index) => sequence.every((word, offset) => source[index + offset] === word));
}
