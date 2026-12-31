import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import type { ConnectionState, Project } from "@/lib/projects/contract";
import { ACME_PRIVATE, OCTO_DOCS, deferred, pendingForever, projectFixture, stateOf, trpcFailure } from "@/test/projects";
import { ProjectShell } from "./index";
import { SIDEBAR_LIMITS_HEADING } from "./sidebarLimitsModel";

const states = vi.mocked(trpc.projects.connectionStates.query);
const DRAFT_LABEL = "Rascunho do workspace";

function shellFor(project: Project) {
  return (
    <ProjectShell project={project} section="issues" isAdmin>
      <label>{DRAFT_LABEL}<input /></label>
    </ProjectShell>
  );
}

function activeProject() {
  return screen.getByRole("group", { name: "Projeto ativo" }).textContent;
}

async function openMenu() {
  await userEvent.click(screen.getByRole("button", { name: "Abrir menu do projeto" }));
  return within(screen.getByRole("dialog", { name: "Menu do projeto" }));
}

describe("project shell navigation by role", () => {
  it("shows an administrator the work and authoring menus", async () => {
    states.mockImplementation(() => pendingForever());
    render(shellFor(projectFixture("p1", "p1", OCTO_DOCS)));
    await openMenu();
    const menus = within(screen.getByRole("navigation", { name: "Menus do projeto" }));
    expect(menus.getByRole("link", { name: "Trabalho atribuído" }).getAttribute("href")).toBe("/projects/p1/work");
    expect(menus.getByRole("link", { name: "Issues" }).getAttribute("href")).toBe("/projects/p1/issues");
    expect(menus.queryByRole("link", { name: "Projeto local" })).toBeNull();
  });

  it("hides the authoring menu from a non administrator and marks the work menu current", async () => {
    states.mockImplementation(() => pendingForever());
    render(<ProjectShell project={projectFixture("p1", "p1", OCTO_DOCS)} section="work" isAdmin={false}><p>conteúdo</p></ProjectShell>);
    await openMenu();
    const menus = within(screen.getByRole("navigation", { name: "Menus do projeto" }));
    expect(menus.queryByRole("link", { name: "Issues" })).toBeNull();
    expect(menus.getByRole("link", { name: "Trabalho atribuído" }).getAttribute("aria-current")).toBe("page");
  });

  it.each([true, false])("V-15g shows the Mapa menu and keeps Issues for administrators only when isAdmin is %s", async (isAdmin) => {
    states.mockImplementation(() => pendingForever());
    render(<ProjectShell project={projectFixture("p1", "p1", OCTO_DOCS)} section="map" isAdmin={isAdmin}><p>conteúdo</p></ProjectShell>);
    await openMenu();
    const menus = within(screen.getByRole("navigation", { name: "Menus do projeto" }));
    const link = menus.getByRole("link", { name: "Mapa" });
    expect(link.getAttribute("href")).toBe("/projects/p1/map");
    expect(link.getAttribute("aria-current")).toBe("page");
    expect(menus.queryByRole("link", { name: "Issues" }) !== null).toBe(isAdmin);
  });

  it.each([true, false])("V-11m is shown and marked current when isAdmin is %s", async (isAdmin) => {
    states.mockImplementation(() => pendingForever());
    render(<ProjectShell project={projectFixture("p1", "p1", OCTO_DOCS)} section="skill-human" isAdmin={isAdmin}><p>conteúdo</p></ProjectShell>);
    await openMenu();
    const link = within(screen.getByRole("navigation", { name: "Menus do projeto" })).getByRole("link", { name: "Skill Human" });
    expect(link.getAttribute("href")).toBe("/projects/p1/skill-human");
    expect(link.getAttribute("aria-current")).toBe("page");
  });
});

describe("project shell", () => {
  it("UT-043 shows p2 and acme/private in the header and drops the previous workspace", async () => {
    states.mockImplementation(() => pendingForever());
    const view = render(shellFor(projectFixture("p1", "p1", OCTO_DOCS)));
    await userEvent.type(screen.getByLabelText(DRAFT_LABEL), "conversa de p1");
    view.rerender(shellFor(projectFixture("p2", "p2", ACME_PRIVATE)));
    expect(screen.getByLabelText<HTMLInputElement>(DRAFT_LABEL).value).toBe("");
    await openMenu();
    expect(activeProject()).toBe("p2acme/private");
    expect(screen.queryByText("octo/docs")).toBeNull();
  });

  it("UT-004 keeps the workspace in place when the active project is selected again", async () => {
    states.mockImplementation(() => pendingForever());
    const view = render(shellFor(projectFixture("p1", "p1", ACME_PRIVATE)));
    await userEvent.type(screen.getByLabelText(DRAFT_LABEL), "conversa de p1");
    view.rerender(shellFor(projectFixture("p1", "p1", ACME_PRIVATE)));
    expect(screen.getByLabelText<HTMLInputElement>(DRAFT_LABEL).value).toBe("conversa de p1");
    expect(states).toHaveBeenCalledTimes(1);
  });

  it("UT-005 keeps p2 current when the answer for p1 arrives last", async () => {
    const answers = { p1: deferred<ConnectionState[]>(), p2: deferred<ConnectionState[]>() };
    states.mockImplementation(({ projectIds }) => answers[projectIds[0] as "p1" | "p2"].promise);
    const view = render(shellFor(projectFixture("p1", "p1", OCTO_DOCS)));
    view.rerender(shellFor(projectFixture("p2", "p2", ACME_PRIVATE)));
    await openMenu();
    answers.p2.resolve([stateOf("p2", "available")]);
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Repositório disponível"));
    await act(async () => answers.p1.reject(trpcFailure("NOT_FOUND")));
    expect(activeProject()).toBe("p2acme/private");
    expect(screen.getByRole("status").textContent).toBe("Repositório disponível");
    expect(screen.getByRole("navigation", { name: "Menus do projeto" })).toBeTruthy();
  });

  it("UT-044 hides the menus and offers the catalog when p1 answers NOT_FOUND", async () => {
    states.mockRejectedValue(trpcFailure("NOT_FOUND"));
    render(shellFor(projectFixture("p1", "p1", ACME_PRIVATE)));
    expect((await screen.findByRole("link", { name: "Voltar ao catálogo" })).getAttribute("href")).toBe("/projects");
    expect(screen.queryByRole("navigation", { name: "Menus do projeto" })).toBeNull();
    expect(screen.queryByLabelText(DRAFT_LABEL)).toBeNull();
    expect(screen.queryByText("acme/private")).toBeNull();
  });

  it("keeps the saved identity and blocks nothing else while GitHub is temporarily unavailable", async () => {
    states.mockResolvedValue([stateOf("p1", "temporarily_unavailable")]);
    render(shellFor(projectFixture("p1", "p1", ACME_PRIVATE)));
    await openMenu();
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("GitHub temporariamente indisponível"));
    expect(activeProject()).toBe("p1acme/private");
  });
});

describe("project menu drawer", () => {
  const menuButton = () => screen.getByRole("button", { name: "Abrir menu do projeto" });
  const closedMenu = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

  beforeEach(() => {
    states.mockResolvedValue([stateOf("p1", "available")]);
    render(shellFor(projectFixture("p1", "p1", OCTO_DOCS)));
  });

  it("CA-01 CA-02 CA-05 starts closed, with only the menu button in the header", () => {
    expect(within(screen.getByRole("banner")).getAllByRole("button")[0]).toBe(menuButton());
    expect(screen.queryByRole("complementary")).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Menus do projeto" })).toBeNull();
    expect(screen.queryByRole("region", { name: SIDEBAR_LIMITS_HEADING })).toBeNull();
  });

  it("CA-03 CA-04 opens with everything the sidebar had", async () => {
    const menu = await openMenu();
    expect(menu.getByRole("link", { name: "Flow Dev, catálogo de projetos" })).toBeTruthy();
    expect(activeProject()).toBe("p1octo/docs");
    expect(menu.getByRole("link", { name: "Trocar projeto" }).getAttribute("href")).toBe("/projects");
    expect(menu.getByRole("navigation", { name: "Menus do projeto" })).toBeTruthy();
    expect(menu.getByRole("region", { name: SIDEBAR_LIMITS_HEADING })).toBeTruthy();
    await waitFor(() => expect(menu.getByRole("status").textContent).toBe("Repositório disponível"));
  });

  it("CA-05 closes when the link of the current screen is chosen", async () => {
    const menu = await openMenu();
    await userEvent.click(menu.getByRole("link", { name: "Issues" }));
    await closedMenu();
  });

  it("CA-05 stays open on a click outside the links and closes by its button", async () => {
    const menu = await openMenu();
    await userEvent.click(menu.getByRole("group", { name: "Projeto ativo" }));
    expect(screen.getByRole("dialog", { name: "Menu do projeto" })).toBeTruthy();
    await userEvent.click(menu.getByRole("button", { name: "Fechar menu do projeto" }));
    await closedMenu();
  });

  it("CA-05 closes on a click over the backdrop", async () => {
    await openMenu();
    await userEvent.click(document.querySelector("[data-slot=sheet-overlay]")!);
    await closedMenu();
  });

  it("CA-06 opens with Enter, keeps the focus inside and gives it back after Escape", async () => {
    menuButton().focus();
    await userEvent.keyboard("{Enter}");
    const dialog = screen.getByRole("dialog", { name: "Menu do projeto" });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await userEvent.tab({ shift: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard("{Escape}");
    await closedMenu();
    expect(document.activeElement).toBe(menuButton());
  });
});
