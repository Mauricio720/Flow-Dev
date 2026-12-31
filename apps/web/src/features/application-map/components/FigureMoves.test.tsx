import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { mockReactFlow } from "@/test/reactFlow";
import type { MapView } from "../mapContract";
import { useFigureMoves } from "../hooks/useFigureMoves";
import { useMapSelection } from "../hooks/useMapSelection";
import { MapCanvas } from "./MapCanvas";
import { MapScreen } from "./MapScreen";

const move = vi.mocked(trpc.applicationMap.movePositions.mutate);
const view = mapFixture({ entities: [entityFixture("api", { name: "API" })], positions: [{ entityId: "api", x: 100, y: 40 }] });
const renamed = { ...view, revision: 2, entities: [entityFixture("api", { name: "Pedidos" })], positions: [{ entityId: "api", x: 100, y: 40 }] };

function Board({ map }: { map: MapView }) {
  const moves = useFigureMoves("p1", map);
  const { selected, select } = useMapSelection();
  return <MapCanvas map={map} levelId={null} selected={selected} actions={{ openLevel: () => {}, goTo: () => {}, select }} moves={moves} />;
}

const figure = () => screen.getByRole("group", { name: /^(API|Pedidos),/ });
const placed = () => figure().style.transform;
const settle = () => act(() => vi.advanceTimersByTimeAsync(1_000));

function pressRight(times: number) {
  fireEvent.keyDown(figure(), { key: "Enter" });
  for (let step = 0; step < times; step += 1) fireEvent.keyDown(figure(), { key: "ArrowRight" });
}

function mouse(type: "mousedown" | "mousemove" | "mouseup", target: Element | Window, clientX: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, clientY: 300 });
  Object.defineProperty(event, "view", { value: window });
  fireEvent(target, event);
}

describe("moving figures", () => {
  beforeEach(async () => {
    mockReactFlow();
    vi.useFakeTimers();
    vi.mocked(trpc.applicationMap.history.query).mockResolvedValue({ items: [], nextCursor: null, found: true });
    vi.mocked(trpc.applicationMap.chat.query).mockResolvedValue({ messages: [], requests: [], nextCursor: null, active: null, removal: null });
    move.mockResolvedValue({ layout: 1 });
  });

  it("V-11m moves the selected figure with the arrows and sends the final position once", async () => {
    render(<Board map={view} />);
    await settle();
    pressRight(3);
    expect(move).not.toHaveBeenCalled();
    await settle();
    expect(placed()).toBe("translate(115px,40px)");
    expect(move.mock.calls).toEqual([[{ projectId: "p1", positions: [{ entityId: "api", x: 115, y: 40 }] }]]);
  });

  it("V-11j puts the figure back where it was saved and warns when saving fails", async () => {
    move.mockRejectedValue(new Error("offline"));
    render(<Board map={view} />);
    await settle();
    pressRight(1);
    await settle();
    expect(placed()).toBe("translate(100px,40px)");
    expect(screen.getByRole("alert").textContent).toBe("Não foi possível salvar a posição. A figura voltou ao último lugar salvo.");
  });

  it("V-11k keeps the figure in hand when a new reading arrives and shows the change on release", async () => {
    const screenView = render(<Board map={view} />);
    await settle();
    mouse("mousedown", figure(), 200);
    mouse("mousemove", window, 230);
    mouse("mousemove", window, 260);
    const held = placed();
    expect(held).not.toBe("translate(100px,40px)");
    screenView.rerender(<Board map={renamed} />);
    expect([placed(), figure().textContent?.includes("API")]).toEqual([held, true]);
    mouse("mouseup", window, 260);
    await settle();
    expect(figure().textContent).toContain("Pedidos");
    expect(placed()).toBe(held);
    expect(move).toHaveBeenCalledTimes(1);
  });

  it("V-11r does not move figures of an archived repository and shows the reason", async () => {
    render(<MapScreen projectId="p1" initial={{ kind: "loaded", view: { ...view, readOnlyReason: "O repositório está arquivado." } }} initialLevelId={null} />);
    await settle();
    pressRight(2);
    await settle();
    expect(placed()).toBe("translate(100px,40px)");
    expect(move).not.toHaveBeenCalled();
    expect(screen.getAllByText("O repositório está arquivado.").map((item) => item.getAttribute("role"))).toContain("status");
  });
});
