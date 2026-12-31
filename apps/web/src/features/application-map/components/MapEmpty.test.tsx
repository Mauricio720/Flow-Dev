import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { chatFixture, stubMap } from "@/test/applicationMapChat";
import { mockViewport } from "@/test/reactFlow";
import type { MapView } from "../mapContract";
import { EMPTY_LEVEL, EMPTY_MAP } from "../mapCopy";
import { MapScreen } from "./MapScreen";

const nested = mapFixture({ entities: [entityFixture("backend", { name: "Backend" }), entityFixture("orders", { name: "Pedidos", parentId: "backend" })] });
const onlyRemoved = mapFixture({ entities: [entityFixture("old", { removedAt: "2026-12-30T12:00:00.000Z" })] });

function renderMap(view: MapView, levelId: string | null = null) {
  return render(<MapScreen projectId="p1" initial={{ kind: "loaded", view }} initialLevelId={levelId} />);
}

const notices = () => [EMPTY_MAP, EMPTY_LEVEL].filter((copy) => screen.queryByText(copy));

describe("empty map canvas", () => {
  beforeEach(() => {
    stubMap();
    vi.mocked(trpc.applicationMap.chat.query).mockResolvedValue(chatFixture());
  });

  it("guides the first request below lg with the drawer closed", () => {
    mockViewport(800);
    renderMap(mapFixture());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(notices()).toEqual([EMPTY_MAP]);
  });

  it("guides the first request on a wide screen, also when every entity was removed", () => {
    const first = renderMap(mapFixture());
    expect(notices()).toEqual([EMPTY_MAP]);
    first.unmount();
    renderMap(onlyRemoved);
    expect(notices()).toEqual([EMPTY_MAP]);
  });

  it("shows the level guidance after opening an entity without children", async () => {
    renderMap(nested);
    await userEvent.click(screen.getByRole("button", { name: "Abrir Backend" }));
    expect(notices()).toEqual([]);
    await userEvent.click(screen.getByRole("button", { name: "Abrir Pedidos" }));
    expect(notices()).toEqual([EMPTY_LEVEL]);
  });

  it("shows no guidance while the level has figures", () => {
    mockViewport(800);
    renderMap(nested);
    expect(notices()).toEqual([]);
  });
});
