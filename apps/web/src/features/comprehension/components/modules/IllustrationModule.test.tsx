import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { contentV2, moduleBase, section, sectionsProps } from "@/test/comprehensionV2";
import type { ExperienceSectionsProps } from "../../moduleContract";
import { ExperienceSections } from "../ExperienceSections";

const illustration = { ...moduleBase("i1", "Planta e obra"), type: "illustration" as const, key: "planta", purpose: "Mostrar que a spec orienta a construção", scene: "Uma planta ao lado de uma casa em obra", analogy: [{ element: "Planta", concept: "Spec", unitIds: ["u1"] }] };
const content = contentV2([section("s1", [illustration])]);
const show = (overrides: Partial<ExperienceSectionsProps>) => render(<ExperienceSections {...sectionsProps(content, overrides)} />);

describe("ilustração", () => {
  it("MC V-09f mostra a analogia em texto, o motivo e Tentar de novo quando a imagem falha", async () => {
    const redo = vi.fn();
    show({ illustrations: [{ key: "planta", imageUrl: null, altText: null, status: "failed", reasonText: "O Codex está sem login." }], onRedoIllustration: redo });
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText(/^Analogia: Mostrar que a spec orienta a construção/).textContent).toContain("Uma planta ao lado de uma casa em obra");
    const matches = screen.getByRole("list", { name: "Correspondências" });
    expect(matches.textContent).toBe("Planta → Spec");
    expect(within(matches).getByRole("button", { name: "Evidências de Planta" })).toBeDefined();
    expect(screen.getByRole("alert").textContent).toBe("O Codex está sem login.");
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(redo).toHaveBeenCalledWith("planta");
  });

  it("MC V-09g mostra a imagem com texto alternativo, legenda e correspondências, sem refazer", () => {
    show({ illustrations: [{ key: "planta", imageUrl: "/api/comprehension-images/img-1", altText: "Planta e casa", status: "ready", reasonText: null }] });
    expect(screen.getByRole("img", { name: "Planta e casa" })).toBeDefined();
    expect(screen.getByText("Ilustração gerada por IA. Não é fonte.")).toBeDefined();
    expect(screen.getByRole("list", { name: "Correspondências" }).textContent).toBe("Planta → Spec");
    expect(screen.queryByRole("button", { name: /Gerar outra|Tentar de novo/ })).toBeNull();
  });

  it("CA-09 em documento do trabalho só oferece Tentar de novo quando a imagem falha", () => {
    const slot = { key: "planta", imageUrl: "/api/comprehension-images/img-1", altText: "Planta e casa", reasonText: null };
    const { unmount } = show({ illustrations: [{ ...slot, status: "ready" }], onRedoIllustration: vi.fn(), redoOnlyFailed: true });
    expect(screen.queryByRole("button", { name: /Gerar outra|Tentar de novo/ })).toBeNull();
    unmount();
    show({ illustrations: [{ ...slot, status: "failed" }], onRedoIllustration: vi.fn(), redoOnlyFailed: true });
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeDefined();
  });
});
