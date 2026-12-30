import { describe, expect, it } from "vitest";
import { StructuredBaseIntegrationLog, type BaseIntegrationLogEntry } from "./baseIntegrationLog";
import type { BaseIntegrationRecord } from "../../database/dao/baseIntegrationDao";

describe("StructuredBaseIntegrationLog", () => {
  it("logs the completed file count and duration without file paths or reasons", () => {
    const entries: BaseIntegrationLogEntry[] = [];
    const log = new StructuredBaseIntegrationLog((entry) => entries.push(entry));
    log.finished(record());
    expect(entries).toEqual([{ event: "base_integration_finished", integrationId: "integration-1", taskId: "task-1", moment: "regression", result: "resolved", fileCount: 2, durationMs: 4_000 }]);
    expect(JSON.stringify(entries)).not.toContain("src/private.ts");
    expect(JSON.stringify(entries)).not.toContain("regra confidencial");
  });
});

function record(): BaseIntegrationRecord {
  return { id: "integration-1", taskId: "task-1", cycleId: "cycle-1", round: 2, publicationId: null, moment: "regression", baseBranch: "main", baseSha: "abc", result: "resolved", files: [{ path: "src/private.ts", decision: "combinado", reason: "regra confidencial" }, { path: "another.ts", decision: "base", reason: null }], extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: null, createdAt: new Date("2026-12-29T12:00:00Z"), finishedAt: new Date("2026-12-29T12:00:04Z") };
}
