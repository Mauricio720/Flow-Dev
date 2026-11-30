import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { qaContentOf, qaCycleOf, qaOf, qaPlanOf } from "@/test/qa";
import { taskApi } from "@/test/taskApi";
import { terminalRejection } from "@/test/terminal";
import { AGENTS, OPUS_MAX } from "@/test/terminal";
import { SONNET_HIGH } from "@/test/review";
import type { QaCycleView, QaGetView, QaState } from "../qaContract";
import { buttonNames, mountQa, qaSessionOf, serveQa } from "@/test/qaStage";
import { QaStartForm } from "./QaStartForm";

const STARTED = { kind: "started" } as const;
const startButton = () => screen.getByRole("button", { name: "Iniciar QA" }) as HTMLButtonElement;

function selectedChoice(groupName: string) {
  const group = screen.getByRole("group", { name: groupName });
  const text = (label: string) => (within(group).getByLabelText(label) as HTMLSelectElement).selectedOptions[0]!.text;
  return [text("Agente"), text("Modelo"), text("Esforço")];
}

const closed = (reason: NonNullable<QaGetView["gate"]["reason"]>) => qaOf(null, { gate: { open: false, reason } });

describe("QaStartForm", () => {
  it("V-10e offers QA and Execução with the backend defaults and starts with the chosen values", async () => {
    const onStart = vi.fn().mockResolvedValue(STARTED);
    render(<QaStartForm view={qaOf(null, { defaults: { qa: SONNET_HIGH, executor: OPUS_MAX } })} agents={AGENTS} onStart={onStart} />);
    expect(selectedChoice("QA")).toEqual(["Claude Code", "Sonnet", "Alto"]);
    expect(selectedChoice("Execução")).toEqual(["Claude Code", "Opus", "Máximo"]);
    await userEvent.selectOptions(within(screen.getByRole("group", { name: "Execução" })).getByLabelText("Modelo"), "Sonnet");
    await userEvent.click(startButton());
    expect(onStart).toHaveBeenCalledWith({ qa: SONNET_HIGH, executor: { agent: "claude", model: "sonnet", effort: "max" }, confirmOpenSessions: false });
  });

  it.each([
    ["review_not_approved", "Libera quando a revisão estiver aprovada."],
    ["review_active", "Há uma revisão em andamento neste trabalho."],
  ] as const)("V-10e blocks the start with the exact text when the gate says %s", (reason, text) => {
    render(<QaStartForm view={closed(reason)} agents={AGENTS} onStart={vi.fn()} />);
    expect(screen.getByText(text)).toBeTruthy();
    expect(startButton().disabled).toBe(true);
  });

  it("V-10e shows the fixed choices of the running cycle without any form", async () => {
    serveQa(qaCycleOf({ qa: SONNET_HIGH, executor: OPUS_MAX }));
    mountQa();
    await screen.findByText("QA:");
    expect(screen.queryByRole("button", { name: "Iniciar QA" })).toBeNull();
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.getByText("QA:").nextElementSibling?.textContent).toBe("Claude Code · Sonnet · Alto");
    expect(screen.getByText("Execução:").nextElementSibling?.textContent).toBe("Claude Code · Opus · Máximo");
  });

  it("V-10e asks to confirm with the backend count and repeats the start with confirmOpenSessions", async () => {
    const onStart = vi.fn().mockResolvedValueOnce({ kind: "sessions_open", count: 3 }).mockResolvedValue(STARTED);
    render(<QaStartForm view={qaOf(null)} agents={AGENTS} onStart={onStart} />);
    await userEvent.click(startButton());
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading").textContent).toBe("Há 3 sessões abertas neste trabalho. O QA pode ver mudanças que elas ainda estão fazendo. Iniciar mesmo assim?");
    await userEvent.click(within(dialog).getByRole("button", { name: "Iniciar mesmo assim" }));
    expect(onStart).toHaveBeenNthCalledWith(2, expect.objectContaining({ confirmOpenSessions: true }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("V-10e cancels the confirmation without starting and shows a refusal text", async () => {
    const onStart = vi.fn().mockResolvedValueOnce({ kind: "sessions_open", count: 1 }).mockResolvedValue({ kind: "failed", message: "Há um QA em andamento neste trabalho." });
    render(<QaStartForm view={qaOf(null)} agents={AGENTS} onStart={onStart} />);
    await userEvent.click(startButton());
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Cancelar" }));
    expect(onStart).toHaveBeenCalledTimes(1);
    await userEvent.click(startButton());
    expect((await screen.findByRole("alert")).textContent).toBe("Há um QA em andamento neste trabalho.");
  });
});

const qaApi = taskApi.qa;
const ACTIVE_CHOICE = "Claude Code · Opus · Máximo";

beforeEach(() => {
  qaApi.get.query.mockReset();
  qaApi.request.mutate.mockReset();
  qaApi.content.query.mockReset().mockResolvedValue(qaContentOf("# Relatório"));
  qaApi.plan.query.mockReset().mockResolvedValue(qaPlanOf());
  taskApi.session.timeline.query.mockReset().mockResolvedValue({ events: [], nextCursor: null } as never);
});

describe("QaControls states", () => {
  it.each([
    [{ state: "reviewing", stepRole: "qa_plan" }, `Rodada 1 · Planejando com ${ACTIVE_CHOICE}`, ["Parar QA"]],
    [{ state: "reviewing", stepRole: "qa" }, `Rodada 1 · Testando com ${ACTIVE_CHOICE}`, ["Parar QA"]],
    [{ state: "executing", stepRole: "execute", round: 2 }, `Rodada 2 · Executando com ${ACTIVE_CHOICE}`, ["Parar QA"]],
    [{ state: "caveats", round: 2 }, "Aprovado com ressalvas na rodada 2. Aceite as ressalvas ou peça mais uma correção.", ["Aceitar ressalvas", "Pedir correção"]],
    [{ state: "failed", round: 2, failure: "A sessão de QA terminou sem atualizar docs/specs/login/qa/etapa.md." }, "Parado por falha na rodada 2: A sessão de QA terminou sem atualizar docs/specs/login/qa/etapa.md.", ["Tentar de novo", "Encerrar QA"]],
    [{ state: "approved", round: 2 }, "Aprovado na rodada 2", []],
    [{ state: "accepted", round: 2 }, "Ressalvas aceitas na rodada 2", []],
    [{ state: "stopped", round: 2, stopReason: null }, "Parado por você na rodada 2", []],
    [{ state: "stopped", round: 2, stopReason: "Você não opera mais este trabalho." }, "Parado na rodada 2: Você não opera mais este trabalho.", []],
  ] as [Partial<QaCycleView>, string, string[]][])("V-10f shows the exact status and only the actions of %j", async (patch, headline, buttons) => {
    serveQa(qaCycleOf(patch));
    mountQa();
    expect((await screen.findByText(headline)).tagName).toBe("P");
    const start = ["approved", "accepted", "stopped"].includes(patch.state as QaState) ? ["Iniciar QA"] : [];
    expect(buttonNames()).toEqual([...buttons, ...start]);
  });

  it("V-10f waits for the answer of a pending question and for the operator when reading", async () => {
    serveQa(qaCycleOf({ needsAnswer: true }));
    const { unmount } = mountQa();
    expect(await screen.findByText("Rodada 1 · Aguardando sua resposta na conversa")).toBeTruthy();
    unmount();
    mountQa([], true);
    expect(await screen.findByText("Rodada 1 · Aguardando a pessoa operadora")).toBeTruthy();
  });

  it("V-10f asks before stopping, then sends the stop with the cycle revision", async () => {
    serveQa(qaCycleOf({ revision: 4 }));
    qaApi.request.mutate.mockResolvedValue({ ok: true });
    mountQa();
    await userEvent.click(await screen.findByRole("button", { name: "Parar QA" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading").textContent).toBe("As duas sessões do ciclo serão encerradas. O que elas já mudaram no checkout continua lá. Parar o QA?");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(qaApi.request.mutate).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Parar QA" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Parar o QA" }));
    expect(qaApi.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ cycleId: qaCycleOf().id, revision: 4, action: "stop" }));
  });

  it("V-10f ends a failed cycle without a confirmation", async () => {
    serveQa(qaCycleOf({ state: "failed", failure: "x" }));
    qaApi.request.mutate.mockResolvedValue({ ok: true });
    mountQa();
    await userEvent.click(await screen.findByRole("button", { name: "Encerrar QA" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(qaApi.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ action: "stop" }));
  });

  it("V-10f shows Aplicando… and no buttons while a request is pending", async () => {
    serveQa(qaCycleOf({ pending: true }));
    mountQa();
    expect(await screen.findByText("Aplicando…")).toBeTruthy();
    expect(buttonNames()).toEqual([]);
  });

  it("V-10f shows the current state with the exact conflict text after qa_cycle_changed", async () => {
    serveQa(qaCycleOf());
    qaApi.request.mutate.mockImplementation(async () => {
      serveQa(qaCycleOf({ state: "stopped", stopReason: null }));
      throw terminalRejection("qa_cycle_changed", "O QA mudou. Veja o estado atual.", "CONFLICT");
    });
    mountQa();
    await userEvent.click(await screen.findByRole("button", { name: "Parar QA" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Parar o QA" }));
    expect((await screen.findByRole("alert")).textContent).toBe("O QA mudou. Veja o estado atual.");
    expect(await screen.findByText("Parado por você na rodada 1")).toBeTruthy();
  });
});

describe("QaControls reading member", () => {
  it("V-10g shows O QA ainda não começou. and no controls without a cycle", async () => {
    serveQa(null);
    mountQa([], true);
    expect(await screen.findByText("O QA ainda não começou.")).toBeTruthy();
    expect(buttonNames()).toEqual([]);
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("V-10g keeps every mutation control away from a member in each state", async () => {
    serveQa(qaCycleOf({ state: "caveats", round: 2 }));
    mountQa([], true);
    await screen.findByText(/Aprovado com ressalvas na rodada 2/);
    expect(buttonNames()).toEqual([]);
  });

  it("V-10g offers the conversation only when the session exists, with the waiting label for readers", async () => {
    serveQa(qaCycleOf({ sessions: { qa: qaSessionOf().id, execute: null } }));
    const { unmount } = mountQa([], true);
    await screen.findByText(/Planejando com/);
    expect(buttonNames()).toEqual([]);
    unmount();
    mountQa([qaSessionOf({ status: "asking" })], true);
    expect((await screen.findByRole("button", { name: /Ver terminal/ })).textContent).toContain("Aguardando a pessoa operadora");
  });
});
