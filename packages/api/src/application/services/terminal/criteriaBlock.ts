export const CRITERIA_FENCE = "flow-dev-criterios";
export type CriteriaBlock = { valid: true; path: string } | { valid: false };
export type ParsedCriteriaText = { text: string; block: CriteriaBlock | null };

const FENCE_PATTERN = /```flow-dev-criterios[ \t]*\r?\n[\s\S]*?```/g;
const BODY_PATTERN = /^arquivo: (\S+)$/;
// One lowercase folder segment under docs/specs; this also rules out absolute paths, ".." and nested folders.
const CRITERIA_PATH_PATTERN = /^docs\/specs\/[a-z0-9-]{1,60}\/criterios\.md$/;

export function isCriteriaPath(path: string): boolean {
  return CRITERIA_PATH_PATTERN.test(path);
}

function removeBlocks(text: string, blocks: RegExpExecArray[]): string {
  let result = text;
  for (const block of [...blocks].reverse()) result = result.slice(0, block.index) + result.slice(block.index + block[0].length);
  return result.replace(/\s+$/, "").replace(/^\s+/, "").replace(/\n{2,}/g, "\n\n");
}

function parseBlock(block: string): CriteriaBlock {
  const body = block.slice(block.indexOf("\n") + 1, -3).replace(/\r/g, "").trim();
  const path = BODY_PATTERN.exec(body)?.[1];
  return path && isCriteriaPath(path) ? { valid: true, path } : { valid: false };
}

export function parseCriteriaBlock(text: string): ParsedCriteriaText {
  const blocks = [...text.matchAll(FENCE_PATTERN)];
  if (blocks.length === 0) return { text, block: null };
  const cleaned = removeBlocks(text, blocks);
  const [onlyBlock] = blocks;
  if (blocks.length !== 1 || !onlyBlock) return { text: cleaned, block: { valid: false } };
  return { text: cleaned, block: parseBlock(onlyBlock[0]) };
}
