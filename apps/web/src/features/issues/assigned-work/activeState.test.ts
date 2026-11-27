import { describe, expect, it } from "vitest";
import { activeItemOf } from "@/test/work";
import { activeReducer, initialActiveState, type ActiveState } from "./activeState";
import type { ActiveItem } from "./contract";

const A = activeItemOf({ taskId: "task-a", title: "A" });
const B = activeItemOf({ taskId: "task-b", title: "B" });
const C = activeItemOf({ taskId: "task-c", title: "C" });
const FAILURE = { code: "INTERNAL_SERVER_ERROR", reason: null };

const titlesOf = (state: ActiveState) => state.items.map((item) => item.title);

function stateWith(items: ActiveItem[], patch: Partial<ActiveState> = {}): ActiveState {
  return { ...initialActiveState({ kind: "ready", page: { items, nextCursor: "cursor-1" } }), ...patch };
}

describe("activeReducer", () => {
  it("V-09a shows an item that moved into the next page only once", () => {
    const state = activeReducer(stateWith([A, B]), { type: "loaded", filter: "mine", page: { items: [B, C], nextCursor: null }, replace: false });
    expect(titlesOf(state)).toEqual(["A", "B", "C"]);
    expect(state.nextCursor).toBeNull();
  });

  it("V-09b replaces the list and cursor on a refresh without touching busy or failure", () => {
    const state = activeReducer(stateWith([A, B], { busy: true, failure: FAILURE }), { type: "refreshed", filter: "mine", page: { items: [B, A], nextCursor: "cursor-2" } });
    expect(titlesOf(state)).toEqual(["B", "A"]);
    expect(state).toMatchObject({ nextCursor: "cursor-2", busy: true, failure: FAILURE });
  });

  it("V-09b clears a failure after a refresh when no explicit request is pending", () => {
    const state = activeReducer(stateWith([A], { failure: FAILURE }), { type: "refreshed", filter: "mine", page: { items: [B], nextCursor: null } });
    expect(titlesOf(state)).toEqual(["B"]);
    expect(state).toMatchObject({ busy: false, failure: null });
  });

  it("V-09b ignores a refresh of a filter that is no longer selected", () => {
    const shared = stateWith([A], { filter: "shared" });
    expect(activeReducer(shared, { type: "refreshed", filter: "mine", page: { items: [B, C], nextCursor: null } })).toBe(shared);
  });

  it("V-09b brings back an item skipped between pages", () => {
    const state = activeReducer(stateWith([A, B]), { type: "refreshed", filter: "mine", page: { items: [C, A, B, A], nextCursor: null } });
    expect(titlesOf(state)).toEqual(["C", "A", "B"]);
  });
});
