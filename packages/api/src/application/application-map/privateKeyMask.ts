import { lineEnd, maskRegions, type Region } from "./maskRegions";

const KEY_MARKER = /-{4,5} ?(BEGIN|END) (?:[A-Z0-9]+ ){0,4}PRIVATE KEY(?: BLOCK)? ?-{4,5}/gu;
const KEY_HEADER = /^(?:Proc-Type|DEK-Info|Version|Comment|Subject): ?/u;
const LINE_DECORATION = /\\[rn]?|["'`,;#*>|]|\s\+$/gu;
const KEY_BODY = /^[A-Za-z0-9+/=]*$/u;
const BEGIN = "BEGIN";

export function maskPrivateKeys(text: string) {
  return maskRegions(text, keyRegions(text));
}

function keyRegions(text: string) {
  const regions: Region[] = [];
  let opened: Region[] = [];
  for (const marker of text.matchAll(KEY_MARKER)) {
    const found = { start: marker.index, end: marker.index + marker[0].length };
    if (marker[1] === BEGIN) { opened.push(found); continue; }
    const start = opened[0]?.start ?? bodyStart(text, found.start, regions.at(-1)?.end ?? 0);
    regions.push({ start, end: found.end });
    opened = [];
  }
  return [...regions, ...unfinishedRegions(text, opened)];
}

function unfinishedRegions(text: string, opened: Region[]) {
  const regions: Region[] = [];
  for (const { start, end } of opened) {
    if (start < (regions.at(-1)?.end ?? 0)) continue;
    regions.push({ start, end: bodyEnd(text, end) });
  }
  return regions;
}

function bodyEnd(text: string, from: number) {
  let end = lineEnd(text, from);
  while (end < text.length) {
    const next = lineEnd(text, end + 1);
    if (!isKeyMaterial(text.slice(end + 1, next))) return end;
    end = next;
  }
  return end;
}

function bodyStart(text: string, from: number, floor: number) {
  const lines = text.slice(floor, from).split("\n");
  let start = from - lines.pop()!.length;
  while (lines.length && isKeyMaterial(lines.at(-1)!)) start -= lines.pop()!.length + 1;
  return start;
}

function isKeyMaterial(line: string) {
  const content = line.trim().replace(LINE_DECORATION, "").trim();
  return KEY_HEADER.test(content) || KEY_BODY.test(content);
}
