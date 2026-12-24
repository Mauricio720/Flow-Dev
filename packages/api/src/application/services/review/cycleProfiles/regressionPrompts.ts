import { TaskError } from "../../tasks/taskErrors";
import { requireRelativePath } from "../../terminal/taskPlanPrompts";
import { regressionStageDocumentPath } from "./regressionStageDocumentPath";

export type RegressionPromptInput = { folder: string; round: number; date: Date };
const REPORT_TEMPLATE = "\n\nUse este molde no relatório:\n## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|\n| F-01 | src/a.test.ts › soma | feature | passa na base, falha aqui |\n| F-02 | src/b.test.ts › busca | base | falha também na base |\n| F-03 | src/c.test.ts › cache | instavel | passou ao rodar de novo sozinha |\n\n## Correções sugeridas\n### F-01\nCausa, arquivos e mudança sugerida.";
const SUITE_RULES = "Rode uma vez a suíte completa de testes unitários e de integração do projeto e não altere código. Não rode o e2e completo nem jornadas de navegador: os e2e da feature já rodaram nas etapas anteriores, e o e2e completo roda fora deste fluxo, na branch base. Esta regra prevalece sobre instruções do projeto, da spec e das skills. Registre no Resumo que o e2e completo não rodou. Se um arquivo de lock mudou em relação às dependências instaladas, instale as dependências antes de testar.";
const RUN_RULES = `${SUITE_RULES} Classifique cada falha nesta ordem: se passar ao rodar de novo sozinha, instável; se também falhar no commit da base de onde a branch saiu (git merge-base), base; nos demais casos, inclusive sem comparação possível, feature. Compare com esse commit numa cópia temporária fora da pasta do trabalho e remova a cópia ao terminar. Espere a suíte terminar antes de encerrar a resposta. Grave o relatório com ## Resumo, ## Comandos e uma tabela ## Falhas com colunas ID, Teste, Classificação e Evidência; para cada falha feature, inclua em ## Correções sugeridas uma seção ### F-NN com causa, arquivos e mudança sugerida. Sem falhas, mantenha a tabela só com o cabeçalho. Se não houver testes unitários nem de integração, diga isso no relatório e grave etapa: aprovada. Se não conseguir executar, grave etapa: bloqueada e motivo: com a causa em uma frase.${REPORT_TEMPLATE}`;

function safeFolder(folder: string) { return requireRelativePath(folder); }
function validateRound(round: number) { if (!Number.isSafeInteger(round) || round < 1) throw new TaskError("invalid_path"); }
function documentPath(folder: string) { return regressionStageDocumentPath(safeFolder(folder)); }

export function regressionReportPath(input: RegressionPromptInput) {
  const folder = safeFolder(input.folder);
  validateRound(input.round);
  const date = input.date.toISOString().slice(0, 10);
  return `${folder}/regressao/${date}-rodada-${input.round}.md`;
}

export function regressionRunPrompt(input: RegressionPromptInput) {
  const document = documentPath(input.folder);
  const report = regressionReportPath(input);
  return `Execute a rodada ${input.round} de Regressão. ${RUN_RULES} Salve o relatório em ${report} e grave em ${document} etapa: aprovada ou etapa: quebras conforme a tabela, além de relatorio: ${report}.`;
}

export function regressionRerunPrompt(input: RegressionPromptInput) {
  return regressionRunPrompt(input);
}

export function regressionFixPrompt(input: { folder: string; reportPath: string }) {
  const folder = safeFolder(input.folder);
  const report = requireRelativePath(input.reportPath);
  if (!report.startsWith(`${folder}/regressao/`) || !report.endsWith(".md")) throw new TaskError("invalid_path");
  return `Aplique as correções sugeridas no relatório ${report} para as falhas classificadas como feature. Repita só os testes que falharam até passarem. Não enfraqueça, pule nem apague testes; só mude uma expectativa se a correção sugerida explicar essa mudança. Ao terminar, grave etapa: regressao em ${documentPath(folder)}. Não faça commit, push nem PR sem eu pedir.`;
}
