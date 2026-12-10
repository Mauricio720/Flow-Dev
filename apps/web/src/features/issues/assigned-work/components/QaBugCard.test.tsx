import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { QA_IMAGE_ID, qaBugOf } from "@/test/qa";
import type { QaBug } from "../qaContract";
import { QaBugCard } from "./QaBugCard";

const capture = (name: string, alt: string, patch: Partial<QaBug["images"][number]> = {}) => ({ sourcePath: `docs/qa/evidence/${name}.png`, alt, imageId: QA_IMAGE_ID, failure: null, ...patch });
const detailed = () => qaBugOf({
  details: { summary: "O rodapé cobre o botão de pagar.", reproduction: "1. Abrir o carrinho\n2. Rolar até o fim", expected: "O botão fica visível.", actual: "O botão fica escondido." },
  images: [capture("rodape", "Rodapé no celular"), capture("botao", "")],
});

async function openCard(bug: QaBug) {
  const { container } = render(<QaBugCard bug={bug} />);
  await userEvent.click(screen.getByText(bug.title));
  expect(container.querySelector("details")!.open).toBe(true);
  return container;
}

const enlarge = () => screen.getByRole("button", { name: "Ampliar captura: Rodapé no celular" });

describe("QA bug card", () => {
  it("V-11a shows the four text parts and one lazy thumbnail button per capture", async () => {
    await openCard(detailed());
    expect(screen.getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent)).toEqual(["O que aconteceu", "Como reproduzir", "Esperado", "Obtido", "Capturas"]);
    expect(within(screen.getByRole("region", { name: "Como reproduzir" })).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Abrir o carrinho", "Rolar até o fim"]);
    expect(screen.getByRole("region", { name: "Obtido" }).textContent).toContain("O botão fica escondido.");
    const buttons = screen.getAllByRole("button", { name: /^Ampliar captura: / });
    expect(buttons.map((button) => button.getAttribute("aria-label"))).toEqual(["Ampliar captura: Rodapé no celular", "Ampliar captura: Captura 2"]);
    expect(buttons.map((button) => button.querySelector("img")!.getAttribute("loading"))).toEqual(["lazy", "lazy"]);
    expect(buttons[0]!.querySelector("img")!.getAttribute("src")).toBe(`/api/qa-images/${QA_IMAGE_ID}`);
  });

  it("V-11b opens a titled dialog with the caption and returns the focus after Escape", async () => {
    await openCard(detailed());
    await userEvent.click(enlarge());
    const dialog = screen.getByRole("dialog", { name: "Rodapé cobre o botão" });
    expect(within(dialog).getByRole("img", { name: "Rodapé no celular" }).getAttribute("src")).toBe(`/api/qa-images/${QA_IMAGE_ID}`);
    expect(within(dialog).getByText("Rodapé no celular").tagName).toBe("FIGCAPTION");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(enlarge()));
  });

  it("V-11c closes the dialog with Fechar and returns the focus", async () => {
    await openCard(detailed());
    await userEvent.click(enlarge());
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(enlarge()));
  });

  it("V-11d shows the failure reason instead of the thumbnail", async () => {
    await openCard(qaBugOf({ images: [capture("rodape", "Rodapé no celular", { imageId: null, failure: "limit" })] }));
    const captures = screen.getByRole("region", { name: "Capturas" });
    expect(within(captures).getByRole("listitem").textContent).toBe("Rodapé no celular · Imagem não disponível: limite de 40 imagens por rodada");
    expect(within(captures).queryByRole("img")).toBeNull();
    expect(within(captures).queryByRole("button")).toBeNull();
  });

  it("V-11e says there are no captures and keeps HTML in the bug text escaped", async () => {
    const container = await openCard(qaBugOf({ details: { summary: "Quebrou com <script>alert(1)</script> na tela.", reproduction: null, expected: null, actual: null } }));
    expect(screen.getByText("Sem capturas.")).toBeTruthy();
    expect(screen.getByRole("region", { name: "O que aconteceu" }).textContent).toContain("<script>alert(1)</script>");
    expect(container.querySelector("script")).toBeNull();
    expect(screen.queryByRole("region", { name: "Esperado" })).toBeNull();
  });
});
