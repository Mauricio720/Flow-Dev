import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LoginScreen } from "./index";

describe("LoginScreen notification confirmation return", () => {
  it("explains that sign-in is required when opening a confirmation link", () => {
    render(<LoginScreen error="confirmacao_email" destination="/settings/notifications" />);
    expect(screen.getByRole("alert").textContent).toBe("Entre com o GitHub para confirmar este endereço de e-mail.");
  });

  it("CA-20 groups the error, the access button and what is requested before the permissions", () => {
    render(<LoginScreen error="sessao_expirada" />);
    const texts = [screen.getByRole("alert"), screen.getByRole("button", { name: "Continuar com GitHub" }), screen.getByText("O Flow Dev solicita somente sua identidade do GitHub."), screen.getByRole("heading", { level: 2 }), ...screen.getAllByRole("listitem")];
    for (const [index, element] of texts.slice(1).entries()) expect(texts[index]!.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("CA-20 shows no error block without an error", () => {
    render(<LoginScreen />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("button", { name: "Continuar com GitHub" })).toBeDefined();
  });
});
