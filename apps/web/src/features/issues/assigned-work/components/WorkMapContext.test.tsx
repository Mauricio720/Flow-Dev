import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { WorkMapContext } from "./WorkMapContext";

const byTask = vi.mocked(trpc.mapContext.byTask.query);
const content = vi.mocked(trpc.mapContext.content.query);
const delivery = (deliveryId: string, purpose: string, missingGuides: string[] = []) => ({ deliveryId, purpose, sessionId: null, operationId: null, deliveredAt: "2026-12-30T12:00:00.000Z", missingGuides });
const version = { contextId: "c1", number: 1, createdAt: "2026-12-30T12:00:00.000Z", bytes: 100, targets: 1, deliveries: [delivery("d1", "planning"), delivery("d2", "spec", ["docs/specs/cupons/spec.md"])] };
const show = (linked = true) => render(<WorkMapContext projectId="p1" taskId="t1" linked={linked} />);

describe("work map context", () => {
  beforeEach(() => {
    byTask.mockReset();
    byTask.mockResolvedValue({ versions: [version] });
    content.mockResolvedValue({ content: "# Contexto <b>do mapa</b>" });
  });

  it("V-12p shows the version, both stages, dates and the text on demand", async () => {
    show();
    expect(await screen.findByRole("heading", { name: "Versão 1" })).toBeTruthy();
    const stages = screen.getAllByRole("listitem").filter((item) => item.querySelector("time") && !item.querySelector("h3"));
    expect(stages.map((item) => item.textContent!.split(" · ")[0])).toEqual(["Planejamento", "Especificação"]);
    await userEvent.click(screen.getByRole("button", { name: "Ver texto da versão 1" }));
    expect(await screen.findByText("# Contexto <b>do mapa</b>")).toBeTruthy();
    expect(content).toHaveBeenCalledWith({ projectId: "p1", taskId: "t1", number: 1 });
  });

  it("V-12q names the missing link only on its stage", async () => {
    show();
    const stage = (await screen.findByText("não encontrado nesta pasta: cupons")).closest("li")!;
    expect(within(stage).getByText(/Especificação/)).toBeTruthy();
    expect(screen.getAllByText(/não encontrado nesta pasta/)).toHaveLength(1);
  });

  it("V-12r shows the empty text, and nothing for an unlinked work", async () => {
    byTask.mockResolvedValue({ versions: [] });
    show();
    expect(await screen.findByText("Nenhum contexto do mapa foi enviado ainda.")).toBeTruthy();
    const unlinked = show(false);
    await waitFor(() => expect(byTask).toHaveBeenCalledTimes(2));
    expect(unlinked.container.textContent).toBe("");
  });

  it("V-12r offers a retry after a failure", async () => {
    byTask.mockRejectedValueOnce(new Error("offline"));
    show();
    await userEvent.click(within(await screen.findByRole("alert")).getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByRole("heading", { name: "Versão 1" })).toBeTruthy();
  });
});
