import type { ScriptContext, ScriptSource, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

export const FOLDER = "docs/specs/login";
export const STAGE_PATH = `${FOLDER}/regressao/etapa.md`;
export const runReport = (round: number) => `${FOLDER}/regressao/2026-12-29-rodada-${round}.md`;
export const integrationStage = (reportPath: string) => `etapa: integrada\nrelatorio: ${reportPath}\n`;

export const write = (path: string, content: string): ScriptStep => ({ kind: "write_file", path, content });
export const END: ScriptStep[] = [{ kind: "end_turn" }, { kind: "wait_message" }];
export const HELD: ScriptStep[] = [{ kind: "wait_message" }];

export function decisionTable(rows: [path: string, decision: string, reason: string][]) {
  return `## Conflitos\n\n| Arquivo | Decisão | Motivo |\n| --- | --- | --- |\n${rows.map((row) => `| ${row.join(" | ")} |`).join("\n")}\n`;
}

export function integrationTurn(files: Record<string, string>, table: string): ScriptStep[] {
  return [
    ...Object.entries(files).map(([path, content]) => write(path, content)),
    { kind: "write_file", path: "relatorio-sem-caminho.md", pathFromPrompt: "relatorio: ", content: table },
    { kind: "write_file", path: STAGE_PATH, valueFromPrompt: "relatorio: ", content: integrationStage("{{value}}") },
    ...END,
  ];
}

export const blockedTurn = (reason: string): ScriptStep[] => [write(STAGE_PATH, `etapa: bloqueada\nmotivo: ${reason}\n`), ...END];

const HEADER = "## Resumo\n## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|";

export function approvedTurn(round: number): ScriptStep[] {
  return [write(runReport(round), HEADER), write(STAGE_PATH, `etapa: aprovada\nrelatorio: ${runReport(round)}\n`), ...END];
}

export function brokenTurn(round: number): ScriptStep[] {
  const report = `${HEADER}\n| F-01 | login | feature | falha |\n## Correções sugeridas\n### F-01\nAjustar o login.`;
  return [write(runReport(round), report), write(STAGE_PATH, `etapa: quebras\nrelatorio: ${runReport(round)}\n`), ...END];
}

export const FIX_TURN: ScriptStep[] = [write("src/login.ts", "export const login = 'Entrar';\n"), write(STAGE_PATH, "etapa: regressao\n"), ...END];

export type AgentScripts = { run?: (index: number) => ScriptStep[]; execute?: (index: number) => ScriptStep[] };

export function agentScript({ run = () => approvedTurn(1), execute = () => HELD }: AgentScripts): ScriptSource {
  const opened = new Map<string, string[]>();
  return ({ sessionId, purpose }: ScriptContext) => {
    const sessions = opened.get(purpose) ?? [];
    if (!sessions.includes(sessionId)) opened.set(purpose, [...sessions, sessionId]);
    const index = opened.get(purpose)!.indexOf(sessionId);
    return purpose === "regression_execute" ? execute(index) : run(index);
  };
}
