import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { automationOf } from "@/test/automation";
import type { AutomationView } from "../automationContract";
import { stageTabOf } from "../automationModel";
import { AutomationBanner } from "./AutomationBanner";

const REVIEW_PAUSE = { code: "caveats", reason: "A Revisão terminou com ressalvas", by: null, decideAt: "review" as const };

const handlers = () => ({ onPause: vi.fn(), onResume: vi.fn(), onCancel: vi.fn(), onShowStage: vi.fn(), onShowSession: vi.fn() });

function show(automation: AutomationView, reader = false) {
  const spies = handlers();
  const view = render(<AutomationBanner automation={automation} reader={reader} busy={false} failure={null} {...spies} />);
  return { spies, view };
}

function StageHost({ automation }: { automation: AutomationView }) {
  const [tab, setTab] = useState("tasks");
  return (
    <>
      <p>aba {tab}</p>
      <AutomationBanner {...handlers()} automation={automation} reader={false} busy={false} failure={null} onShowStage={(stage) => setTab(stageTabOf(stage, "plan") ?? "conversa")} />
    </>
  );
}

describe("AutomationBanner", () => {
  it("V-12c tells the running stage and round", () => {
    show(automationOf({ stage: "review", round: 2 }));
    expect(screen.getByText("Automação em andamento · Revisão")).toBeTruthy();
    expect(screen.getByText(/rodada 2/).textContent).toBe(" · rodada 2");
  });

  it("V-12c shows the opened pull request and nothing for a cancelled automation", () => {
    const { view } = show(automationOf({ state: "completed", stage: "publication", prUrl: "https://github.com/acme/shop/pull/57" }));
    expect(screen.getByText("PR aberta")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Abrir a PR" }).getAttribute("href")).toBe("https://github.com/acme/shop/pull/57");
    expect(screen.queryByRole("button")).toBeNull();
    view.unmount();
    show(automationOf({ state: "cancelled" }));
    expect(screen.queryByRole("region", { name: "Automação" })).toBeNull();
  });

  it("V-12d offers to resume a pause caused by a failure", async () => {
    const { spies } = show(automationOf({ state: "paused", stage: "review", pause: { code: "stage_failed", reason: "A sessão de revisão caiu.", by: null, decideAt: null } }));
    expect(screen.getByText("A sessão de revisão caiu.")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Retomar" }));
    expect(spies.onResume).toHaveBeenCalledOnce();
  });

  it("V-12d replaces resume with the shortcut that opens the review tab", async () => {
    render(<StageHost automation={automationOf({ state: "paused", stage: "review", pause: REVIEW_PAUSE })} />);
    expect(screen.queryByRole("button", { name: "Retomar" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Ir para a etapa Revisão" }));
    expect(screen.getByText("aba review")).toBeTruthy();
  });

  it("V-12d says who paused", () => {
    show(automationOf({ state: "paused", pause: { code: "operator", reason: "Pausada por Ana", by: "u1", decideAt: null } }));
    expect(screen.getByText("Pausada por Ana")).toBeTruthy();
  });

  it("V-12e asks for the answer and lists what the automation did", async () => {
    const event = { kind: "accepted", stage: "review" as const, round: 2, detail: "Ressalvas da Revisão aceitas pela automação", actorId: null, createdAt: "2026-12-26T15:30:00.000Z" };
    const { spies } = show(automationOf({ stage: "review", needsAnswer: true, sessionId: "s1", events: [event] }));
    expect(screen.getByText("Aguardando sua resposta")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Ver conversa" }));
    expect(spies.onShowSession).toHaveBeenCalledWith("s1");
    expect(screen.queryByRole("listitem")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Opções" }));
    expect(screen.getByRole("listitem").textContent).toMatch(/^Ressalvas da Revisão aceitas pela automação · Revisão · rodada 2 · 26\/12/);
  });

  it("says which session holds the plan", () => {
    render(<AutomationBanner {...handlers()} automation={automationOf()} reader={false} busy={false} failure={null} waitNote="O plano espera outra sessão." />);
    expect(screen.getByText("O plano espera outra sessão.").closest('[aria-live="polite"]')).toBeTruthy();
  });

  it("V-12f gives a reader the state without any action in a polite live region", () => {
    const { view } = show(automationOf({ state: "paused", stage: "qa", round: 3, pause: { code: "round_limit", reason: "O QA chegou ao limite de 3 rodadas sem aprovação", by: null, decideAt: null } }), true);
    const live = view.container.querySelector('[aria-live="polite"]');
    expect(live?.textContent).toContain("Automação pausada · QA · rodada 3");
    expect(live?.textContent).toContain("O QA chegou ao limite de 3 rodadas sem aprovação");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
