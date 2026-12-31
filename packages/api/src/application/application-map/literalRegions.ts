import type { Region } from "./maskRegions";

const LITERAL = /"""[\s\S]{0,4000}?"""|'''[\s\S]{0,4000}?'''|\\"[^\n]*?\\"|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|`(?:[^`\\]|\\[\s\S])*`?/uy;
const QUOTES = /^[\\"'`]+|[\\"'`]+$/gu;
const EXPRESSION_LIMIT = 1_000;
const LOOKUP_CALL = /(?:\b(?:get|getAll|getItem|has|header|headers|cookie|cookies|getenv|env|requireEnv|optionalEnv|import|require|text|varchar|char|uuid|pgTable)\(|[\w\])]\[)\s*$/iu;
const LOOKUP_NAME = /^[A-Za-z][A-Za-z_.:/@-]*$/u;
const LOOKUP_REACH = 24;
const PACKAGE_VERSION = /^(?:[~^]|[<>]=?)?\d+\.\d+\.\d+(?:-[a-z]+(?:\.\d+)*)?$|^workspace:[*^~]$/u;
const TYPE_NAME = /^(?:string|number|boolean|object|undefined|function|bigint)$/u;
const COMPARISON = /[=!]==?\s*$/u;
const HEADER_TEMPLATE = /^(?:(?:Bearer|Basic|token)\s*)?$/iu;
const LINE_CONTINUES = /[=(+?|&[,]\s*$/u;
const NEXT_CONTINUES = /^\s*(?:["'`]|\?\?|\|\||[?:+.]\s*)/u;
const VALUE_MARK = /[\\"'`()[\]{},;\n]/gu;
const OPENING = "([";
const CLOSING = ")]";
const VALUE_ENDS = ",;";

export function literalRegions(text: string, from: number) {
  const regions: Region[] = [];
  const limit = Math.min(text.length, from + EXPRESSION_LIMIT);
  let depth = 0;
  for (let position = nextMark(text, from); position < limit; position = nextMark(text, position + 1)) {
    const literal = literalAt(text, position);
    if (literal) {
      if (!isHarmless(text, literal)) regions.push(literal);
      position = literal.end - 1;
      continue;
    }
    const character = text[position]!;
    if (OPENING.includes(character)) depth += 1;
    if (CLOSING.includes(character)) depth -= 1;
    if (depth < 0 || endsValue(text, { from, position, depth })) return regions;
  }
  return regions;
}

function nextMark(text: string, from: number) {
  VALUE_MARK.lastIndex = from;
  return VALUE_MARK.exec(text)?.index ?? text.length;
}

function literalAt(text: string, position: number): Region | null {
  if (!"\\\"'`".includes(text[position]!)) return null;
  LITERAL.lastIndex = position;
  const found = LITERAL.exec(text);
  return found ? { start: position, end: position + found[0].length } : null;
}

function endsValue(text: string, { from, position, depth }: { from: number; position: number; depth: number }) {
  const character = text[position]!;
  if (character === "{" || character === "}") return true;
  if (depth > 0) return false;
  if (VALUE_ENDS.includes(character)) return true;
  if (character !== "\n") return false;
  const before = text.slice(Math.max(from - 1, position - LOOKUP_REACH), position);
  return !LINE_CONTINUES.test(before) && !NEXT_CONTINUES.test(text.slice(position, position + LOOKUP_REACH * 4));
}

function isHarmless(text: string, { start, end }: Region) {
  const value = text.slice(start, end).replace(QUOTES, "");
  if (!value.trim() || PACKAGE_VERSION.test(value)) return true;
  const before = text.slice(Math.max(0, start - LOOKUP_REACH), start);
  if (TYPE_NAME.test(value) && COMPARISON.test(before)) return true;
  if (LOOKUP_NAME.test(value) && LOOKUP_CALL.test(before)) return true;
  return HEADER_TEMPLATE.test(value.replace(/\$\{[^{}"'`]*\}/gu, "").trim());
}
