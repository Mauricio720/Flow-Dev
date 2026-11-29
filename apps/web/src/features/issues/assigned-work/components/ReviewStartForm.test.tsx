import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { reviewOf, SONNET_HIGH } from "@/test/review";
import { OPUS_MAX } from "@/test/terminal";
import { ReviewStartForm } from "./ReviewStartForm";

const STARTED = { kind: "started" } as const;
const NO_TYPES = { default: OPUS_MAX, byType: [] };
const SONNET_LOW = { agent: "claude", model: "sonnet", effort: "low" } as const;

async function chooseOwn(type: string) {
  const row = screen.getByRole("group", { name: type });
  await userEvent.click(within(row).getByRole("checkbox", { name: "Seguir o padrão" }));
  return row;
}

function selectedChoice(groupName: string) {
  const group = screen.getByRole("group", { name: groupName });
  const text = (label: string) => (within(group).getByLabelText(label) as HTMLSelectElement).selectedOptions[0]!.text;
  return [text("Agente"), text("Modelo"), text("Esforço")];
}

describe("ReviewStartForm", () => {
  it("V-11a offers Review and Correções · Padrão in Claude Code · Opus · Máximo with Iniciar revisão enabled", () => {
    render(<ReviewStartForm view={reviewOf(null)} onStart={vi.fn()} />);
    expect(selectedChoice("Revisão")).toEqual(["Claude Code", "Opus", "Máximo"]);
    expect(within(screen.getByRole("group", { name: "Correções" })).getByRole("group", { name: "Padrão" })).toBeDefined();
    expect(selectedChoice("Padrão")).toEqual(["Claude Code", "Opus", "Máximo"]);
    expect(screen.queryByRole("group", { name: "Execução" })).toBeNull();
    expect(screen.getByRole("button", { name: "Escolher por tipo" }).getAttribute("aria-expanded")).toBe("false");
    expect((screen.getByRole("button", { name: "Iniciar revisão" }) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.queryByRole("button", { name: "Revisar mesmo assim" })).toBeNull();
  });

  it("V-11h fills Review with the defaults of the last cycle", () => {
    const view = reviewOf(null, { defaults: { reviewer: SONNET_HIGH, fixes: { default: OPUS_MAX, byType: [] } } });
    render(<ReviewStartForm view={view} onStart={vi.fn()} />);
    expect(selectedChoice("Revisão")).toEqual(["Claude Code", "Sonnet", "Alto"]);
    expect(selectedChoice("Padrão")).toEqual(["Claude Code", "Opus", "Máximo"]);
  });

  it("V-11h disables the start with 5 of 7 tasks and offers Revisar mesmo assim", () => {
    render(<ReviewStartForm view={reviewOf(null, { tasks: { total: 7, completed: 5 } })} onStart={vi.fn()} />);
    expect(screen.getByText("Faltam 2 de 7 tarefas")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Iniciar revisão" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Revisar mesmo assim" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("V-11b confirms the partial review and starts with partial true", async () => {
    const onStart = vi.fn().mockResolvedValue(STARTED);
    render(<ReviewStartForm view={reviewOf(null, { tasks: { total: 7, completed: 5 } })} onStart={onStart} />);
    await userEvent.click(screen.getByRole("button", { name: "Revisar mesmo assim" }));
    const dialog = screen.getByRole("dialog", { name: "Faltam 2 de 7 tarefas. A revisão sai marcada como parcial e vale só para o que já foi feito. Revisar mesmo assim?" });
    expect(onStart).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Revisar mesmo assim" }));
    expect(onStart).toHaveBeenCalledWith({ reviewer: OPUS_MAX, fixes: NO_TYPES, partial: true, allowOpenSessions: false });
  });

  it("V-11b asks again about open sessions and resends with allowOpenSessions true", async () => {
    const onStart = vi.fn().mockResolvedValueOnce({ kind: "sessions_open", count: 2 }).mockResolvedValueOnce(STARTED);
    render(<ReviewStartForm view={reviewOf(null)} onStart={onStart} />);
    await userEvent.click(screen.getByRole("button", { name: "Iniciar revisão" }));
    const dialog = await screen.findByRole("dialog", { name: "Há 2 sessões abertas neste trabalho. A revisão pode ver mudanças que elas ainda estão fazendo. Iniciar mesmo assim?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Iniciar mesmo assim" }));
    expect(onStart).toHaveBeenNthCalledWith(1, { reviewer: OPUS_MAX, fixes: NO_TYPES, partial: false, allowOpenSessions: false });
    expect(onStart).toHaveBeenNthCalledWith(2, { reviewer: OPUS_MAX, fixes: NO_TYPES, partial: false, allowOpenSessions: true });
  });

  it("shows the refusal message when the start fails", async () => {
    const onStart = vi.fn().mockResolvedValue({ kind: "failed", message: "Já existe uma revisão em andamento neste trabalho." });
    render(<ReviewStartForm view={reviewOf(null)} onStart={onStart} />);
    await userEvent.click(screen.getByRole("button", { name: "Iniciar revisão" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Já existe uma revisão em andamento neste trabalho.");
  });

  it("V-11d starts with the default and the own choices of backend and refactor, without executor", async () => {
    const onStart = vi.fn().mockResolvedValue(STARTED);
    render(<ReviewStartForm view={reviewOf(null)} onStart={onStart} />);
    await userEvent.click(screen.getByRole("button", { name: "Escolher por tipo" }));
    await chooseOwn("refactor");
    const refactor = screen.getByRole("group", { name: "refactor" });
    await userEvent.selectOptions(within(refactor).getByLabelText("Modelo"), "sonnet");
    await userEvent.selectOptions(within(refactor).getByLabelText("Esforço"), "low");
    await chooseOwn("backend");
    await userEvent.click(screen.getByRole("button", { name: "Iniciar revisão" }));
    expect(onStart).toHaveBeenCalledWith({ reviewer: OPUS_MAX, fixes: { default: OPUS_MAX, byType: [{ type: "backend", choice: OPUS_MAX }, { type: "refactor", choice: SONNET_LOW }] }, partial: false, allowOpenSessions: false });
    expect(onStart.mock.calls[0]![0]).not.toHaveProperty("executor");
  });

  it("V-11e shows the unavailability on the row of the refused type", async () => {
    const message = "O catálogo do Codex ainda não foi publicado. (test)";
    const onStart = vi.fn().mockResolvedValue({ kind: "failed", message, type: "test" });
    render(<ReviewStartForm view={reviewOf(null, { defaults: { reviewer: OPUS_MAX, fixes: { default: OPUS_MAX, byType: [{ type: "test", choice: SONNET_LOW }] } } })} onStart={onStart} />);
    await userEvent.click(screen.getByRole("button", { name: "Iniciar revisão" }));
    const row = await screen.findByRole("group", { name: "test" });
    expect(within(row).getByRole("alert").textContent).toBe(message);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });
});
