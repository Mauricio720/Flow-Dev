import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ShellSkeleton } from "./ShellSkeleton";

it("CA-07 announces the loading and stacks only the header and the content, without a side column", () => {
  const { container } = render(<ShellSkeleton />);
  const [header, content, ...others] = [...container.firstElementChild!.children];
  expect(screen.getByRole("status").textContent).toBe("Carregando a tela…");
  expect(header.getAttribute("aria-hidden")).toBe("true");
  expect(content.contains(screen.getByRole("status"))).toBe(true);
  expect(others).toEqual([]);
});
