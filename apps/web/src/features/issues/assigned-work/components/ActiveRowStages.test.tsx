import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { P } from "@/test/tasks";
import { activeItemOf, progressOf, reviewProgressOf } from "@/test/work";
import type { ActiveItem, ActiveProgress } from "../contract";
import { ActiveRow } from "./ActiveRow";

function rowText(progress: Partial<ActiveProgress>, operator = true, patch: Partial<ActiveItem> = {}) {
  render(<ul aria-label="Linhas"><ActiveRow projectId={P} item={activeItemOf({ stage: "approved", ...patch, progress: progressOf(progress) })} operator={operator} /></ul>);
  return within(screen.getByRole("list", { name: "Linhas" })).getAllByRole("listitem")[0]!.textContent;
}

describe("ActiveRow stage badge and headline", () => {
  it("V-05a shows the running session of the execution stage", () => {
    const text = rowText({ stage: "execution", stageState: "current", session: { agent: "claude", status: "running" } });
    expect(text).toContain("Execução · Em andamento");
    expect(text).toContain("Sessão do Claude Code: Em andamento");
  });

  it("V-05a shows a session that failed to open as a failed execution", () => {
    const text = rowText({ stage: "execution", stageState: "failed", session: { agent: "codex", status: "launch_failed" } });
    expect(text).toContain("Execução · Falhou");
    expect(text).toContain("Sessão do Codex: Falhou ao abrir");
  });

  it("V-05b counts the completed tasks", () => {
    const text = rowText({ stage: "tasks", stageState: "current", tasks: { completed: 3, total: 7 } });
    expect(text).toContain("Tarefas · Em andamento");
    expect(text).toContain("3 de 7 tarefas concluídas");
  });

  it("V-05b explains an unreadable task set", () => {
    expect(rowText({ stage: "tasks", stageState: "current", tasks: null })).toContain("Não foi possível ler as tarefas");
  });

  it("V-05c asks the operator to settle the caveats", () => {
    const text = rowText({ stage: "review", stageState: "yours", review: reviewProgressOf({ state: "caveats" }) });
    expect(text).toContain("Revisão · Aguardando você");
    expect(text).toContain("Aprovada com ressalvas na rodada 2. Aceite as ressalvas ou peça mais uma correção.");
  });

  it("V-05c tells a reader that the operator must continue", () => {
    const text = rowText({ stage: "review", stageState: "yours", review: reviewProgressOf({ state: "caveats" }) }, false);
    expect(text).toContain("Revisão · Aguardando a pessoa operadora");
    expect(text).toContain("Aguardando a pessoa operadora continuar o fluxo.");
    expect(text).not.toContain("Aprovada com ressalvas");
  });

  it.each([
    [reviewProgressOf({ state: "reviewing", reviewer: "codex" }), "current", "Rodada 2 · Revisando com Codex"],
    [reviewProgressOf({ state: "executing", executor: "claude" }), "current", "Rodada 2 · Executando com Claude Code"],
    [reviewProgressOf({ state: "reviewing", needsAnswer: true }), "yours", "Rodada 2 · Aguardando sua resposta na conversa"],
    [reviewProgressOf({ state: "failed" }), "failed", "Parada por falha na rodada 2"],
  ] as const)("V-05d names the review round with only the agent", (review, stageState, headline) => {
    const text = rowText({ stage: "review", stageState, review });
    expect(text).toContain(headline);
    expect(text).not.toContain("Opus");
  });

  it("V-05e invites to generate the tasks after the spec", () => {
    const text = rowText({ stage: "spec", stageState: "done" });
    expect(text).toContain("Spec · Concluída");
    expect(text).toContain("Spec pronta. Gere as tarefas.");
  });

  it("V-05f keeps the planning headline while the route is in review", () => {
    const text = rowText({ stage: "planning", stageState: "yours" }, true, { stage: "review" });
    expect(text).toContain("Planejamento · Aguardando você");
    expect(text).toContain("Revise e aprove a rota do planejamento");
  });

  it("V-05f reports never planned work as pending", () => {
    const text = rowText({ stage: "planning", stageState: "pending" }, true, { stage: null });
    expect(text).toContain("Planejamento · Pendente");
    expect(text).toContain("O planejamento ainda não começou.");
  });

  it("V-05g never addresses a reader as the one who acts", () => {
    const text = rowText({ stage: "execution", stageState: "yours", session: { agent: "claude", status: "waiting" } }, false);
    expect(text).toContain("Execução · Aguardando a pessoa operadora");
    expect(text).toContain("Aguardando a pessoa operadora continuar o fluxo.");
    expect(text).not.toContain("Aguardando você");
  });
});
