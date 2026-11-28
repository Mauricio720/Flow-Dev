import type { IssueReference } from "../../database/dao/publicationDao";
import { MAX_PROMPT_LENGTH, fitPromptBody } from "../terminal/terminalPromptBuilder";

const COMMAND_PREFIX = "/flow-dev:flow-pull-request";
const SECTION_SEPARATOR = "\n\n";

export function publicationReportPath(publicationId: string): string {
  return `.flow-spec/publicacao/${publicationId}.md`;
}

export function publicationPrompt(input: { issue: { number: number; title: string; body: string }; folder: string; branch: string; baseBranch: string; reference: IssueReference; reportPath: string }): string {
  const lines = [
    `${COMMAND_PREFIX} Publique o trabalho da Issue #${input.issue.number}.`,
    `Issue #${input.issue.number} — ${input.issue.title}`,
    `Pasta: ${input.folder}`,
    `Branch: ${input.branch}`,
    `Base do PR: ${input.baseBranch}`,
    `Referência: ${input.reference === "closes" ? "Closes" : "Refs"} #${input.issue.number}`,
    ...(input.reference === "refs" ? ["A revisão foi parcial"] : []),
    `Relatório: ${input.reportPath}`,
  ];
  const head = lines.join(SECTION_SEPARATOR);
  const room = MAX_PROMPT_LENGTH - head.length - SECTION_SEPARATOR.length;
  return `${head}${SECTION_SEPARATOR}${fitPromptBody(input.issue.body, room)}`;
}
