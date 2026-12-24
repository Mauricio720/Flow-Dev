import type { SourceFile } from "./comprehensionSource";

export function locateExcerpt(file: SourceFile, excerpt: string) {
  const source = normalizeWithOffsets(file.text);
  const target = normalizeWithOffsets(excerpt).text;
  if (!target) return null;
  const index = source.text.indexOf(target);
  if (index < 0) return null;
  const start = source.offsets[index];
  const final = source.offsets[index + target.length - 1];
  if (start === undefined || final === undefined) return null;
  return { path: file.path, start, end: final + 1 };
}

function normalizeWithOffsets(value: string) {
  let text = "";
  const offsets: number[] = [];
  let whitespace = false;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index] ?? "";
    if (/\s/u.test(character)) {
      if (!whitespace && text) { text += " "; offsets.push(index); }
      whitespace = true;
    } else { text += character; offsets.push(index); whitespace = false; }
  }
  return { text: text.trimEnd(), offsets };
}
