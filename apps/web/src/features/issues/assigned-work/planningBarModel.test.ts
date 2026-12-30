import { describe, expect, it } from "vitest";
import { sessionOf } from "@/test/execution";
import { approvedDetail, planningOf, publishedDetail, reviewDetail } from "@/test/tasks";
import type { TaskDetail } from "./contract";
import { withOperatorPermissions } from "./planningPermissions";
import { planningBar } from "./planningBarModel";

const OPERATION = { id: "o", state: "failed", createdAt: "2026-10-05T12:00:00.000Z", reason: "planning_timeout", retryAt: null };
const NO_WORKTREE = { mode: null, locked: false, branch: "flow/issue-41", chosenAt: null, baseStart: null } as const;
const awaiting = (eligibility = { canStart: true, reason: null as string | null }, extra = {}) => ({ ...publishedDetail(), planning: planningOf({ status: "awaiting", eligibility, ...extra } as never) });
const operator = (detail: TaskDetail) => withOperatorPermissions(detail);
const bar = (detail: TaskDetail, options: { started?: boolean; reader?: boolean } = {}) => planningBar({ detail, started: options.started ?? false, reader: options.reader ?? false });
const withSessions = (detail: TaskDetail, sessions: ReturnType<typeof sessionOf>[]): TaskDetail => ({ ...detail, execution: { sessions, artifacts: [] } });

describe("planningBar awaiting", () => {
  it("V-01a says the work is not started while no action was accepted and offers the analysis", () => {
    const model = bar(operator(awaiting()));
    expect(model.headline).toBe("Trabalho ainda não iniciado");
    expect(model.detail).toContain("Nenhuma ação foi aceita para esta Issue");
    expect(model.primary).toBe("analyze");
  });

  it("V-01a says Aguardando planejamento once an action was accepted", () => {
    const model = bar(operator(awaiting()), { started: true });
    expect(model).toMatchObject({ headline: "Aguardando planejamento", primary: "analyze" });
    expect(model.detail).toContain("recomendar a próxima etapa");
  });

  it("V-01b explains why the analysis cannot start and offers no action", () => {
    const model = bar(operator(awaiting({ canStart: false, reason: "planning_input_limit" })));
    expect(model.headline).toBe("Aguardando planejamento");
    expect(model.detail).toContain("passa do limite que o planejamento aceita");
    expect(model).toMatchObject({ primary: null, secondary: [] });
  });
});

describe("planningBar analysis and review", () => {
  it("V-01c shows the running analysis without actions", () => {
    const detail = { ...publishedDetail(), planning: planningOf({ status: "in_progress", operation: { ...OPERATION, state: "running" } } as never) };
    expect(bar(operator(detail), { started: true })).toEqual({ headline: "Planejamento em análise", detail: undefined, primary: null, secondary: [] });
  });

  it("V-01c shows the failed analysis with its reason and the retry action", () => {
    const detail = { ...publishedDetail(), planning: planningOf({ status: "failed", operation: OPERATION } as never) };
    const model = bar(operator(detail), { started: true });
    expect(model.headline).toBe("Análise falhou");
    expect(model.detail).toBe("O agente de planejamento não respondeu a tempo. A Issue publicada não foi alterada.");
    expect(model.primary).toBe("retry");
  });

  it("V-01d asks to review the route with approve and change route", () => {
    const model = bar(operator(reviewDetail()), { started: true });
    expect(model.headline).toBe("Revisar a rota e aprovar o planejamento");
    expect(model.primary).toBe("approve");
    expect(model.secondary).toEqual(["change_route"]);
  });
});

describe("planningBar approved", () => {
  it("V-01e asks where to work first and blocks the session start with a reason", () => {
    const model = bar(operator({ ...approvedDetail(undefined, false), worktree: NO_WORKTREE }), { started: true });
    expect(model.headline).toBe("Escolha onde trabalhar antes de iniciar");
    expect(model.primary).toBe("start_session");
    expect(model.primaryDisabledReason).toBe("Salve onde trabalhar na sub-aba Decisão.");
  });

  it("V-01f says Aprovado until a route session exists", () => {
    const model = bar(operator({ ...approvedDetail(undefined, false), planning: { ...approvedDetail().planning, replannable: true } }), { started: true });
    expect(model.headline).toBe("Aprovado");
    expect(model).toMatchObject({ primary: "start_session", primaryDisabledReason: undefined, secondary: ["replan"] });
  });

  it("V-01f shows the state of the ended route session, with its terminal and the replan", () => {
    const ended = withSessions({ ...approvedDetail(), planning: { ...approvedDetail().planning, replannable: true } }, [sessionOf({ status: "ended" })]);
    const model = bar(operator(ended), { started: true });
    expect(model.headline).toBe("Encerrada");
    expect(model.primary).toBe("start_session");
    expect(model.secondary).toEqual(["view_terminal", "replan"]);
  });
});

describe("planningBar waiting session and reader", () => {
  it("V-01g puts the terminal first when the route session waits for an answer", () => {
    const detail = withSessions(approvedDetail(), [sessionOf({ status: "asking" })]);
    expect(bar(operator(detail), { started: true })).toEqual({ headline: "Sessão aguardando sua resposta", primary: "view_terminal", secondary: [] });
  });

  it("V-01g tells the reader it is the operator's turn and only offers the terminal", () => {
    const detail = withSessions(approvedDetail(), [sessionOf({ status: "waiting" })]);
    expect(bar(detail, { started: true, reader: true })).toEqual({ headline: "Aguardando a pessoa operadora", primary: "view_terminal", secondary: [] });
  });

  it("V-01g keeps the reader on read-only actions in any other state", () => {
    const detail = withSessions(reviewDetail(), [sessionOf({ status: "ended" })]);
    const model = bar(detail, { started: true, reader: true });
    expect(model.headline).toBe("Revisar a rota e aprovar o planejamento");
    expect(model.primary).toBeNull();
    expect(model.secondary).toEqual(["view_terminal"]);
  });
});
