import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { comprehensionView, sourceView } from "@/test/comprehensionView";
import { ComprehensionPanel } from "./ComprehensionPanel";

describe("ComprehensionPanel outside of its menu", () => {
  it("V-08c loads and shows state, action and source of a fictitious type", async () => {
    vi.mocked(trpc.comprehension.view.query).mockResolvedValue(comprehensionView({ source: sourceView({ title: "Ata", profile: { id: "minutes", roles: [] }, files: [{ path: "ata.txt", text: "Decisão: adiar." }] }) }));
    render(<main><h1>Outra tela</h1><ComprehensionPanel projectId="p9" sourceType="meeting-minutes" sourceRef="ata-7" /></main>);
    expect((await screen.findByRole("button", { name: "Gerar" })).textContent).toBe("Gerar");
    expect(trpc.comprehension.view.query).toHaveBeenCalledExactlyOnceWith({ projectId: "p9", sourceType: "meeting-minutes", ref: "ata-7" });
    expect(screen.getByText("Sem experiência").tagName).toBe("P");
    expect(screen.getByRole("region", { name: "Fonte" }).textContent).toContain("Decisão: adiar.");
    expect(screen.queryByRole("navigation")).toBeNull();
  });
});
