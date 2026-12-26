import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { automationDataOf, automationOf } from "@/test/automation";
import { detailWith, sessionOf } from "@/test/execution";
import { PR_URL, openedOf, stageOf, worktreeOf } from "@/test/publication";
import { planItemOf, planOf } from "@/test/plan";
import { qaCycleOf, qaOf } from "@/test/qa";
import { regressionCycleOf, regressionOf } from "@/test/regression";
import { REVIEW_SESSION_ID, cycleOf, reviewOf } from "@/test/review";
import { setOf, taskOf, viewOf } from "@/test/taskSet";
import { AGENTS } from "@/test/terminal";
import { AutomationContext, type AutomationContextValue } from "../automationContext";
import type { AutomationView } from "../automationContract";
import { SessionDialogContext } from "../sessionDialogContext";
import { PublicationActions } from "./PublicationActions";
import { QaControls } from "./QaControls";
import { RegressionControls } from "./RegressionControls";
import { ReviewActions } from "./ReviewActions";
import { tasksBarContent } from "./TasksBarActions";

const session = sessionOf({ id: REVIEW_SESSION_ID, runtime: "flow_dev", purpose: "review" });
const detail = detailWith([session]);
const nothing = async () => ({ kind: "started" }) as never;
const plan = planOf([planItemOf("a", ["task_01"])]);

function TasksBar({ runState }: { runState: "running" | "paused" | null }) {
  const run = runState ? { state: runState, reason: null, pausedBy: null, currentItemId: "a", revision: 1 } : null;
  const context = { detail, view: viewOf(setOf([taskOf("01", { status: "pending" })])), plan: { view: { ...plan, run }, dirty: false }, run: { busy: false, failure: null }, reader: false, onOpened: async () => undefined };
  const content = tasksBarContent(context as never);
  return <>{content.primary}{content.secondary}</>;
}

const BARS: [string, () => ReactNode, string[], string[]][] = [
  ["the plan", () => <TasksBar runState={null} />, ["Executar o plano"], []],
  ["the paused plan", () => <TasksBar runState="paused" />, ["Retomar"], []],
  ["the running plan", () => <TasksBar runState="running" />, [], ["Pausar"]],
  ["the review with caveats", () => <ReviewActions detail={detail} view={reviewOf(cycleOf({ state: "caveats" }))} stage={{ start: nothing } as never} refresh={async () => undefined} controls={{ busy: false, confirming: false } as never} />, ["Aceitar ressalvas", "Pedir correção"], []],
  ["the running review", () => <ReviewActions detail={detail} view={reviewOf(cycleOf())} stage={{ start: nothing } as never} refresh={async () => undefined} controls={{ busy: false, confirming: false } as never} />, [], ["Parar revisão"]],
  ["the QA with caveats", () => <QaControls detail={detail} view={qaOf(qaCycleOf({ state: "caveats" }))} agents={AGENTS} stage={{ start: nothing, request: nothing }} refresh={async () => undefined} onMessage={vi.fn()} />, ["Aceitar ressalvas", "Pedir correção"], []],
  ["the running QA", () => <QaControls detail={detail} view={qaOf(qaCycleOf())} agents={AGENTS} stage={{ start: nothing, request: nothing }} refresh={async () => undefined} onMessage={vi.fn()} />, [], ["Parar QA"]],
  ["the failed regression", () => <RegressionControls detail={detail} view={regressionOf(regressionCycleOf({ state: "failed" }))} agents={AGENTS} stage={{ start: nothing, request: nothing }} refresh={async () => undefined} onMessage={vi.fn()} />, ["Tentar de novo"], ["Parar"]],
  ["the publication", () => <PublicationActions view={stageOf()} stage={{ agents: AGENTS, start: nothing, remove: nothing } as never} reader={false} onMessage={vi.fn()} />, ["Publicar"], []],
  ["the opened publication", () => <PublicationActions view={stageOf({ latest: openedOf() })} stage={{ agents: AGENTS, start: nothing, remove: nothing } as never} reader={false} onMessage={vi.fn()} />, ["Publicar de novo"], ["Remover worktree"]],
];

function show(bar: () => ReactNode, automation: AutomationView | null) {
  const context = { view: automationDataOf(automation), operate: true } as unknown as AutomationContextValue;
  const dialog = { sessions: [session], reader: false, show: vi.fn() };
  return render(<AutomationContext.Provider value={context}><SessionDialogContext.Provider value={dialog}>{bar()}</SessionDialogContext.Provider></AutomationContext.Provider>);
}

const buttonNames = () => screen.queryAllByRole("button").map((button) => button.textContent ?? "");
const has = (label: string) => buttonNames().includes(label);

describe("manual actions under the automation", () => {
  it.each(BARS)("V-12q hides the manual actions of %s while the automation runs and keeps stopping", (_name, bar, hidden, kept) => {
    show(bar, automationOf());
    expect(hidden.filter(has)).toEqual([]);
    expect(kept.filter(has)).toEqual(kept);
  });

  it.each(BARS)("V-12r keeps the actions of %s without a running automation", (_name, bar, hidden, kept) => {
    for (const automation of [null, automationOf({ state: "paused" }), automationOf({ state: "completed" }), automationOf({ state: "cancelled" })]) {
      const view = show(bar, automation);
      expect([...hidden, ...kept].filter(has)).toEqual([...hidden, ...kept]);
      view.unmount();
    }
  });

  it("V-12q keeps the pull request link and the conversation while the automation runs", () => {
    const removed = stageOf({ latest: openedOf(), worktree: worktreeOf({ removedAt: "2026-11-28T11:00:00.000Z", removedBy: "Ana" }) });
    show(() => <PublicationActions view={removed} stage={{ agents: AGENTS, start: nothing, remove: nothing } as never} reader={false} onMessage={vi.fn()} />, automationOf());
    expect(screen.getByRole("link").getAttribute("href")).toBe(PR_URL);
  });

  it("V-12q keeps the terminal button while the automation runs", () => {
    show(BARS.find(([name]) => name === "the running review")![1], automationOf());
    expect(buttonNames().some((name) => name.startsWith("Ver terminal"))).toBe(true);
  });
});
