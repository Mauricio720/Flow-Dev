import type { ManualTestPrepare } from "../../database/dao/manualTestGuideDao";

const BLOCK_PATTERN = /```flow-dev-teste-manual[ \t]*\r?\n([\s\S]*?)```/g;
const MAX_PREPARE_STEPS = 10;
const MAX_PREPARE_STEP_LENGTH = 300;
const ALLOWED_PREPARE_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function parseManualTestPrepareBlock(markdown: string): ManualTestPrepare | null {
  const blocks = [...markdown.matchAll(BLOCK_PATTERN)];
  if (blocks.length !== 1) return null;
  const body = blocks[0]?.[1];
  if (body === undefined) return null;
  return parsePrepareLines(body);
}

function parsePrepareLines(body: string): ManualTestPrepare | null {
  let url: string | null = null;
  let sawUrl = false;
  const steps: string[] = [];
  for (const rawLine of body.replace(/\r/g, "").split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith("url:")) {
      if (sawUrl) return null;
      sawUrl = true;
      url = parseLocalUrl(line.slice(4).trim());
      if (url === null) return null;
      continue;
    }
    const step = line.match(/^- (.+)$/)?.[1];
    if (!step || step.length > MAX_PREPARE_STEP_LENGTH) return null;
    steps.push(step);
    if (steps.length > MAX_PREPARE_STEPS) return null;
  }
  return { url, steps };
}

function parseLocalUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (!isHttpUrl(url.protocol) || !ALLOWED_PREPARE_HOSTS.has(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function isHttpUrl(protocol: string) {
  return protocol === "http:" || protocol === "https:";
}
