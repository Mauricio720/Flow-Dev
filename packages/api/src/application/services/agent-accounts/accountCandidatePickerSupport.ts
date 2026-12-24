import type { AgentAccountRecord } from "../../agent-accounts/agentAccountTypes";
import type { CodexStatus } from "../../terminal/codexCatalog";
import type { UsageLimitsRow } from "../../usage-limits/usageLimitsDao";
import type { UsageWindow } from "../../usage-limits/usageLimitsTypes";
import type { PickInput } from "./accountCandidatePicker";

export const NOW = new Date("2026-12-17T16:10:00.000Z");
export const HOUR_MS = 60 * 60 * 1000;
export const FUTURE_RESET = "2026-12-17T18:00:00.000Z";

export function window(usedPercent: number, resetsAt: string | null = FUTURE_RESET): UsageWindow {
  return { label: "Janela de 5 h", usedPercent, resetsAt, minutes: 300 };
}

export function reading(input: { accountId: string | null; windows: UsageWindow[]; readAt?: Date; provider?: "claude" | "codex" }): UsageLimitsRow {
  return { accountId: input.accountId, provider: input.provider ?? "claude", limits: { available: true, windows: input.windows, extra: null }, readAt: input.readAt ?? new Date(NOW.getTime() - 60_000), failedAt: null, failure: null };
}

export function failedReading(accountId: string | null): UsageLimitsRow {
  return { accountId, provider: "claude", limits: null, readAt: null, failedAt: NOW, failure: "falhou" };
}

export function account(input: { id: string; label: string; createdAt?: string; provider?: "claude" | "codex"; status?: AgentAccountRecord["status"] }): AgentAccountRecord {
  return { id: input.id, ownerUserId: "owner", hostId: "host-h", provider: input.provider ?? "claude", label: input.label, status: input.status ?? "logged_in", identity: null, plan: null, codexCatalog: null, checkedAt: null, removedAt: null, version: 1, createdAt: new Date(input.createdAt ?? "2026-11-01T00:00:00.000Z") };
}

export function catalogOf(...models: string[]): CodexStatus {
  return { available: true, reason: null, version: "1", refreshedAt: NOW.toISOString(), models: models.map((id) => ({ id, label: id, isDefault: false, efforts: [], defaultEffort: null })) };
}

export function pickInput(overrides: Partial<PickInput>): PickInput {
  return { provider: "claude", model: "opus", current: "pessoal", left: [], accounts: [], readings: [], codexCatalogs: new Map(), now: NOW, ...overrides };
}
