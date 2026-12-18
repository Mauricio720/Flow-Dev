import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { codexSessionOf, sessionOf } from "@/test/execution";
import { SESSION_SCOPE, SWITCH_ID, routeSwitchOf, timelineOf } from "@/test/session";
import { AGENTS, preflightOf } from "@/test/terminal";
import type { ExecutionSession } from "../executionContract";
import type { AgentOption } from "../terminalContract";
import { SessionConversation } from "./SessionConversation";

const timeline = vi.mocked(trpc.tasks.session.timeline.query);
const preflight = vi.mocked(trpc.tasks.terminal.preflight.query);
const decideRouteSwitch = vi.mocked(trpc.tasks.session.decideRouteSwitch.mutate);
const CONFIRM = { name: "Trocar para execução direta" };
const REQUEST_KEY = expect.stringMatching(/^[0-9a-f-]{36}$/);
const CODEX: AgentOption = { agent: "codex", available: true, reason: null, models: ["gpt-6.1", "gpt-6.1-sol"], efforts: ["medium", "high"], modelOptions: [
  { id: "gpt-6.1", label: "GPT-6.1", isDefault: false, efforts: ["medium"], defaultEffort: "medium" },
  { id: "gpt-6.1-sol", label: "GPT-6.1 Sol", isDefault: true, efforts: ["medium", "high"], defaultEffort: "medium" },
] };
const OUT_OF_CATALOG = "O modelo gpt-5.9 não está mais disponível no Codex. Troque o modelo da sessão.";

function openConversation(session: ExecutionSession, agents: AgentOption[]) {
  timeline.mockResolvedValue(timelineOf({ entries: [routeSwitchOf()] }));
  preflight.mockResolvedValue(preflightOf({ agents }));
  render(<SessionConversation scope={SESSION_SCOPE} session={session} reader={false} />);
}

const selectNamed = (name: string) => screen.getByLabelText(name) as HTMLSelectElement;

describe("SessionConversation route switch choice", () => {
  it("V-12f shows the fixed agent with the session model and effort selected, then confirms with the new choice", async () => {
    openConversation(sessionOf({ runtime: "flow_dev", model: "opus", effort: "max" }), AGENTS);
    const card = await screen.findByRole("region", { name: "Proposta de troca de rota" });
    await within(card).findByLabelText("Modelo");
    expect(selectNamed("Modelo").value).toBe("opus");
    expect(selectNamed("Esforço").value).toBe("max");
    expect(within(card).getByText("Claude Code")).toBeTruthy();
    expect(within(card).queryByRole("radio", { name: "Claude Code" })).toBeNull();
    expect(within(card).queryByRole("combobox", { name: "Agente" })).toBeNull();
    await userEvent.selectOptions(selectNamed("Modelo"), "sonnet");
    await userEvent.selectOptions(selectNamed("Esforço"), "high");
    await userEvent.click(within(card).getByRole("button", CONFIRM));
    expect(decideRouteSwitch).toHaveBeenCalledWith({ ...SESSION_SCOPE, proposalId: SWITCH_ID, decision: "confirm", choice: { model: "sonnet", effort: "high" }, reviewer: { mode: "same" }, requestKey: REQUEST_KEY });
  });

  it("V-12g warns about a Codex model that left the catalog and lets the owner pick a valid one before confirming", async () => {
    openConversation(codexSessionOf({ model: "gpt-5.9", effort: "high" }), [AGENTS[0]!, CODEX]);
    expect((await screen.findByRole("alert")).textContent).toBe(OUT_OF_CATALOG);
    await userEvent.selectOptions(selectNamed("Modelo"), "gpt-6.1-sol");
    await userEvent.selectOptions(selectNamed("Esforço"), "high");
    expect(screen.queryByRole("alert")).toBeNull();
    await userEvent.click(screen.getByRole("button", CONFIRM));
    expect(decideRouteSwitch).toHaveBeenCalledWith(expect.objectContaining({ decision: "confirm", choice: { model: "gpt-6.1-sol", effort: "high" } }));
  });

  it("V-12g keeps the card pending with the error and an editable choice when the server refuses the model", async () => {
    decideRouteSwitch.mockRejectedValue(Object.assign(new Error(OUT_OF_CATALOG), { data: { code: "PRECONDITION_FAILED", reason: "model_unavailable" } }));
    openConversation(codexSessionOf({ model: "gpt-6.1", effort: "medium" }), [AGENTS[0]!, CODEX]);
    await userEvent.click(await screen.findByRole("button", CONFIRM));
    expect((await screen.findByRole("alert")).textContent).toBe(OUT_OF_CATALOG);
    expect(screen.getByRole("button", CONFIRM)).toBeTruthy();
    expect(selectNamed("Modelo").disabled).toBe(false);
    await userEvent.selectOptions(selectNamed("Modelo"), "gpt-6.1-sol");
    expect(selectNamed("Modelo").value).toBe("gpt-6.1-sol");
  });

  it("V-12g declines without sending a choice", async () => {
    openConversation(sessionOf({ runtime: "flow_dev", model: "opus", effort: "max" }), AGENTS);
    await screen.findByLabelText("Modelo");
    await userEvent.selectOptions(selectNamed("Modelo"), "sonnet");
    await userEvent.click(screen.getByRole("button", { name: "Continuar com a spec" }));
    expect(decideRouteSwitch).toHaveBeenCalledWith({ ...SESSION_SCOPE, proposalId: SWITCH_ID, decision: "decline", requestKey: REQUEST_KEY });
  });
});
