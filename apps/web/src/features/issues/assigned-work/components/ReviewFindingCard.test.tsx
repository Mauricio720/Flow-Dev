import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { findingOf } from "@/test/review";
import { ReviewFindingCard } from "./ReviewFindingCard";

const detailsOf = () => document.querySelector("details")!;

describe("Review finding card", () => {
  it("CA-03 starts collapsed with id, severity and title, and opens to where, problem and fix", async () => {
    render(<ReviewFindingCard finding={findingOf("B-1", "blocking", { title: "Login sem validação", where: "- `login.ts:12`\n- `auth.ts:3`", problem: "Aceita senha vazia.", fix: "Recusar senha vazia." })} />);
    const summary = detailsOf().querySelector("summary")!;
    expect(detailsOf().open).toBe(false);
    expect(summary.textContent).toBe("B-1BloqueanteLogin sem validação");
    await userEvent.click(within(summary).getByText("Login sem validação"));
    expect(detailsOf().open).toBe(true);
    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(["Onde", "Problema", "Correção esperada"]);
    expect(within(screen.getAllByRole("definition")[0]!).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["login.ts:12", "auth.ts:3"]);
    expect(screen.getByText("Recusar senha vazia.")).toBeTruthy();
  });

  it("CA-03 CA-07 shows only the parts the finding has", async () => {
    render(<ReviewFindingCard finding={findingOf("M-1", "minor", { problem: "Nome pouco claro." })} />);
    await userEvent.click(screen.getByText("Achado M-1"));
    expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(["Problema"]);
    expect(screen.queryByText("Onde")).toBeNull();
    expect(screen.queryByText("Correção esperada")).toBeNull();
  });
});
