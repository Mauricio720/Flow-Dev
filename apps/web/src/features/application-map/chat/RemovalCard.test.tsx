import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { mapFixture } from "@/test/applicationMap";
import { chatFixture, stubMap } from "@/test/applicationMapChat";
import { MapScreen } from "../components/MapScreen";

const read = vi.mocked(trpc.applicationMap.chat.query);
const confirm = vi.mocked(trpc.applicationMap.confirmRemoval.mutate);
const discard = vi.mocked(trpc.applicationMap.discardRemoval.mutate);
const items = (count: number) => Array.from({ length: count }, (_, index) => ({ kind: "entity" as const, id: `e${index + 1}`, version: 1, label: `Parte ${index + 1}` }));
const pending = (count: number) => chatFixture({ removal: { requestId: "r1", removal: { items: items(count), listHash: `hash-${count}` } } });

async function open() {
  render(<MapScreen projectId="p1" initial={{ kind: "loaded", view: mapFixture() }} initialLevelId={null} />);
  return within(await screen.findByRole("region", { name: "Confirmar remoção" }));
}

describe("map removal card", () => {
  beforeEach(() => {
    stubMap();
    read.mockResolvedValue(pending(6));
    discard.mockResolvedValue({} as never);
  });

  it("V-12e lists the six items and offers both answers by keyboard", async () => {
    const card = await open();
    expect(card.getAllByRole("listitem").map((item) => item.textContent)).toEqual([1, 2, 3, 4, 5, 6].map((index) => `EntidadeParte ${index}`));
    card.getByRole("button", { name: "Remover 6 itens" }).focus();
    await userEvent.tab();
    expect(document.activeElement).toBe(card.getByRole("button", { name: "Cancelar" }));
    read.mockResolvedValue(chatFixture());
    await userEvent.keyboard("{Enter}");
    expect(discard).toHaveBeenCalledWith({ projectId: "p1", requestId: "r1" });
    await vi.waitFor(() => expect(screen.queryByRole("region", { name: "Confirmar remoção" })).toBeNull());
  });

  it("V-12f shows the seven items and says nothing was removed when the list changed", async () => {
    const changed = pending(7);
    confirm.mockResolvedValue({ changed: true, removal: changed.removal!.removal } as never);
    const card = await open();
    read.mockResolvedValue(changed);
    await userEvent.click(card.getByRole("button", { name: "Remover 6 itens" }));
    expect(confirm).toHaveBeenCalledWith({ projectId: "p1", requestId: "r1", listHash: "hash-6" });
    expect((await card.findByRole("alert")).textContent).toBe("A lista mudou desde que foi mostrada. Nada foi removido; confira de novo.");
    expect(card.getAllByRole("listitem")).toHaveLength(7);
    expect(card.getByRole("button", { name: "Remover 7 itens" })).not.toBeNull();
  });
});
