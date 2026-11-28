import type { SessionScriptStep } from "./sessionScript";

export const PUBLICATION_SESSION_TEXT = "Publicando o trabalho da Issue.";
export const PUBLISHED_PULL_NUMBER = 57;
export const PUBLISHED_COMMIT = "feat(web): troca Entar por Entrar";
const REPORT_PROMPT_PREFIX = "Relatório: ";

export function publicationScript(repository: string): SessionScriptStep[] {
  const report = ["status: OPENED", `url: https://github.com/${repository}/pull/${PUBLISHED_PULL_NUMBER}`, "", "## Commits", `- ${PUBLISHED_COMMIT}`, ""].join("\n");
  return [
    { kind: "text", text: PUBLICATION_SESSION_TEXT },
    { kind: "write_file", path: ".flow-spec/publicacao/relatorio.md", pathFromPrompt: REPORT_PROMPT_PREFIX, content: report, shell: true },
    { kind: "end_turn" },
  ];
}
