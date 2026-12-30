import { integrationReportPath } from "./integrationReportPath";
import { regressionStageDocumentPath } from "./regressionStageDocumentPath";

const FENCE = "```";

function block(lines: string[]) {
  return [FENCE, ...lines, FENCE].join("\n");
}

function reportInstructions(reportPath: string) {
  const table = block(["## Conflitos", "", "| Arquivo | Decisão | Motivo |", "| --- | --- | --- |", "| caminho exato | trabalho, base ou combinado | motivo da decisão |"]);
  return `Depois de resolver, escreva o relatório em \`${reportPath}\` com este título e esta tabela:

${table}

Inclua exatamente cada caminho listado acima e não inclua outros. Regere arquivos gerados e de lock usando os comandos do projeto; não os junte manualmente. Se houver migrations nas duas partes, mantenha a ordem e a numeração válidas. Não crie commits nem troque de branch.`;
}

function stageInstructions(folder: string, reportPath: string) {
  return `Ao terminar, grave em \`${regressionStageDocumentPath(folder)}\` exatamente estas linhas:

${block(["etapa: integrada", `relatorio: ${reportPath}`])}

Somente se um impedimento técnico não deixar resolver, grave estas linhas no lugar, com o impedimento no motivo:

${block(["etapa: bloqueada", "motivo: <impedimento técnico>"])}

Dúvida sobre qual lado manter não é impedimento técnico: pergunte na sessão.`;
}

export function regressionIntegrationPrompt(input: { folder: string; integrationId: string; baseBranch: string; files: string[]; issueNumber: number }): string {
  const reportPath = integrationReportPath(input.folder, input.integrationId);
  const files = input.files.map((path) => `- ${path}`).join("\n");
  return `Resolva os conflitos da integração com a base \`${input.baseBranch}\` na Issue #${input.issueNumber}.

Preserve a intenção dos dois lados em cada arquivo. Se uma escolha mudar uma regra de negócio ou descartar comportamento, pergunte na sessão antes de decidir.

Arquivos em conflito:
${files}

${reportInstructions(reportPath)}

${stageInstructions(input.folder, reportPath)}`;
}
