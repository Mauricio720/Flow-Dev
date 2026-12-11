import { describe, expect, it } from "vitest";
import type { ManualTestGuideRecord } from "../src/application/database/dao/manualTestGuideDao";
import type { ReviewSessionTurn } from "../src/application/database/dao/reviewCycleWorkerDao";
import { ManualTestGuideStep } from "../src/application/services/manual-test/manualTestGuideStep";
import { ManualTestLog } from "../src/application/services/manual-test/manualTestLog";
import type { WorkNotificationEvent } from "../src/application/services/notifications/workNotificationRecorder";
import { validManualTestReport } from "./manual-test-guide-step-test-support";

const STARTED_AT = new Date("2026-12-09T12:00:00.000Z");

describe("ManualTestGuideStep notifications", () => {
  it("records EV-22 once the guide is stored as ready", async () => {
    const world = stepWorld(validManualTestReport("1. Abrir a tela. Resultado: lista aparece."));
    await world.step.run();
    expect(world.recorded).toEqual([{ code: "EV-22", projectId: "project-1", taskId: "task-1", occurrence: "guide-1", refs: { guideId: "guide-1" } }]);
  });
  it("records nothing when the guide fails", async () => {
    const world = stepWorld(null);
    await world.step.run();
    expect(world.recorded).toEqual([]);
  });
});

function stepWorld(report: string | null) {
  const recorded: WorkNotificationEvent[] = [];
  const guide = { id: "guide-1", taskId: "task-1", projectId: "project-1", sessionId: "session-1", revision: 1, createdAt: STARTED_AT, startedAt: STARTED_AT } as ManualTestGuideRecord;
  const turn = { taskId: "task-1", projectId: "project-1", checkoutPath: "/tmp/work", status: "waiting", lastTurnEndedAt: STARTED_AT, pending: false, usageLimitNote: null } as ReviewSessionTurn;
  const step = new ManualTestGuideStep({
    guides: { listGeneratingByHost: async () => [guide], finishReady: async () => true, finishFailed: async () => true },
    sessions: { sessionTurn: async () => turn },
    controls: { requestEnd: async () => true },
    files: { read: async () => report, remove: async () => {} },
    log: new ManualTestLog({ info: () => {}, error: () => {} }),
    launchNext: async () => null,
    notifications: { record: async (event) => { recorded.push(event); } },
    hostId: "host-1",
    now: () => new Date("2026-12-09T12:02:00.000Z"),
  });
  return { step, recorded };
}
