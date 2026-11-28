import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { APPROVED_AT } from "@/test/criteriaCard";
import { sessionOf } from "@/test/execution";
import { CRITERIA_ID, SESSION_SCOPE, criteriaOf, timelineOf } from "@/test/session";
import { SessionConversation } from "./SessionConversation";

const timeline = vi.mocked(trpc.tasks.session.timeline.query);
const decideCriteria = vi.mocked(trpc.tasks.session.decideCriteria.mutate);
const SECOND_ID = "00000000-0000-4000-8000-0000000000d2";
const REQUEST_KEY = expect.stringMatching(/^[0-9a-f-]{36}$/);
const ADJUSTED = criteriaOf({ state: "adjust_requested", decidedBy: "Ana", decidedAt: APPROVED_AT, adjustment: "inclua o caso de e-mail inválido" });
const SECOND_PENDING = criteriaOf({ id: SECOND_ID, version: 2, markdown: "- CA-02: e-mail inválido recusado" });
const SECOND_APPROVED = criteriaOf({ id: SECOND_ID, version: 2, markdown: "- CA-02: e-mail inválido recusado", state: "approved", decidedBy: "Ana", decidedAt: APPROVED_AT });

function openConversation() {
  render(<SessionConversation scope={SESSION_SCOPE} session={sessionOf({ runtime: "flow_dev" })} reader={false} />);
}

function cards() {
  return screen.getAllByRole("region", { name: "Critérios de aceite" });
}

describe("SessionConversation acceptance criteria", () => {
  it("V-12e approves the new version with its number and a request key, then shows it approved after the reload", async () => {
    decideCriteria.mockResolvedValue({ criteria: SECOND_APPROVED.criteria });
    timeline.mockResolvedValueOnce(timelineOf({ entries: [ADJUSTED, SECOND_PENDING] })).mockResolvedValue(timelineOf({ entries: [ADJUSTED, SECOND_APPROVED] }));
    openConversation();
    await userEvent.click(await screen.findByRole("button", { name: "Aprovar critérios" }));
    expect(decideCriteria).toHaveBeenCalledWith({ ...SESSION_SCOPE, criteriaId: SECOND_ID, artifactVersion: 2, decision: "approve", requestKey: REQUEST_KEY });
    expect(await screen.findByText("Aprovados por Ana em 27/11 14:10")).toBeTruthy();
    expect(within(cards()[0]!).getByRole("status").textContent).toBe("Ajuste pedido por Ana em 27/11 14:10: inclua o caso de e-mail inválido");
    expect(screen.queryByRole("button", { name: "Aprovar critérios" })).toBeNull();
    expect(timeline.mock.calls.map(([input]) => input.after)).toEqual([undefined, undefined]);
  });

  it("V-12e sends the adjustment text with the version it was written against", async () => {
    decideCriteria.mockResolvedValue({ criteria: ADJUSTED.criteria });
    timeline.mockResolvedValue(timelineOf({ entries: [criteriaOf()] }));
    openConversation();
    await userEvent.click(await screen.findByRole("button", { name: "Pedir ajuste" }));
    await userEvent.type(screen.getByLabelText("O que ajustar"), "inclua o caso de e-mail inválido");
    await userEvent.click(screen.getByRole("button", { name: "Enviar ajuste" }));
    expect(decideCriteria).toHaveBeenCalledWith({ ...SESSION_SCOPE, criteriaId: CRITERIA_ID, artifactVersion: 1, decision: "adjust", adjustment: "inclua o caso de e-mail inválido", requestKey: REQUEST_KEY });
  });

  it("V-12e shows the conflict, reloads and shows the current state when the criteria changed", async () => {
    const conflict = Object.assign(new Error("Os critérios mudaram. Confira a versão nova."), { data: { code: "CONFLICT", reason: "criteria_changed" } });
    decideCriteria.mockRejectedValue(conflict);
    timeline.mockResolvedValueOnce(timelineOf({ entries: [criteriaOf()] })).mockResolvedValue(timelineOf({ entries: [criteriaOf(), SECOND_PENDING] }));
    openConversation();
    await userEvent.click(await screen.findByRole("button", { name: "Aprovar critérios" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Os critérios mudaram. Confira a versão nova.");
    expect(await screen.findByText("CA-02: e-mail inválido recusado")).toBeTruthy();
    expect(within(cards()[0]!).getByRole("alert")).toBeTruthy();
    expect(within(cards()[1]!).getByRole("button", { name: "Aprovar critérios" })).toBeTruthy();
  });

  it("V-12e reuses the same request key when the owner retries the same decision after a failure", async () => {
    decideCriteria.mockRejectedValueOnce(new Error("Failed to fetch")).mockResolvedValue({ criteria: SECOND_APPROVED.criteria });
    timeline.mockResolvedValue(timelineOf({ entries: [SECOND_PENDING] }));
    openConversation();
    await userEvent.click(await screen.findByRole("button", { name: "Aprovar critérios" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Não foi possível concluir agora. Tente de novo.");
    await userEvent.click(await screen.findByRole("button", { name: "Aprovar critérios" }));
    const [first, second] = decideCriteria.mock.calls.map(([input]) => input.requestKey);
    expect(second).toBe(first);
  });
});
