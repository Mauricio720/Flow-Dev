import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { EntityGuides } from "./EntityGuides";

const byEntity = vi.mocked(trpc.mapGuides.byEntity.query);
const options = vi.mocked(trpc.mapGuides.options.query);
const add = vi.mocked(trpc.mapGuides.add.mutate);
const rule = { kind: "rule" as const, name: "code-standards", path: ".agents/rules/code-standards.md", otherPaths: [] };
const skill = { kind: "skill" as const, name: "layered-backend", path: ".agents/skills/layered-backend/SKILL.md", otherPaths: [] };
const linked = { ...rule, id: "g1", createdByName: "Ana", createdAt: "2026-12-30T12:00:00.000Z" };

async function openPicker() {
  render(<EntityGuides projectId="p1" entityId="e1" />);
  const button = await screen.findByRole("button", { name: "Ligar" });
  button.focus();
  await userEvent.keyboard("{Enter}");
}

describe("guide picker", () => {
  beforeEach(() => {
    add.mockReset();
    byEntity.mockReset();
    byEntity.mockResolvedValue({ items: [], canEdit: true });
    options.mockResolvedValue({ kind: "ready", items: [rule, skill] });
  });

  it("V-12m searches and links by keyboard, announcing count and result", async () => {
    byEntity.mockResolvedValueOnce({ items: [], canEdit: true }).mockResolvedValue({ items: [linked], canEdit: true });
    await openPicker();
    await screen.findByRole("searchbox");
    await userEvent.keyboard("code");
    expect(screen.getByText("1 resultado").getAttribute("role")).toBe("status");
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(add).toHaveBeenCalledWith({ projectId: "p1", entityId: "e1", kind: "rule", path: rule.path });
    expect((await screen.findByText("Ligado: code-standards")).getAttribute("role")).toBe("status");
  });

  it("V-12n explains a missing folder and keeps unlinking available", async () => {
    byEntity.mockResolvedValue({ items: [linked], canEdit: true });
    options.mockResolvedValue({ kind: "checkout_missing" });
    await openPicker();
    expect(await screen.findByText("Informe a pasta local do projeto para buscar documentos.")).toBeTruthy();
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.getByRole("button", { name: "Tirar code-standards" })).toBeTruthy();
  });

  it("V-12n announces a refusal from the server", async () => {
    add.mockRejectedValue(new Error("map_guide_invalid"));
    await openPicker();
    await userEvent.click(await screen.findByRole("button", { name: /code-standards/ }));
    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível ligar.");
  });
});
