import { describe, expect, it, vi } from "vitest";
import type { PreparationProgress } from "../../database/dao/preparingDocumentsDao";
import type { SessionPurposeKind } from "../../terminal/sessionPurposeKind";
import { DocumentPreparation } from "./documentPreparation";

const NOW = new Date("2026-12-27T19:07:00.000Z");

function preparationOf(progress: () => PreparationProgress | null) {
  const log = { info: vi.fn(), error: vi.fn() };
  const deps = { prepare: vi.fn(async () => undefined), documents: { progress: vi.fn(async () => progress()) }, messages: { insertSystemMessage: vi.fn() }, hostId: "host", now: () => NOW, wait: vi.fn(async () => undefined), log };
  return { deps, preparation: new DocumentPreparation(deps) };
}

const sessionOf = (purpose: SessionPurposeKind = "route") => ({ id: "session", taskId: "task", purpose });
const resultOf = (log: { info: ReturnType<typeof vi.fn> }) => log.info.mock.calls[0]![1].result;

describe("DocumentPreparation", () => {
  it.each(["route", "generate_tasks"] as const)("holds a %s session with a document in preparation", async (purpose) => {
    expect(await preparationOf(() => "moving").preparation.begin(sessionOf(purpose))).toBe(true);
    expect(await preparationOf(() => null).preparation.begin(sessionOf(purpose))).toBe(false);
  });

  it("does not look at sessions that deliver no document for approval", async () => {
    const { deps, preparation } = preparationOf(() => "moving");
    expect(await preparation.begin(sessionOf("plan_item"))).toBe(false);
    expect(deps.prepare).not.toHaveBeenCalled();
  });

  it("gives up after one minute when no worker of the machine is generating", async () => {
    const { deps, preparation } = preparationOf(() => "stalled");
    await preparation.finished(sessionOf(), new AbortController().signal);
    expect([resultOf(deps.log), deps.wait.mock.calls.length]).toEqual(["stalled", 30]);
  });

  it("gives up after ten minutes even while something is generating", async () => {
    const { deps, preparation } = preparationOf(() => "moving");
    await preparation.finished(sessionOf(), new AbortController().signal);
    expect([resultOf(deps.log), deps.wait.mock.calls.length]).toEqual(["timeout", 300]);
  });

  it("lets the turn end when the preparation cannot be read", async () => {
    const { preparation } = preparationOf(() => { throw new Error("banco fora"); });
    expect(await preparation.begin(sessionOf())).toBe(false);
    await expect(preparation.finished(sessionOf(), new AbortController().signal)).resolves.toBeUndefined();
  });
});
