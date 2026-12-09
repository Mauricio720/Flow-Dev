import { describe, expect, it } from "vitest";
import { cycleOf, roundOf } from "@/test/review";
import { reviewBar } from "./reviewBarModel";
import type { ReviewCycleView } from "./reviewContract";

const ASKING_STEP = { role: "review", sessionId: "s1", sessionStatus: "asking", batch: null } as const;
const barOf = (patch: Partial<ReviewCycleView>, reader = false) => reviewBar({ cycle: cycleOf(patch), reader });

describe("reviewBar without an active cycle", () => {
  it("V-03a offers Iniciar revisão as the main action when there is no cycle", () => {
    expect(reviewBar({ cycle: null, reader: false })).toEqual({ headline: "A revisão ainda não começou.", primary: "start", secondary: [] });
  });

  it.each(["accepted", "stopped"] as const)("V-03a offers Iniciar revisão with Ver terminal after a %s cycle", (state) => {
    const bar = barOf({ state, round: 2, stopReason: null });
    expect([bar.primary, bar.secondary]).toEqual(["start", ["view_terminal"]]);
  });

  it("V-03a keeps the phrase of the final cycle", () => {
    expect(barOf({ state: "stopped", round: 2, stopReason: null }).headline).toBe("Parada por você na rodada 2");
    expect(barOf({ state: "accepted", round: 3, rounds: [roundOf(3, { verdict: "approved" })] }).headline).toBe("Revisão aceita na rodada 3");
  });
});

describe("reviewBar while the cycle runs", () => {
  it("V-03b names the round and the agent, with no main action and Parar revisão before Ver terminal", () => {
    const bar = barOf({ state: "reviewing", round: 2 });
    expect(bar).toEqual({ headline: "Rodada 2 · Revisando com Claude Code · Opus · Máximo", primary: null, secondary: ["stop", "view_terminal"] });
  });

  it("V-03b does the same while the cycle executes the fixes", () => {
    const bar = barOf({ state: "executing", round: 2 });
    expect(bar).toEqual({ headline: "Rodada 2 · Executando com Claude Code · Opus · Máximo", primary: null, secondary: ["stop", "view_terminal"] });
  });
});

describe("reviewBar at the decisions of the operator", () => {
  it("V-03c offers Aceitar ressalvas with Pedir correção when the round has caveats", () => {
    const bar = barOf({ state: "caveats", round: 2 });
    expect([bar.primary, bar.secondary]).toEqual(["accept_caveats", ["fix", "view_terminal"]]);
    expect(bar.headline).toBe("Aprovada com ressalvas na rodada 2. Aceite as ressalvas ou peça mais uma correção.");
  });

  it("V-03c offers Aceitar revisão when approved, still allowing a new review", () => {
    const bar = barOf({ state: "approved", round: 1 });
    expect([bar.headline, bar.primary, bar.secondary]).toEqual(["Aprovada na rodada 1", "accept_review", ["start", "view_terminal"]]);
  });

  it("V-03c offers Tentar de novo with Encerrar revisão when it failed, naming the reason", () => {
    const bar = barOf({ state: "failed", round: 1, failure: "A sessão caiu." });
    expect([bar.headline, bar.primary, bar.secondary]).toEqual(["Parada por falha na rodada 1: A sessão caiu.", "retry", ["end", "view_terminal"]]);
  });
});

describe("reviewBar special moments", () => {
  it("V-03d shows Aplicando… and no action while a request waits for the service", () => {
    expect(barOf({ state: "reviewing", pendingAction: "stop" })).toEqual({ headline: "Aplicando…", primary: null, secondary: [] });
  });

  it("V-03d asks for the answer and makes Ver terminal the main action, keeping Parar revisão", () => {
    const bar = barOf({ state: "reviewing", round: 2, step: ASKING_STEP });
    expect(bar).toEqual({ headline: "Sessão aguardando sua resposta", primary: "view_terminal", secondary: ["stop"] });
  });

  it("V-03d gives a reader only Ver terminal, with the reader phrase when the session asks", () => {
    expect(barOf({ state: "caveats", round: 2 }, true)).toMatchObject({ primary: null, secondary: ["view_terminal"] });
    expect(barOf({ state: "reviewing", round: 2, step: ASKING_STEP }, true).headline).toBe("Rodada 2 · Aguardando a pessoa operadora");
    expect(reviewBar({ cycle: null, reader: true })).toEqual({ headline: "A revisão ainda não começou.", primary: null, secondary: [] });
  });
});
