import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LoginScreen } from "./index";

describe("LoginScreen notification confirmation return", () => {
  it("explains that sign-in is required when opening a confirmation link", () => {
    render(<LoginScreen error="confirmacao_email" destination="/settings/notifications" />);
    expect(screen.getByRole("alert").textContent).toBe("Entre com o GitHub para confirmar este endereço de e-mail.");
  });
});
