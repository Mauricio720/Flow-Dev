import { describe, expect, it } from "vitest";
import { qaCycleOf } from "@/test/qa";
import type { QaCycleView, QaGetView } from "./qaContract";
import { qaBar } from "./qaBarModel";

const OPEN_GATE: QaGetView["gate"] = { open: true, reason: null };
const barOf = (patch: Partial<QaCycleView>, reader = false) => qaBar({ cycle: qaCycleOf(patch), gate: { open: true, reason: null }, reader });
const shape = (patch: Partial<QaCycleView>) => {
  const bar = barOf(patch);
  return [bar.primary, bar.secondary];
};

describe("qaBar without a running cycle", () => {
  it("V-04a keeps the QA phrase and disables Iniciar QA with the gate note while the review is not approved", () => {
    const bar = qaBar({ cycle: null, gate: { open: false, reason: "review_not_approved" }, reader: false });
    expect(bar).toEqual({ headline: "O QA ainda não começou.", detail: "Libera quando a revisão estiver aprovada.", primary: "start", primaryDisabledReason: "Libera quando a revisão estiver aprovada.", secondary: [] });
  });

  it("V-04a enables Iniciar QA when the gate is open", () => {
    expect(qaBar({ cycle: null, gate: OPEN_GATE, reader: false })).toEqual({ headline: "O QA ainda não começou.", primary: "start", secondary: [] });
  });

  it.each(["approved", "accepted", "stopped"] as const)("V-04a offers Iniciar QA with Ver terminal after a %s cycle", (state) => {
    expect(shape({ state, round: 2, stopReason: null })).toEqual(["start", ["view_terminal"]]);
  });
});

describe("qaBar while the cycle runs and at its decisions", () => {
  it.each(["reviewing", "executing"] as const)("V-04b offers Parar QA before Ver terminal and no main action while %s", (state) => {
    expect(shape({ state })).toEqual([null, ["stop", "view_terminal"]]);
  });

  it("V-04b offers Aceitar ressalvas with Pedir correção when the QA approved with caveats", () => {
    expect(barOf({ state: "caveats", round: 2 })).toMatchObject({ headline: "Aprovado com ressalvas na rodada 2. Aceite as ressalvas ou peça mais uma correção.", primary: "accept", secondary: ["fix", "view_terminal"] });
  });

  it("V-04b offers Tentar de novo with Encerrar QA when it failed, naming the reason", () => {
    expect(barOf({ state: "failed", round: 1, failure: "A sessão caiu." })).toMatchObject({ headline: "Parado por falha na rodada 1: A sessão caiu.", primary: "retry", secondary: ["end", "view_terminal"] });
  });

  it("V-04b makes Ver terminal the main action when the session asks, keeping Parar QA", () => {
    expect(barOf({ state: "reviewing", needsAnswer: true })).toEqual({ headline: "Sessão aguardando sua resposta", primary: "view_terminal", secondary: ["stop"] });
  });

  it("V-04b shows Aplicando… and no action while a request waits for the service", () => {
    expect(barOf({ state: "reviewing", pending: true })).toEqual({ headline: "Aplicando…", primary: null, secondary: [] });
  });

  it("V-04b gives a reader only Ver terminal, with the reader phrase when the session asks", () => {
    expect(barOf({ state: "caveats", round: 2 }, true)).toMatchObject({ primary: null, secondary: ["view_terminal"] });
    expect(barOf({ state: "reviewing", round: 1, needsAnswer: true }, true).headline).toBe("Rodada 1 · Aguardando a pessoa operadora");
    expect(qaBar({ cycle: null, gate: OPEN_GATE, reader: true })).toEqual({ headline: "O QA ainda não começou.", primary: null, secondary: [] });
  });
});
