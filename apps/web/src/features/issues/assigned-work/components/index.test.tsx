import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CART_PROJECT } from "@/test/tasks";
import { OPERATOR_ID, activeItemOf, progressOf, queueItemOf, queuePageOf } from "@/test/work";
import type { ActiveItem } from "../contract";
import { AssignedWork } from "./AssignedWork";

const RUNNING = progressOf({ stage: "execution", stageState: "current" });
const WAITING = progressOf({ stage: "spec", stageState: "yours" });

function renderWork(items: ActiveItem[]) {
  render(<AssignedWork project={CART_PROJECT} viewerId={OPERATOR_ID} initial={{ queue: { kind: "ready", page: queuePageOf([queueItemOf()]) }, active: { kind: "ready", page: { items, nextCursor: null } } }} />);
}

const titlesInOrder = () => within(screen.getByRole("list", { name: "Trabalho em andamento" })).getAllByRole("link").map((link) => link.textContent);

describe("Trabalho atribuído order", () => {
  it("shows the work in progress before the Ready queue", () => {
    renderWork([activeItemOf()]);
    const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(headings).toEqual(["Em andamento", "Atribuídas a você em Ready"]);
  });

  it("puts the work waiting on the viewer before the rest and keeps the order inside each group", () => {
    const base = { operatorId: OPERATOR_ID, blockReason: null };
    renderWork([
      activeItemOf({ ...base, taskId: "t1", title: "Rodando", progress: RUNNING }),
      activeItemOf({ ...base, taskId: "t2", title: "Espera de outra pessoa", operatorId: "operator-bruno", progress: WAITING }),
      activeItemOf({ ...base, taskId: "t3", title: "Espera por mim", progress: WAITING }),
      activeItemOf({ ...base, taskId: "t4", title: "Bloqueada", progress: RUNNING, blockReason: "machine_unavailable" }),
    ]);
    expect(titlesInOrder()).toEqual(["Espera por mim", "Bloqueada", "Rodando", "Espera de outra pessoa"]);
  });
});
