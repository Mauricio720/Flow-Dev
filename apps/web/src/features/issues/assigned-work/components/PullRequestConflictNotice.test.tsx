import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { baseCheckOf, openedOf, stageOf } from "@/test/publication";
import { mountPublication } from "@/test/publicationStage";
import { BaseIntegrationSummary } from "./BaseIntegrationSummary";
import { integrationOf } from "@/test/regression";

const OTHER = { number: 90, title: "Muda o <b>limite</b>", files: ["src/limit.ts"] };
const clean = { result: "current" as const, files: [], blocking: false };
const publish = () => screen.getByRole("button", { name: "Publicar" }) as HTMLButtonElement;

describe("avisos que não bloqueiam", () => {
  it("V-11g: mostra número, título literal e arquivo do PR em conflito, com Publicar disponível", async () => {
    await mountPublication(stageOf({ baseCheck: baseCheckOf({ ...clean, pullRequests: [OTHER] }) }));
    expect(screen.getByText("PR #90: Muda o <b>limite</b>")).toBeTruthy();
    expect(screen.getByText("src/limit.ts")).toBeTruthy();
    expect(publish().disabled).toBe(false);
  });

  it("V-11h: diz que os outros PRs não foram conferidos, sem bloquear", async () => {
    await mountPublication(stageOf({ baseCheck: baseCheckOf({ ...clean, pullRequests: null }) }));
    expect(screen.getByText("Os outros PRs abertos não foram conferidos.")).toBeTruthy();
    expect(publish().disabled).toBe(false);
  });

  it("V-11i: trabalho sem worktree vê os arquivos como aviso, sem recusa", async () => {
    await mountPublication(stageOf({ worktree: null, baseCheck: baseCheckOf({ blocking: false }) }));
    expect(screen.getByRole("heading", { name: "A base development conflita com o trabalho" })).toBeTruthy();
    expect(screen.getByText("src/a.ts")).toBeTruthy();
    expect(screen.getByText("É só um aviso: a publicação segue.")).toBeTruthy();
    expect(screen.queryByText("Nada foi publicado.")).toBeNull();
    expect(publish().disabled).toBe(false);
  });

  it("V-11l: a publicação concluída avisa que o PR abriu em conflito, com os arquivos", async () => {
    await mountPublication(stageOf({ latest: openedOf(), baseCheck: baseCheckOf({ moment: "opened", blocking: false }) }));
    expect(screen.getByRole("heading", { name: "O PR abriu em conflito com a base development" })).toBeTruthy();
    expect(screen.getByText("src/a.ts")).toBeTruthy();
    expect(screen.getByRole("link", { name: "PR #57" })).toBeTruthy();
  });

  it("mostra os PRs em conflito também na integração da rodada", () => {
    render(<BaseIntegrationSummary integration={integrationOf({ pullRequests: [OTHER] })} />);
    expect(screen.getByText("PR #90: Muda o <b>limite</b>")).toBeTruthy();
  });
});
