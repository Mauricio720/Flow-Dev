import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { sessionOf } from "@/test/execution";
import { stageOf } from "@/test/publication";
import { cycleOf, reviewOf } from "@/test/review";
import { routeSwitchOf, timelineOf } from "@/test/session";
import { approvedDetail, decisionOf } from "@/test/tasks";
import { taskApi } from "@/test/taskApi";
import type { TaskDetail } from "../contract";
import { mountStages, reviewGet, running, selectedTab, tabNames, taskSetGet, withSessions } from "@/test/operatorStages";
import { setOf, taskOf, viewOf } from "@/test/taskSet";

const APPROVED = { status: "approved", approvedByUserId: "00000000-0000-4000-8000-0000000000a1", approvedAt: "2026-10-05T12:00:00.000Z" } as const;
const publicationGet = taskApi.publication.get.query;
const ENDED_PRD_SWITCHED = sessionOf({ status: "ended", runtime: "flow_dev", route: "prd", switchedTo: "direct_execution" });
const SWITCHED_PLANNING = { decision: decisionOf({ ...APPROVED, selectedRoute: "prd" }), routeSwitch: routeSwitchOf({ state: "confirmed", decidedBy: "Ana", decidedAt: "2026-11-25T13:06:00.000Z" }).proposal };

function routedDetail(planning: Partial<TaskDetail["planning"]>, sessions: ReturnType<typeof sessionOf>[]): TaskDetail {
  return { ...approvedDetail(planning), execution: { sessions, artifacts: [] } };
}

describe("OperatorStages direct review tab", () => {
  beforeEach(() => vi.mocked(trpc.tasks.session.timeline.query).mockResolvedValue(timelineOf()));

  it.each([
    ["planned as direct execution", routedDetail({}, [sessionOf({ status: "ended", runtime: "flow_dev", route: "direct_execution" })])],
    ["switched to direct execution", routedDetail(SWITCHED_PLANNING, [ENDED_PRD_SWITCHED])],
  ])("V-12h shows Revisão on a work %s that has a route session and no task set", async (_, detail) => {
    taskSetGet.mockResolvedValue(viewOf(null, []));
    reviewGet.mockResolvedValue(reviewOf(null, { basis: null, tasks: { total: 0, completed: 0 } }));
    publicationGet.mockResolvedValue(stageOf());
    await mountStages(detail);
    expect(tabNames()).toEqual(["PlanejamentoConcluída", "RevisãoPendente", "PublicaçãoAguardando você"]);
  });

  it.each([
    ["a direct work without any session", routedDetail({}, [])],
    ["a Tech Spec work without a task set", routedDetail({ decision: decisionOf({ ...APPROVED, selectedRoute: "tech_spec" }) }, [sessionOf({ status: "ended", runtime: "flow_dev" })])],
  ])("V-12h has no Revisão tab and reads no review on %s", async (_, detail) => {
    taskSetGet.mockResolvedValue(viewOf(null, []));
    await mountStages(detail);
    expect(screen.queryAllByRole("tab").some((tab) => tab.textContent?.startsWith("Revisão"))).toBe(false);
    expect(screen.queryByRole("region", { name: "Revisão da feature" })).toBeNull();
  });
});

describe("OperatorStages review tab", () => {
  it("V-12a puts Revisão after Tarefas, also for a member", async () => {
    reviewGet.mockResolvedValue(reviewOf(null));
    taskSetGet.mockResolvedValue(viewOf(setOf([taskOf("01")])));
    await mountStages(withSessions([sessionOf({ status: "ended", runtime: "terminal" })]), false);
    expect(tabNames()).toEqual(["PlanejamentoConcluída", "SpecConcluída", "TarefasEm andamento", "RevisãoPendente"]);
  });

  it("V-12a has no Revisão tab when there is no task set", async () => {
    taskSetGet.mockResolvedValue(viewOf(null));
    await mountStages(withSessions([]));
    expect(tabNames().some((name) => name?.startsWith("Revisão"))).toBe(false);
  });

  it("V-12c opens on Revisão while a cycle is not final, even with an active session", async () => {
    taskSetGet.mockResolvedValue(viewOf(setOf([taskOf("01", { status: "completed" })])));
    reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "executing" })));
    vi.mocked(trpc.tasks.session.timeline.query).mockResolvedValue(timelineOf());
    await mountStages(withSessions([running()]));
    expect(selectedTab()).toBe("RevisãoEm andamento");
  });

  it("V-12c opens on the stage of the active session when there is no cycle", async () => {
    taskSetGet.mockResolvedValue(viewOf(setOf([taskOf("01", { status: "completed" })])));
    reviewGet.mockResolvedValue(reviewOf(null));
    await mountStages(withSessions([sessionOf({ status: "running", purpose: "generate_tasks" })]));
    expect(selectedTab()).toBe("TarefasConcluída");
  });
});
