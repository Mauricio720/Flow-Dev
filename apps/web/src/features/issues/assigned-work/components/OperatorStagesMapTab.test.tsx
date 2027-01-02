import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { sessionOf } from "@/test/execution";
import { givenMap, mapApi, mapViewOf, proposalOf, reconciliationOf, targetOf } from "@/test/mapReconciliation";
import { qaGet, regressionGet, reviewGet, selectedTab, taskSetGet, withSessions } from "@/test/operatorStages";
import { stageOf } from "@/test/publication";
import { qaOf } from "@/test/qa";
import { regressionOf } from "@/test/regression";
import { cycleOf, reviewOf } from "@/test/review";
import { taskApi } from "@/test/taskApi";
import { setOf, taskOf, viewOf } from "@/test/taskSet";
import { CART_PROJECT } from "@/test/tasks";
import { snapshotOf } from "@/test/work";
import { OperatorStages } from "./OperatorStages";

const publicationGet = taskApi.publication.get.query;
const proposing = (status: "waiting" | "ended") => sessionOf({ status, purpose: "map_reconciliation", runtime: "terminal" });
const mapBlocked = (blockReason: "map_preparing" | "map_pending" | "map_failed") => stageOf({ available: false, blockReason, mapPendingTargets: 1 });
const stages = (sessions: ReturnType<typeof sessionOf>[]) => <OperatorStages project={CART_PROJECT} snapshot={snapshotOf({ viewerCanOperate: true }, withSessions(sessions))} refresh={async () => undefined} onFailure={() => undefined} />;
const pick = (name: RegExp) => userEvent.click(screen.getByRole("tab", { name }));

async function mount(sessions: ReturnType<typeof sessionOf>[] = []) {
  const view = render(stages(sessions));
  await act(async () => undefined);
  return async (next: ReturnType<typeof sessionOf>[]) => {
    view.rerender(stages(next));
    await act(async () => undefined);
  };
}

describe("OperatorStages tab while the map waits for a decision", () => {
  beforeEach(() => {
    taskSetGet.mockResolvedValue(viewOf(setOf([taskOf("01", { status: "completed" })])));
    reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "accepted" })));
    qaGet.mockResolvedValue(qaOf(null));
    regressionGet.mockResolvedValue(regressionOf(null));
    givenMap();
  });

  it.each(["map_preparing", "map_pending", "map_failed"] as const)("opens on Publicação with %s and no active session", async (reason) => {
    publicationGet.mockResolvedValue(mapBlocked(reason));
    await mount();
    expect(selectedTab()).toMatch(/^Publicação/);
  });

  it("keeps opening on Tarefas when the map is not waiting for anyone", async () => {
    publicationGet.mockResolvedValue(stageOf());
    await mount();
    expect(selectedTab()).toMatch(/^Tarefas/);
  });

  it("keeps the picked tab when the proposal session ends right after the click", async () => {
    publicationGet.mockResolvedValue(mapBlocked("map_pending"));
    const update = await mount([proposing("waiting")]);
    await pick(/^Publicação/);
    await update([proposing("ended")]);
    expect(selectedTab()).toMatch(/^Publicação/);
    expect(screen.getByRole("button", { name: "Aceitar" })).toBeTruthy();
    await pick(/^Detalhes/);
    await update([proposing("ended")]);
    expect(selectedTab()).toMatch(/^Detalhes/);
  });

  it("stays on Publicação after the conclusion releases it", async () => {
    publicationGet.mockResolvedValue(mapBlocked("map_pending"));
    givenMap({ targets: [targetOf({ proposal: proposalOf({ decision: "accepted" }) })] });
    mapApi().conclude.mutate.mockImplementation((async () => {
      publicationGet.mockResolvedValue(stageOf());
      mapApi().get.query.mockResolvedValue(mapViewOf({ situation: { state: "settled", pendingTargets: 0 }, reconciliation: reconciliationOf({ state: "concluded", revisionTo: 4 }) }) as never);
    }) as never);
    await mount();
    await userEvent.click(screen.getByRole("button", { name: "Concluir" }));
    await act(async () => undefined);
    expect(screen.getByRole("button", { name: "Publicar" })).toBeTruthy();
    expect(selectedTab()).toMatch(/^Publicação/);
  });

  it("follows another active session before the map", async () => {
    publicationGet.mockResolvedValue(mapBlocked("map_pending"));
    await mount([sessionOf({ status: "running", purpose: "plan_item", runtime: "terminal" })]);
    expect(selectedTab()).toMatch(/^Tarefas/);
  });
});
