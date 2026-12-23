import { mkdir, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { MAX_DOCUMENT_PAGES } from "../../application/agents/agentDocuments";
import type { AgentImage } from "../../application/agents/agentImages";
import { AgentRunError } from "../../application/agents/localAgentRunner";
import { runPoppler } from "../documents/popplerCommand";

const RENDER_COMMAND = "pdftoppm";
const RENDER_DPI = "110";
const RENDER_TIMEOUT_MS = 60_000;
const PAGE_PREFIX = "page";
const PAGE_EXTENSION = ".jpg";

async function renderPages(directory: string, document: AgentImage, signal: AbortSignal) {
  const source = join(directory, "source.pdf");
  await mkdir(directory, { recursive: true });
  await writeFile(source, document.content);
  const args = ["-jpeg", "-r", RENDER_DPI, "-l", String(MAX_DOCUMENT_PAGES), source, join(directory, PAGE_PREFIX)];
  await runPoppler(RENDER_COMMAND, args, { timeoutMs: RENDER_TIMEOUT_MS, signal }).catch(() => { throw new AgentRunError(signal.aborted ? "cancelled" : "provider_failed"); });
  const files = (await readdir(directory)).filter((file) => file.endsWith(PAGE_EXTENSION)).sort();
  return files.map((file) => join(directory, file));
}

export async function writeCodexDocumentPages(directory: string, documents: AgentImage[], signal: AbortSignal) {
  const rendered: string[][] = [];
  for (const [index, document] of documents.entries()) rendered.push(await renderPages(join(directory, "documents", String(index + 1)), document, signal));
  return rendered;
}

export function documentPageNotes(imageCount: number, rendered: string[][]) {
  let position = imageCount;
  return rendered.map((pages, index) => {
    const first = position + 1;
    position += pages.length;
    return `document ${index + 1} pages, in order: attached images ${first} to ${position}`;
  });
}
