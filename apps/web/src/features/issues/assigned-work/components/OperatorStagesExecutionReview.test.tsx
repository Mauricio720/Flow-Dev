import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { sessionOf } from "@/test/execution";
import { blockedReview, executionReviewOf, roundOf } from "@/test/executionReview";
import { qaOf } from "@/test/qa";
import { stageOf } from "@/test/publication";
import { reviewOf } from "@/test/review";
import { AGENTS } from "@/test/terminal";
import { timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import { mountStages, qaGet, reviewGet, selectedTab, tabNames, taskSetGet, withSessions } from "@/test/operatorStages";
import { viewOf } from "@/test/taskSet";
import type { ExecutionReviewData } from "../executionReviewContract";

const executionReviewGet = vi.mocked(trpc.tasks.executionReview.get.query);
const publicationGet = taskApi.publication.get.query;
const PENDING_TEXT = "Publique depois da revisão da execução aprovada ou das pendências aceitas.";
const FIXING = executionReviewOf({ state: "fixing", rounds: [roundOf(1, { verdict: "pending", fulfilled: 3, pending: 1 })] });
const detail = () => withSessions([sessionOf({ status: "ended", runtime: "flow_dev", route: "direct_execution" })]);

function serve(view: ExecutionReviewData | null, publication = stageOf({ available: false, blockReason: "execution_review_pending" })) {
  executionReviewGet.mockResolvedValue(view);
  publicationGet.mockResolvedValue(publication);
  qaGet.mockResolvedValue(qaOf(null, { gate: { open: view?.state === "approved", reason: null } }));
}

beforeEach(() => {
  taskSetGet.mockResolvedValue(viewOf(null, []));
  vi.mocked(trpc.tasks.session.timeline.query).mockResolvedValue(timelineOf());
});

describe("OperatorStages in the new execution review flow", () => {
  it("V-13e hides the Revisão tab", async () => {
    serve(FIXING);
    await mountStages(detail());
    expect(tabNames().some((name) => name?.startsWith("Revisão"))).toBe(false);
  });

  it("V-13e keeps the Revisão tab for the old flow when the work has no execution review", async () => {
    reviewGet.mockResolvedValue(reviewOf(null, { basis: null, tasks: { total: 0, completed: 0 } }));
    serve(null, stageOf());
    await mountStages(detail());
    expect(tabNames()).toContain("RevisãoPendente");
  });

  it("V-13e explains on the Publicação tab that the execution review must finish first", async () => {
    serve(FIXING);
    await mountStages(detail());
    expect(tabNames()).toContain("PublicaçãoPendente");
    await userEvent.click(screen.getByRole("tab", { name: /^Publicação/ }));
    expect(await screen.findByText(PENDING_TEXT)).toBeTruthy();
  });

  it.each(["implementing", "reviewing", "fixing"] as const)("V-13f has no QA tab while the execution review is %s", async (state) => {
    serve(executionReviewOf({ state, rounds: [] }));
    await mountStages(detail());
    expect(tabNames().some((name) => name?.startsWith("QA"))).toBe(false);
  });

  it.each(["approved", "accepted"] as const)("V-13f shows QA as pending, never waiting for you, once the execution review is %s", async (state) => {
    serve(executionReviewOf({ state, decision: state === "accepted" ? { kind: "accepted", by: "Ana", at: "2026-12-16T17:05:00.000Z" } : null }), stageOf());
    await mountStages(detail());
    expect(tabNames()).toContain("QAPendente");
    expect(tabNames().some((name) => name?.startsWith("QA") && name.includes("Aguardando você"))).toBe(false);
  });

  it("V-13f marks the execution tab as waiting for you when the review is blocked", async () => {
    serve(blockedReview());
    await mountStages(detail());
    expect(tabNames()[0]).toBe("PlanejamentoAguardando você");
    expect(selectedTab()).toContain("Planejamento");
  });

  it("I-1 lists the agent catalog in Iniciar QA without showing the Revisão tab", async () => {
    reviewGet.mockResolvedValue(reviewOf(null, { agents: AGENTS }));
    serve(executionReviewOf({ state: "approved" }), stageOf());
    await mountStages(detail());
    await userEvent.click(screen.getByRole("tab", { name: /^QA/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Iniciar QA" }));
    const dialog = await screen.findByRole("dialog");
    const [qaAgent] = await within(dialog).findAllByRole("combobox", { name: "Agente" });
    expect(within(qaAgent).getByRole("option", { name: "Claude Code" })).toBeTruthy();
    expect(within(qaAgent).getByRole("option", { name: /^Codex/ })).toBeTruthy();
    expect(tabNames().some((name) => name?.startsWith("Revisão"))).toBe(false);
  });
});
