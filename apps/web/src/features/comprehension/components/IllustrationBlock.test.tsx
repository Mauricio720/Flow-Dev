import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { illustrationBlock } from "@/test/comprehension";
import type { IllustrationSlot } from "../experienceContract";
import { IllustrationBlock } from "./IllustrationBlock";

const ready: IllustrationSlot = { key: "funil", imageUrl: "/api/comprehension-images/abc", altText: "Funil de achados", status: "ready", reasonText: null };

describe("IllustrationBlock", () => {
  it("V-10l shows a ready image with alternative text, the fixed caption and Gerar outra", async () => {
    const onRedo = vi.fn();
    render(<IllustrationBlock block={illustrationBlock} slot={ready} onRedo={onRedo} />);
    expect(screen.getByRole("img", { name: "Funil de achados" }).getAttribute("src")).toBe("/api/comprehension-images/abc");
    expect(screen.getByText("Ilustração gerada por IA. Não é fonte.").tagName).toBe("FIGCAPTION");
    await userEvent.setup().click(screen.getByRole("button", { name: "Gerar outra" }));
    expect(onRedo).toHaveBeenCalledExactlyOnceWith("funil");
  });

  it("V-10l says it is being prepared while there is no image", () => {
    render(<IllustrationBlock block={illustrationBlock} slot={{ ...ready, imageUrl: null, altText: null, status: "preparing" }} onRedo={vi.fn()} />);
    expect(screen.getByRole("status").textContent).toBe("Em preparação");
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("V-10l falls back to the description, the reason and Tentar de novo on failure", async () => {
    const onRedo = vi.fn();
    render(<IllustrationBlock block={illustrationBlock} slot={{ ...ready, imageUrl: null, altText: null, status: "failed", reasonText: "O Codex está sem login." }} onRedo={onRedo} />);
    expect(screen.getByText(/Mostrar como os achados viram veredito/u).textContent).toContain("Um funil com cartões");
    expect(screen.getByRole("alert").textContent).toBe("O Codex está sem login.");
    await userEvent.setup().click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(onRedo).toHaveBeenCalledExactlyOnceWith("funil");
  });
});
