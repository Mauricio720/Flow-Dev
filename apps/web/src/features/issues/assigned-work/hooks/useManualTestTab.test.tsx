import { act, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { detailWith, sessionOf } from "@/test/execution";
import { MANUAL_TEST_SESSION_ID, generatingOf, manualTestViewOf, readyOf } from "@/test/manualTest";
import { SessionDialogScope } from "../components/SessionDialogScope";
import { StageTabs } from "../components/StageTabs";
import { useManualTestTab } from "./useManualTestTab";

const manualTestGet = vi.mocked(trpc.manualTest.get.query);
const POLL_MS = 3_000;
const SESSIONS = [sessionOf({ id: MANUAL_TEST_SESSION_ID, runtime: "flow_dev", purpose: "manual_test", status: "ended" })];

function Host() {
  const detail = detailWith(SESSIONS);
  const { tab } = useManualTestTab({ detail, enabled: true, reader: false, refresh: async () => undefined });
  return <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={SESSIONS} reader={false}>{tab ? <StageTabs tabs={[tab]} current={tab.id} canAct /> : <p>sem aba</p>}</SessionDialogScope>;
}

async function advance(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}

describe("useManualTestTab", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
    manualTestGet.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it("V-09a returns no tab when the server has no generation", async () => {
    manualTestGet.mockResolvedValue(null);
    render(<Host />);
    await advance(0);
    expect(screen.getByText("sem aba")).toBeTruthy();
    expect(screen.queryByRole("tab", { name: /Teste manual/ })).toBeNull();
  });

  it("returns the tab with the ready bar and the terminal action of the generation session", async () => {
    manualTestGet.mockResolvedValue(manualTestViewOf());
    render(<Host />);
    await advance(0);
    expect(screen.getByRole("tab", { name: /^Teste manual/ }).textContent).toBe("Teste manualConcluída");
    const bar = within(screen.getByRole("region", { name: "Estado e ações da etapa" }));
    expect(bar.getByText(/^Instruções prontas · geradas em /)).toBeTruthy();
    expect(bar.getByRole("button", { name: /^Ver terminal/ })).toBeTruthy();
    expect(bar.getByRole("button", { name: "Abrir para testar" })).toBeTruthy();
    await advance(POLL_MS * 3);
    expect(manualTestGet).toHaveBeenCalledTimes(1);
  });

  it("reads every 3 s while generating, shows the previous version and stops once ready", async () => {
    manualTestGet.mockResolvedValueOnce(generatingOf()).mockResolvedValueOnce(generatingOf()).mockResolvedValue(manualTestViewOf({ ready: readyOf() }));
    render(<Host />);
    await advance(0);
    expect(screen.getByText("Gerando as instruções de teste")).toBeTruthy();
    expect(screen.getByText("Gerando uma nova versão das instruções")).toBeTruthy();
    await advance(POLL_MS);
    await advance(POLL_MS);
    expect(manualTestGet).toHaveBeenCalledTimes(3);
    expect(screen.getByText(/^Instruções prontas/)).toBeTruthy();
    await advance(POLL_MS * 3);
    expect(manualTestGet).toHaveBeenCalledTimes(3);
  });
});
