import type { ProjectTree } from "../github/projectTreeReader";

const MAX_LIST_BYTES = 100 * 1024;
const NOISE = /(?:\.(?:png|jpe?g|gif|webp|avif|ico|svg|woff2?|ttf|otf|eot|mp[34]|webm|pdf|zip|gz|map|snap|lock)|(?:^|\/)(?:package-lock\.json|pnpm-lock\.yaml|node_modules\/.*|vendor\/.*|dist\/.*|build\/.*)|\.(?:test|spec|stories)\.[cm]?[jt]sx?)$/iu;

function depth(path: string) {
  return path.split("/").length;
}

function listedPaths(paths: string[]) {
  const candidates = paths.filter((path) => !NOISE.test(path)).sort((left, right) => depth(left) - depth(right) || left.localeCompare(right));
  const listed: string[] = [];
  let size = 0;
  for (const path of candidates) {
    size += Buffer.byteLength(path, "utf8") + 1;
    if (size > MAX_LIST_BYTES) break;
    listed.push(path);
  }
  return { listed, omitted: candidates.length - listed.length };
}

export function buildProjectReadingPrompt(input: { repository: string; tree: ProjectTree }) {
  const { listed, omitted } = listedPaths(input.tree.paths);
  const data = { repository: input.repository, commitSha: input.tree.commitSha, files: listed, omittedFiles: omitted, incompleteList: input.tree.truncated };
  return `Solicitação da pessoa: monte o mapa inicial deste projeto e responda com o contrato de saída.\n\n<DADOS_DO_PROJETO>\n${JSON.stringify(data)}\n</DADOS_DO_PROJETO>`;
}
