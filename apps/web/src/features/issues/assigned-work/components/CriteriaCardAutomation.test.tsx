import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { automationApi, automationConfigOf, automationDataOf } from "@/test/automation";
import { detailWith, sessionOf } from "@/test/execution";
import { CRITERIA_ID, criteriaOf, timelineOf } from "@/test/session";
import { AGENTS, terminalRejection } from "@/test/terminal";
import { APPROVED_AT } from "@/test/criteriaCard";
import { useSessionDialog } from "../sessionDialogContext";
import { AutomationStartAction } from "./AutomationStartAction";
import { AutomationScope } from "./AutomationScope";
import { SessionDialogScope } from "./SessionDialogScope";

const timeline = vi.mocked(trpc.tasks.session.timeline.query);
const decideCriteria = vi.mocked(trpc.tasks.session.decideCriteria.mutate);
const reviewGet = vi.mocked(trpc.tasks.review.get.query);
const SESSION = sessionOf({ runtime: "flow_dev" });
const APPROVED_DATA = automationDataOf(null, { route: "direct", defaults: automationConfigOf({ review: null }) });
const DIRECT_DATA = { ...APPROVED_DATA, requiresCriteriaApproval: true };
const generalAction = () => screen.queryByRole("button", { name: "Automatizar até a PR" });
const automate = () => screen.queryByRole("button", { name: "Aprovar e automatizar" });
const formDialog = () => screen.getByRole("dialog", { name: "Aprovar e automatizar" });
const submit = () => userEvent.click(within(formDialog()).getByRole("button", { name: "Aprovar e automatizar" }));

function Opener() {
  const dialog = useSessionDialog();
  return <button type="button" onClick={() => dialog?.show(SESSION.id)}>abrir</button>;
}

type Options = { criteria?: ReturnType<typeof criteriaOf>; operate?: boolean; firstRead?: typeof APPROVED_DATA };

async function open({ criteria = criteriaOf(), operate = true, firstRead }: Options = {}) {
  automationApi.get.query.mockResolvedValue(DIRECT_DATA);
  if (firstRead) automationApi.get.query.mockResolvedValueOnce(firstRead);
  reviewGet.mockResolvedValue({ agents: AGENTS } as never);
  timeline.mockResolvedValue(timelineOf({ entries: [criteria] }));
  const detail = detailWith([SESSION]);
  const scope = { projectId: detail.task.projectId, taskId: detail.task.id };
  render(
    <AutomationScope detail={detail} enabled operate={operate} plan={null} reviewer={{ mode: "same" }} refresh={async () => undefined} focusTab={() => undefined}>
      <AutomationStartAction />
      <SessionDialogScope scope={scope} sessions={[SESSION]} reader={!operate}><Opener /></SessionDialogScope>
    </AutomationScope>,
  );
  await userEvent.click(screen.getByRole("button", { name: "abrir" }));
  await screen.findByRole("region", { name: "Critérios de aceite" });
  await act(async () => undefined);
  return scope;
}

describe("CriteriaCard automation", () => {
  it("V-12n offers to approve and automate beside the current actions and sends the shown version", async () => {
    const scope = await open({ criteria: criteriaOf({ version: 4 }) });
    const actions = automate()!.parentElement!;
    expect(within(actions).getByRole("button", { name: "Aprovar critérios" })).toBeTruthy();
    expect(within(actions).getByRole("button", { name: "Pedir ajuste" })).toBeTruthy();
    await userEvent.click(automate()!);
    await submit();
    expect(automationApi.start.mutate).toHaveBeenCalledWith({ ...scope, requestKey: expect.stringMatching(/^[0-9a-f-]{36}$/), config: automationConfigOf({ review: null }), criteria: { criteriaId: CRITERIA_ID, artifactVersion: 4 } });
    expect(decideCriteria).not.toHaveBeenCalled();
  });

  it("V-12n keeps only the card action while the criteria are pending", async () => {
    await open();
    expect(automate()).toBeTruthy();
    expect(generalAction()).toBeNull();
  });

  it("V-12n rereads the automation when the proposal arrives after the last read", async () => {
    const stale = { ...APPROVED_DATA, eligibility: { available: false, reason: "Aprove os critérios de aceite antes de automatizar." } };
    await open({ firstRead: stale });
    expect(automate()).toBeTruthy();
  });

  it("V-12o brings the general action back after the plain approval", async () => {
    decideCriteria.mockResolvedValue({} as never);
    await open();
    timeline.mockResolvedValue(timelineOf({ entries: [criteriaOf({ state: "approved", decidedBy: "Ana", decidedAt: APPROVED_AT })] }));
    automationApi.get.query.mockResolvedValue(APPROVED_DATA);
    await userEvent.click(screen.getByRole("button", { name: "Aprovar critérios" }));
    await waitFor(() => expect(generalAction()).toBeTruthy());
    expect(automate()).toBeNull();
    expect(automationApi.start.mutate).not.toHaveBeenCalled();
  });

  it("V-12n opens the form on top of the terminal, outside the clipped conversation", async () => {
    await open();
    await userEvent.click(automate()!);
    expect(formDialog().parentElement).toBe(screen.getByRole("dialog", { name: "Terminal" }));
  });

  it.each([
    ["criteria already decided", { criteria: criteriaOf({ state: "approved", decidedBy: "Ana", decidedAt: APPROVED_AT }) }],
    ["a reader", { operate: false }],
  ])("V-12n does not offer it for %s", async (_case, options) => {
    await open(options);
    expect(automate()).toBeNull();
  });

  it("V-12o shows the configuration error in its field and retries with the same key", async () => {
    automationApi.start.mutate.mockRejectedValue(Object.assign(new Error("Modelo indisponível."), { data: { reason: "model_unavailable", fieldErrors: { field: "regression.runner" } } }));
    await open();
    await userEvent.click(automate()!);
    await submit();
    expect(within(formDialog()).getByRole("alert").textContent).toBe("Modelo indisponível.");
    expect(screen.getByRole("button", { name: "Aprovar critérios" })).toBeTruthy();
    await submit();
    const [first, second] = automationApi.start.mutate.mock.calls.map(([body]) => body.requestKey);
    expect(second).toBe(first);
  });

  it("V-12o approves as today without calling the automation", async () => {
    decideCriteria.mockRejectedValue(terminalRejection("criteria_changed", "Os critérios mudaram.", "CONFLICT"));
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Aprovar critérios" }));
    expect(decideCriteria).toHaveBeenCalledWith(expect.objectContaining({ decision: "approve", criteriaId: CRITERIA_ID }));
    expect(automationApi.start.mutate).not.toHaveBeenCalled();
  });

  it("V-12o closes only the form with Escape and returns the focus to the button", async () => {
    await open();
    const opener = automate()!;
    await userEvent.click(opener);
    await userEvent.keyboard("{Escape}");
    await act(async () => { await new Promise((resolve) => requestAnimationFrame(resolve)); });
    expect(screen.queryByRole("dialog", { name: "Aprovar e automatizar" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Terminal" })).toBeTruthy();
    expect(document.activeElement).toBe(opener);
  });
});
