import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { automationConfigOf } from "@/test/automation";
import { AGENTS, OPUS_MAX } from "@/test/terminal";
import type { AutomationOutcome } from "../automationContract";
import { AutomationForm, type AutomationFormProps } from "./AutomationForm";

const SONNET = { agent: "claude", model: "sonnet", effort: "high" } as const;

function mount(patch: Partial<AutomationFormProps> = {}, outcome: AutomationOutcome = { kind: "done" }) {
  const onSubmit = vi.fn(async () => outcome);
  const onClose = vi.fn();
  const onShowPlan = vi.fn();
  render(<AutomationForm route="plan" defaults={automationConfigOf()} lockedStages={[]} agents={AGENTS} planModels={{ choices: [OPUS_MAX, SONNET], onShowPlan }} submitLabel="Ligar automação" onSubmit={onSubmit} onClose={onClose} {...patch} />);
  return { onSubmit, onClose, onShowPlan };
}

const stage = (name: string) => within(screen.getByRole("group", { name }));
const submit = () => userEvent.click(screen.getByRole("button", { name: "Ligar automação" }));
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;
const setLimit = async (value: string) => {
  await userEvent.clear(field("Máximo de rodadas por etapa"));
  await userEvent.type(field("Máximo de rodadas por etapa"), value);
};

describe("AutomationForm", () => {
  it("V-12g shows the plan models and sends the exact configuration with the defaults", async () => {
    const { onSubmit, onShowPlan, onClose } = mount();
    const sessions = within(screen.getByRole("list", { name: "Sessões do plano" })).getAllByRole("listitem");
    expect(sessions.map((item) => item.textContent)).toEqual(["Sessão 1 · Claude Code · Opus · Máximo", "Sessão 2 · Claude Code · Sonnet · Alto"]);
    await userEvent.click(screen.getByRole("button", { name: "Ver o plano" }));
    expect(onShowPlan).toHaveBeenCalledOnce();
    expect(field("Rodar o QA").checked).toBe(false);
    expect(field("Branch base").value).toBe("main");
    expect(field("Máximo de rodadas por etapa").value).toBe("3");
    expect(field("Aceitar ressalvas sozinha").checked).toBe(false);
    expect(stage("QA").queryByText("Quem testa")).toBeNull();
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({ roundLimit: 3, acceptCaveats: false, review: { reviewer: OPUS_MAX, fixes: { default: OPUS_MAX, byType: [] } }, qa: null, regression: { runner: OPUS_MAX, executor: OPUS_MAX }, publication: { choice: OPUS_MAX, baseBranch: "main" } });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("V-12g turns the QA fields on and sends them", async () => {
    const { onSubmit } = mount();
    await userEvent.click(field("Rodar o QA"));
    expect(stage("QA").getByText("Quem testa")).toBeTruthy();
    await userEvent.click(field("Aceitar ressalvas sozinha"));
    await submit();
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ qa: { qa: OPUS_MAX, executor: OPUS_MAX }, acceptCaveats: true }));
  });

  it("V-12h hides the review and shows the session reviewer on the direct route", async () => {
    const { onSubmit } = mount({ route: "direct", planModels: null, reviewer: { mode: "other", ...SONNET } });
    expect(screen.queryByRole("group", { name: "Revisão" })).toBeNull();
    expect(screen.getByText("Claude Code · Sonnet · Alto")).toBeTruthy();
    await submit();
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ review: null }));
  });

  it.each(["0", "11"])("V-12h does not send a limit of %s rounds", async (value) => {
    const { onSubmit } = mount({ route: "direct" });
    await setLimit(value);
    await submit();
    expect(screen.getByRole("alert").textContent).toBe("O máximo de rodadas vai de 1 a 10.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([["qa.qa", "QA"], ["publication.baseBranch", "Publicação"]])("V-12i shows the error of %s inside its stage and keeps the values", async (name, section) => {
    mount({ defaults: automationConfigOf({ qa: { qa: OPUS_MAX, executor: OPUS_MAX } }) }, { kind: "failed", message: "Valor recusado.", field: name, type: null });
    await setLimit("5");
    await submit();
    expect(stage(section).getByRole("alert").textContent).toBe("Valor recusado.");
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(field("Máximo de rodadas por etapa").value).toBe("5");
  });

  it("V-12i opens the correction types and shows the error on the type", async () => {
    mount({}, { kind: "failed", message: "Modelo indisponível.", field: "review.fixes", type: "frontend" });
    await submit();
    expect(screen.getByRole("button", { name: "Escolher por tipo" }).getAttribute("aria-expanded")).toBe("true");
    expect(within(screen.getByRole("group", { name: "frontend" })).getByRole("alert").textContent).toBe("Modelo indisponível.");
  });

  it("V-12i shows an error without a field at the top", async () => {
    mount({}, { kind: "failed", message: "Distribua todas as tarefas nas sessões do plano. Falta: 04.", field: null, type: null });
    await submit();
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe("Distribua todas as tarefas nas sessões do plano. Falta: 04.");
    expect(alert.parentElement?.firstElementChild).toBe(alert);
  });
});
