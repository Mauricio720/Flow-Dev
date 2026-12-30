import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { baseCheckOf, stageOf } from "@/test/publication";
import { mountPublication } from "@/test/publicationStage";
import { regressionCycleOf, regressionOf } from "@/test/regression";
import { taskApi } from "@/test/taskApi";
import { AGENTS } from "@/test/terminal";
import { BaseCheckNotice } from "./BaseCheckNotice";

const start = vi.fn(async () => ({ kind: "started" as const }));
const RERUN_LABEL = "Rodar a Regressão de novo";
const approved = () => ({ view: regressionOf(regressionCycleOf({ state: "approved" })), agents: AGENTS, start });

beforeEach(() => {
  start.mockClear();
  taskApi.review.get.query.mockResolvedValue({ agents: AGENTS } as never);
});

describe("conferência da base na Publicação", () => {
  it("V-11e: a recusa lista o arquivo e Rodar a Regressão de novo abre o diálogo de início", async () => {
    render(<BaseCheckNotice check={baseCheckOf()} rerun={approved()} />);
    expect(screen.getByRole("heading", { name: "A base development conflita com o trabalho" })).toBeTruthy();
    expect(screen.getByRole("listitem").textContent).toBe("src/a.ts");
    await userEvent.click(screen.getByRole("button", { name: RERUN_LABEL }));
    const dialog = screen.getByRole("dialog", { name: "Rodar de novo" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Rodar de novo" }));
    expect(start).toHaveBeenCalledOnce();
  });

  it("V-11f: base não conferida mostra o motivo e Publicar continua disponível", async () => {
    await mountPublication(stageOf({ baseCheck: baseCheckOf({ result: "unavailable", baseSha: null, files: [] }) }));
    expect(screen.getByText("Não foi possível conferir a base. Tente de novo.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Publicar" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("V-11j: o leitor vê o arquivo em conflito sem ações", async () => {
    await mountPublication(stageOf({ baseCheck: baseCheckOf() }), true);
    expect(screen.getByText("src/a.ts")).toBeTruthy();
    expect(screen.queryByRole("button", { name: RERUN_LABEL })).toBeNull();
    expect(screen.queryByRole("button", { name: "Publicar" })).toBeNull();
  });

  it("V-11k: a ação é alcançável por teclado e o foco volta a ela ao fechar o diálogo", async () => {
    render(<BaseCheckNotice check={baseCheckOf()} rerun={approved()} />);
    await userEvent.tab();
    const button = screen.getByRole("button", { name: RERUN_LABEL });
    expect(document.activeElement).toBe(button);
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(button));
  });

  it("não oferece outra rodada enquanto uma já está em andamento", () => {
    render(<BaseCheckNotice check={baseCheckOf()} rerun={{ ...approved(), view: regressionOf(regressionCycleOf({ state: "reviewing" })) }} />);
    expect(screen.queryByRole("button", { name: RERUN_LABEL })).toBeNull();
  });
});
