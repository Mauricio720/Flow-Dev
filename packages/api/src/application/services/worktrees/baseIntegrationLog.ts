import type { BaseIntegrationMoment, BaseIntegrationRecord, BaseIntegrationResult } from "../../database/dao/baseIntegrationDao";

export type BaseIntegrationLogEntry = { event: "base_integration_started" | "base_integration_finished" | "base_check"; integrationId: string; taskId: string; moment: BaseIntegrationMoment; result: BaseIntegrationResult; fileCount: number; durationMs?: number };

export interface BaseIntegrationLog {
  started(record: BaseIntegrationRecord): void;
  finished(record: BaseIntegrationRecord): void;
  checked(record: BaseIntegrationRecord, durationMs: number): void;
}

export class StructuredBaseIntegrationLog implements BaseIntegrationLog {
  constructor(private readonly write: (entry: BaseIntegrationLogEntry) => void) {}

  started(record: BaseIntegrationRecord) {
    this.write(entry("base_integration_started", record));
  }

  finished(record: BaseIntegrationRecord) {
    const durationMs = record.finishedAt ? Math.max(0, record.finishedAt.getTime() - record.createdAt.getTime()) : 0;
    this.write({ ...entry("base_integration_finished", record), durationMs });
  }

  checked(record: BaseIntegrationRecord, durationMs: number) {
    this.write({ ...entry("base_check", record), durationMs: Math.max(0, durationMs) });
  }
}

function entry(event: BaseIntegrationLogEntry["event"], record: BaseIntegrationRecord): BaseIntegrationLogEntry {
  return { event, integrationId: record.id, taskId: record.taskId, moment: record.moment, result: record.result, fileCount: record.files.length };
}
