import { literalRegions } from "./literalRegions";
import { lineEnd, type Region } from "./maskRegions";
import { isCounter, isSensitiveName } from "./sensitiveNames";

const ASSIGNMENT = /(?<![\w$.-])([A-Za-z_$][\w$.-]{0,120})(?:\\?["'`])?\]?[^\S\n]{0,20}(?:[!?]?:=?|\?\?=|\|\|=|=>|[=!]==?|=)/gu;
const NAMED_ARGUMENT = /\(\s{0,20}["'`]([\w$.-]{1,120})["'`]\s{0,20},/gu;
const LITERAL_START = /^[\\"'`({]|^\[\s*(?:["'`\]]|$)/u;
const HARMLESS_VALUE = /^(?:null|true|false|~|none|\$\{?\w+\}?|\$\{\{.*\}\}|\{\{.*\}\}|<[\w\s-]+>|!(?:Ref|GetAtt|Sub)\s.*|(?:string|number|boolean|unknown|undefined)(?:\s*\|.*)?)[;,]?$/iu;
const BLOCK_VALUE = /^(?:[|>][+-]?\d?[+-]?\s*(?:#.*)?)?$/u;
const NUMBER_VALUE = /^[^\S\n]*(\d{4,})[^\S\n]*(?:[,;})\r\n]|$)/u;
const NUMBER_REACH = 64;
const LIST_ITEM = /^\s*-\s+(?![\w.-]+:\s)/u;
const NESTED_KEY = /^\s*(?:-\s+)?["']?[\w.-]+["']?:(?:\s|$)/u;
type Assignment = { name: string; start: number; valueStart: number };

export function assignedSecretRegions(text: string, isCode: boolean) {
  const regions: Region[] = [];
  for (const assignment of sensitiveAssignments(text)) {
    if (assignment.start < (regions.at(-1)?.end ?? 0)) continue;
    regions.push(...isCode ? codeRegions(text, assignment) : configRegions(text, assignment));
  }
  return regions;
}

function sensitiveAssignments(text: string): Assignment[] {
  const matches = [...text.matchAll(ASSIGNMENT), ...text.matchAll(NAMED_ARGUMENT)].filter((match) => isSensitiveName(match[1]!));
  return matches.map((match) => ({ name: match[1]!, start: match.index, valueStart: match.index + match[0].length })).sort((left, right) => left.start - right.start);
}

function codeRegions(text: string, { name, valueStart }: Assignment) {
  const number = NUMBER_VALUE.exec(text.slice(valueStart, valueStart + NUMBER_REACH))?.[1];
  if (!number || isCounter(name, number)) return literalRegions(text, valueStart);
  const start = text.indexOf(number, valueStart);
  return [{ start, end: start + number.length }];
}

function configRegions(text: string, { name, start, valueStart }: Assignment): Region[] {
  const end = lineEnd(text, valueStart);
  const raw = text.slice(valueStart, end);
  const value = raw.trim();
  if (BLOCK_VALUE.test(value)) return nestedRegions(text, { start, end, block: value.length > 0 });
  if (LITERAL_START.test(value)) return literalRegions(text, valueStart);
  if (HARMLESS_VALUE.test(value) || isCounter(name, value.replace(/[,;]$/u, ""))) return [];
  return [{ start: valueStart + raw.length - raw.trimStart().length, end: valueStart + raw.trimEnd().length }];
}

function nestedRegions(text: string, input: { start: number; end: number; block: boolean }) {
  const parentIndent = indentOf(text.slice(text.lastIndexOf("\n", input.start) + 1, input.start + 1));
  const regions: Region[] = [];
  let end = input.end;
  while (end < text.length) {
    const next = lineEnd(text, end + 1);
    const line = text.slice(end + 1, next);
    const inside = indentOf(line) > parentIndent || LIST_ITEM.test(line) && indentOf(line) === parentIndent;
    if (line.trim() && (!inside || !input.block && NESTED_KEY.test(line))) return regions;
    if (line.trim()) regions.push({ start: end + 1 + indentOf(line), end: next });
    end = next;
  }
  return regions;
}

function indentOf(line: string) {
  return line.length - line.trimStart().length;
}
