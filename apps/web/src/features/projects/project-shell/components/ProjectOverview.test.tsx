import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import type { ConnectionKind } from "@/lib/projects/contract";
import { CART_PROJECT, summaryOf } from "@/test/tasks";
import { ProjectConnectionContext } from "../projectConnection";
import { ProjectOverview } from "./ProjectOverview";

const repositoryContext = vi.mocked(trpc.projects.repositoryContext.query);
const RECENT = { kind: "ready" as const, items: [summaryOf({ id: "t1", title: "Já publicada", status: "published" }), summaryOf({ id: "t2", title: "Draft para revisar", status: "draft_ready" })] };

function headingsFor(kind: ConnectionKind) {
  repositoryContext.mockRejectedValue(new Error("offline"));
  render(
    <ProjectConnectionContext value={{ kind, recheck: vi.fn() }}>
      <ProjectOverview project={CART_PROJECT} notice={null} recent={RECENT} isAdmin />
    </ProjectConnectionContext>,
  );
  return screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
}

describe("ProjectOverview order", () => {
  it("shows the repository first when it needs an action from the person", () => {
    expect(headingsFor("authorization_needed")).toEqual(["Repositório do projeto", "Intenções recentes", "Agente"]);
    expect(screen.getByRole("button", { name: "Autorizar repositórios no GitHub" })).toBeDefined();
  });

  it("leaves the repository after the intents when nothing is pending, with the draft to review first", () => {
    expect(headingsFor("available")).toEqual(["Intenções recentes", "Agente", "Repositório do projeto"]);
    const [first] = screen.getAllByRole("listitem");
    expect(first.textContent).toContain("Draft para revisar");
  });
});
