import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { EntityGuides } from "./EntityGuides";

const byEntity = vi.mocked(trpc.mapGuides.byEntity.query);
const remove = vi.mocked(trpc.mapGuides.remove.mutate);
const guide = { id: "g1", kind: "rule" as const, name: "code-standards", path: ".agents/rules/code-standards.md", otherPaths: [], createdByName: "Ana", createdAt: "2026-12-30T12:00:00.000Z" };
const show = () => render(<EntityGuides projectId="p1" entityId="e1" />);

describe("entity guides", () => {
  beforeEach(() => {
    byEntity.mockReset();
    remove.mockReset();
    byEntity.mockResolvedValue({ items: [guide], canEdit: true });
  });

  it("V-12j shows type, name, path, author and date of a link", async () => {
    show();
    const item = (await screen.findByText("code-standards")).closest("li")!;
    expect(item.textContent).toContain("Rule code-standards");
    expect(item.textContent).toContain(".agents/rules/code-standards.md");
    expect(item.textContent).toContain("Ana · 30/12/2026");
  });

  it("V-12j shows the empty text without links", async () => {
    byEntity.mockResolvedValue({ items: [], canEdit: true });
    show();
    expect(await screen.findByText("Nenhuma skill, rule ou spec ligada")).toBeTruthy();
  });

  it("V-12k hides the actions from who cannot edit", async () => {
    byEntity.mockResolvedValue({ items: [guide], canEdit: false });
    show();
    await screen.findByText("code-standards");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("V-12k unlinks and updates the list", async () => {
    byEntity.mockResolvedValueOnce({ items: [guide], canEdit: true }).mockResolvedValue({ items: [], canEdit: true });
    show();
    await userEvent.click(await screen.findByRole("button", { name: "Tirar code-standards" }));
    expect(remove).toHaveBeenCalledWith({ projectId: "p1", guideId: "g1" });
    expect(await screen.findByText("Nenhuma skill, rule ou spec ligada")).toBeTruthy();
  });

  it("V-12l shows loading, then the failure with a retry", async () => {
    byEntity.mockRejectedValueOnce(new Error("offline"));
    show();
    expect(screen.getByText("Carregando as ligações")).toBeTruthy();
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Não foi possível carregar as ligações.");
    await userEvent.click(within(alert).getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText("code-standards")).toBeTruthy();
  });
});
