import { act, render, renderHook, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { mockReactFlow } from "@/test/reactFlow";
import { MapScreen } from "../components/MapScreen";
import { useMapView } from "./useMapView";

const query = vi.mocked(trpc.applicationMap.view.query);
const loaded = { kind: "loaded" as const, view: mapFixture({ entities: [entityFixture("api", { name: "API" })] }) };
const unchanged = { changed: false as const, readOnlyReason: null };
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

function show(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, value: state });
  return act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
}

describe("map reading", () => {
  beforeEach(() => {
    mockReactFlow();
    vi.useFakeTimers();
    vi.mocked(trpc.applicationMap.history.query).mockResolvedValue({ items: [], nextCursor: null, found: true });
    vi.mocked(trpc.applicationMap.chat.query).mockResolvedValue({ messages: [], requests: [], nextCursor: null, active: null, removal: null });
    query.mockResolvedValue(unchanged);
  });

  it("V-12k asks every 2 s with an active request, every 10 s without one, never while hidden and at once on return", async () => {
    const hook = renderHook(({ requestActive }) => useMapView({ projectId: "p1", initial: loaded, requestActive }), { initialProps: { requestActive: true } });
    await advance(6_000);
    expect(query).toHaveBeenCalledTimes(3);
    expect(query).toHaveBeenLastCalledWith({ projectId: "p1", known: { revision: 1, layout: 0 } });
    await act(async () => hook.rerender({ requestActive: false }));
    expect(query).toHaveBeenCalledTimes(4);
    await advance(9_000);
    expect(query).toHaveBeenCalledTimes(4);
    await advance(1_000);
    expect(query).toHaveBeenCalledTimes(5);
    await show("hidden");
    await advance(30_000);
    expect(query).toHaveBeenCalledTimes(5);
    await show("visible");
    expect(query).toHaveBeenCalledTimes(6);
  });

  it("V-12l shows an error with Tentar de novo when the first reading fails", async () => {
    query.mockResolvedValue(loaded.view);
    render(<MapScreen projectId="p1" initial={{ kind: "failed" }} initialLevelId={null} />);
    expect(screen.getByRole("alert").textContent).toContain("Não foi possível carregar o mapa.");
    await act(async () => screen.getByRole("button", { name: "Tentar de novo" }).click());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("group", { name: /^API,/ }).textContent).toContain("API");
  });

  it("V-12l keeps the map on screen with a warning when a later reading fails", async () => {
    query.mockRejectedValue(new Error("offline"));
    render(<MapScreen projectId="p1" initial={loaded} initialLevelId={null} />);
    await advance(10_000);
    expect(screen.getByRole("alert").textContent).toContain("Não foi possível atualizar o mapa.");
    expect(screen.getByRole("group", { name: /^API,/ }).textContent).toContain("API");
  });
});
