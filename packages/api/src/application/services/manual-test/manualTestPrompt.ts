const SKILL_COMMAND = "/flow-dev:manual-test-guide";
const SECTION_SEPARATOR = "\n\n";

export type ManualTestPromptInput = {
  guideId: string;
  issue: { number: number; title: string; body: string };
  folder: string;
  route: string;
  baseBranch: string;
  specPath?: string | null;
  criteriaPath?: string | null;
  tasksFolder?: string | null;
};

export function manualTestReportPath(guideId: string) {
  return `.flow-spec/teste-manual/${guideId}.md`;
}

export function manualTestPrompt(input: ManualTestPromptInput) {
  const lines = [
    `${SKILL_COMMAND} Escreva as instruções de teste manual para a Issue #${input.issue.number}.`,
    `Issue #${input.issue.number} — ${input.issue.title}`,
    `Pasta do trabalho: ${input.folder}`,
    `Rota aprovada: ${input.route}`,
    `Branch base: ${input.baseBranch}`,
    ...(input.specPath ? [`Spec aprovada: ${input.specPath}`] : []),
    ...(input.criteriaPath ? [`Critérios aprovados: ${input.criteriaPath}`] : []),
    ...(input.tasksFolder ? [`Pasta das tarefas: ${input.tasksFolder}`] : []),
    `Grave o relatório em: ${manualTestReportPath(input.guideId)}`,
  ];
  return `${lines.join(SECTION_SEPARATOR)}${SECTION_SEPARATOR}Contexto da Issue:\n${input.issue.body}`;
}
