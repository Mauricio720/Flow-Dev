import type { Token, Tokens } from "marked";

const FIRST_LIST_NUMBER = 1;
const NESTED_LIST_INDENT = "  ";

type ParseBlocks = (tokens: Token[], top: boolean) => string;

export function renderTextList(token: Tokens.List, parse: ParseBlocks): string {
  const first = Number(token.start || FIRST_LIST_NUMBER);
  const items = token.items.map((item, index) => `${token.ordered ? `${first + index}.` : "•"} ${renderTextItem(item.tokens, parse)}`);
  return `${items.join("\n")}\n`;
}

function renderTextItem(tokens: Token[], parse: ParseBlocks) {
  return tokens.map((block) => renderTextBlock(block, parse)).filter(Boolean).join("\n").trim();
}

function renderTextBlock(block: Token, parse: ParseBlocks) {
  const rendered = parse([block], false).trimEnd();
  return block.type === "list" ? rendered.replace(/^/gm, NESTED_LIST_INDENT) : rendered;
}
