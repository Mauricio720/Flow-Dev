export const EXECUTION_REVIEW_FENCE = "flow-dev-revisao-da-execucao";
export const EXECUTION_REVIEW_FILE = "revisao.md";
export type RefusalReason = "block_format" | "path_outside" | "missing_file" | "repeated_version" | "unreadable_verdict";
export type ExecutionReviewBlock = { valid: true; path: string } | { valid: false };
export type ParsedExecutionReviewText = { text: string; block: ExecutionReviewBlock | null };

const FENCE_PATTERN = /```flow-dev-revisao-da-execucao[ \t]*\r?\n[\s\S]*?```/g;
const BODY_PATTERN = /^arquivo: (\S+)$/;
const REPORT_PATH_PATTERN = /^docs\/specs\/[a-z0-9-]{1,60}\/revisao\.md$/;

function removeBlocks(text: string, blocks: RegExpExecArray[]): string {
  let result = text;
  for (const block of [...blocks].reverse()) result = result.slice(0, block.index) + result.slice(block.index + block[0].length);
  return result.trim().replace(/\n{2,}/g, "\n\n");
}

function parseBody(block: string): ExecutionReviewBlock {
  const body = block.slice(block.indexOf("\n") + 1, -3).replace(/\r/g, "").trim();
  const path = BODY_PATTERN.exec(body)?.[1];
  return path ? { valid: true, path } : { valid: false };
}

export function parseExecutionReviewBlock(text: string): ParsedExecutionReviewText {
  const blocks = [...text.matchAll(FENCE_PATTERN)];
  if (blocks.length === 0) return { text, block: null };
  const cleaned = removeBlocks(text, blocks);
  const [onlyBlock] = blocks;
  if (blocks.length !== 1 || !onlyBlock) return { text: cleaned, block: { valid: false } };
  return { text: cleaned, block: parseBody(onlyBlock[0]) };
}

export function reportPathFor(criteriaPath: string): string {
  return `${criteriaPath.slice(0, criteriaPath.lastIndexOf("/"))}/${EXECUTION_REVIEW_FILE}`;
}

export function validateReportPath(path: string, criteriaPath: string): RefusalReason | null {
  if (!REPORT_PATH_PATTERN.test(path)) return "path_outside";
  return path === reportPathFor(criteriaPath) ? null : "path_outside";
}
