import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { sessionOf } from "@/test/execution";
import { mountStages, qaGet, reviewGet, taskSetGet, withSessions } from "@/test/operatorStages";
import { planItemOf, planOf } from "@/test/plan";
import { openedOf, publicationOf, stageOf, PUBLISH_SESSION_ID } from "@/test/publication";
import { QA_SESSION_ID, qaContentOf, qaCycleOf, qaOf, qaPlanOf } from "@/test/qa";
import { REVIEW_SESSION_ID, cycleOf, reviewOf } from "@/test/review";
import { timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import { reviewDetail } from "@/test/tasks";
import { setOf, taskOf, viewOf } from "@/test/taskSet";
import type { TaskDetail } from "../contract";

const PLAN_ITEM_ID = "00000000-0000-4000-8000-0000000000e1";
const GENERATION_SESSION_ID = "00000000-0000-4000-8000-0000000000e2";
const BAR = { name: "Estado e ações da etapa" };
const bar = () => screen.getByRole("region", BAR);
const barButtons = () => within(bar()).queryAllByRole("button").map((button) => button.textContent);
const openStage = (name: RegExp) => userEvent.click(within(screen.getByRole("tablist", { name: "Etapas do trabalho" })).getByRole("tab", { name }));
const detailWith = (sessions: ReturnType<typeof sessionOf>[]): TaskDetail => withSessions(sessions);
const completedSet = () => viewOf(setOf([taskOf("01", { status: "completed" })]));

beforeEach(() => {
  vi.mocked(trpc.tasks.session.timeline.query).mockResolvedValue(timelineOf());
  taskSetGet.mockResolvedValue(viewOf(null, []));
  reviewGet.mockReset();
  qaGet.mockReset().mockResolvedValue(qaOf(null));
  taskApi.qa.content.query.mockReset().mockResolvedValue(qaContentOf("# Relatório"));
  taskApi.qa.plan.query.mockReset().mockResolvedValue(qaPlanOf());
  taskApi.publication.get.query.mockResolvedValue(stageOf({ available: false, blockReason: "review_not_approved" }));
});

describe("OperatorStages bars for a reader", () => {
  it("V-10a shows the planning phrase in the bar with neither Aprovar planejamento nor Alterar rota", async () => {
    await mountStages(reviewDetail(), false);
    expect(within(bar()).getByText("Revisar a rota e aprovar o planejamento")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Aprovar planejamento" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Alterar rota" })).toBeNull();
  });

  it("V-10b shows the running session of the plan and only Ver terminal in the Tarefas bar", async () => {
    taskSetGet.mockResolvedValue(completedSet());
    const run = { state: "running" as const, reason: null, pausedBy: null, currentItemId: PLAN_ITEM_ID, revision: 2 };
    vi.mocked(trpc.tasks.plan.get.query).mockResolvedValue(planOf([planItemOf(PLAN_ITEM_ID, ["task_01"], { started: true, latestSessionId: PLAN_ITEM_ID })], { run, canEdit: false }));
    const sessions = [sessionOf({ id: PLAN_ITEM_ID, runtime: "flow_dev", purpose: "plan_item", planItemId: PLAN_ITEM_ID }), sessionOf({ id: GENERATION_SESSION_ID, runtime: "flow_dev", purpose: "generate_tasks", status: "ended" })];
    await mountStages(detailWith(sessions), false);
    expect(await within(bar()).findByText("Executando · Sessão 1")).toBeTruthy();
    expect(barButtons()).toHaveLength(1);
    expect(barButtons()[0]).toMatch(/^Ver terminal/);
  });

  it("V-10c shows the review phrase and only Ver terminal, with no Parar revisão", async () => {
    taskSetGet.mockResolvedValue(completedSet());
    reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "reviewing", round: 1 })));
    await mountStages(detailWith([sessionOf({ id: REVIEW_SESSION_ID, runtime: "flow_dev", purpose: "review" })]), false);
    expect(await within(bar()).findByText("Rodada 1 · Revisando com Claude Code · Opus · Máximo")).toBeTruthy();
    expect(barButtons()).toHaveLength(1);
    expect(barButtons()[0]).toMatch(/^Ver terminal/);
    expect(screen.queryByRole("button", { name: "Parar revisão" })).toBeNull();
  });

  it("V-10d shows the QA caveats phrase and only Ver terminal, with no Aceitar ressalvas", async () => {
    taskSetGet.mockResolvedValue(completedSet());
    reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "accepted" })));
    qaGet.mockResolvedValue(qaOf(qaCycleOf({ state: "caveats", round: 1, stepRole: "qa" })));
    await mountStages(detailWith([sessionOf({ id: QA_SESSION_ID, runtime: "flow_dev", purpose: "qa" })]), false);
    expect(await within(bar()).findByText("Aprovado com ressalvas na rodada 1. Aceite as ressalvas ou peça mais uma correção.")).toBeTruthy();
    expect(barButtons()).toHaveLength(1);
    expect(barButtons()[0]).toMatch(/^Ver terminal/);
    expect(screen.queryByRole("button", { name: "Aceitar ressalvas" })).toBeNull();
  });

  it("V-10e shows the phrase and the pull request link of a published work with no Publicar de novo nor Remover worktree", async () => {
    taskApi.publication.get.query.mockResolvedValue(stageOf({ latest: openedOf() }));
    await mountStages(detailWith([]), false);
    await openStage(/^Publicação/);
    expect(within(bar()).getByText("Publicado")).toBeTruthy();
    expect(within(bar()).getByRole("link", { name: "PR #57" })).toBeTruthy();
    expect(barButtons()).toEqual([]);
  });

  it("V-10e shows only Abrir conversa while the publication runs", async () => {
    taskApi.publication.get.query.mockResolvedValue(stageOf({ available: false, blockReason: "publishing", latest: publicationOf() }));
    await mountStages(detailWith([sessionOf({ id: PUBLISH_SESSION_ID, runtime: "flow_dev", purpose: "publish" })]), false);
    await openStage(/^Publicação/);
    expect(within(bar()).getByText("Publicando…")).toBeTruthy();
    expect(barButtons()).toEqual(["Abrir conversa"]);
  });

  it("V-10f tells a reader that the operator is awaited when the session asks for an answer", async () => {
    taskSetGet.mockResolvedValue(completedSet());
    reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "reviewing", round: 1, step: { role: "review", sessionId: REVIEW_SESSION_ID, sessionStatus: "asking", batch: null } })));
    await mountStages(detailWith([sessionOf({ id: REVIEW_SESSION_ID, runtime: "flow_dev", purpose: "review", status: "asking" })]), false);
    expect(await within(bar()).findByText("Rodada 1 · Aguardando a pessoa operadora")).toBeTruthy();
    expect(barButtons()[0]).toMatch(/^Ver terminal/);
  });
});
