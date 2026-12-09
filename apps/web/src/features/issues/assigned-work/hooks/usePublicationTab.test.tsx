import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { detailWith, sessionOf } from "@/test/execution";
import { PUBLISH_SESSION_ID, openedOf, publicationOf, stageOf } from "@/test/publication";
import { taskApi } from "@/test/taskApi";
import { SessionDialogScope } from "../components/SessionDialogScope";
import { StageTabs } from "../components/StageTabs";
import { usePublicationTab } from "./usePublicationTab";

const publicationApi = taskApi.publication;
const POLL_MS = 3_000;
const SESSIONS = [sessionOf({ id: PUBLISH_SESSION_ID, runtime: "flow_dev" })];

function Host() {
  const detail = detailWith(SESSIONS);
  const { tab } = usePublicationTab({ detail, enabled: true, reader: false, refresh: async () => undefined });
  return <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={SESSIONS} reader={false}>{tab ? <StageTabs tabs={[tab]} current={tab.id} canAct /> : null}</SessionDialogScope>;
}

async function advance(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}

describe("usePublicationTab", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    taskApi.review.get.query.mockReset().mockResolvedValue({ agents: [] } as never);
  });
  afterEach(() => vi.useRealTimers());

  it("V-05f V-09b shows Publicando… with the conversation, reads every 3 s and stops once opened", async () => {
    publicationApi.get.query.mockReset().mockResolvedValueOnce(stageOf({ available: false, blockReason: "publishing", latest: publicationOf() })).mockResolvedValueOnce(stageOf({ available: false, blockReason: "publishing", latest: publicationOf() })).mockResolvedValue(stageOf({ latest: openedOf() }));
    render(<Host />);
    await advance(0);
    expect(screen.getByText("Publicando…")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Estado e ações da etapa" })).getAllByRole("button").map((button) => button.textContent)).toEqual(["Abrir conversa"]);
    expect(publicationApi.get.query).toHaveBeenCalledTimes(1);
    await advance(POLL_MS);
    expect(publicationApi.get.query).toHaveBeenCalledTimes(2);
    await advance(POLL_MS);
    expect(publicationApi.get.query).toHaveBeenCalledTimes(3);
    expect(screen.getByText("Publicado")).toBeTruthy();
    await advance(POLL_MS * 3);
    expect(publicationApi.get.query).toHaveBeenCalledTimes(3);
  });

  it("V-09b does not poll while nothing is publishing", async () => {
    publicationApi.get.query.mockReset().mockResolvedValue(stageOf());
    render(<Host />);
    await advance(POLL_MS * 3);
    expect(publicationApi.get.query).toHaveBeenCalledTimes(1);
  });
});
