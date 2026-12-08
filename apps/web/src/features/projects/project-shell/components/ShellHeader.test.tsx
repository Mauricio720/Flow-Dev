import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { OCTO_DOCS, projectFixture } from "@/test/projects";
import { ShellHeader } from "./ShellHeader";

describe("ShellHeader on a narrow viewport", () => {
  it("keeps the project breadcrumb visible and gives the header actions compact accessible labels", () => {
    render(<ShellHeader project={projectFixture("p1", "Projeto Exemplo", OCTO_DOCS)} section="issues" drawer={<button>Menu</button>} />);
    const breadcrumb = screen.getByRole("link", { name: "Projeto Exemplo" });
    expect(breadcrumb.parentElement?.className).not.toContain("hidden");
    expect(screen.getByRole("navigation", { name: "Trilha" }).className).toContain("basis-full");
    expect(screen.getByRole("link", { name: "Contas de IA" }).querySelector("svg")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Notificações" }).querySelector("svg")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Notificações, 0 não lidas" }).querySelector("svg")).not.toBeNull();
  });
});
