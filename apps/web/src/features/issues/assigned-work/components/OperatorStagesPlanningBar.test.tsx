import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { mountStages as mount, taskSetGet } from "@/test/operatorStages";
import { taskApi } from "@/test/taskApi";
import { approvedDetail, planningOf, publishedDetail, reviewDetail, taskRejection } from "@/test/tasks";
import { viewOf } from "@/test/taskSet";

const BAR = { name: "Estado e ações da etapa" };
const NOT_STARTED = "Trabalho ainda não iniciado";
const AWAITING = () => ({ ...publishedDetail(), planning: planningOf({ status: "awaiting", eligibility: { canStart: true, reason: null }, permissions: { canStart: true } } as never) });
const lostResponse = () => new TypeError("Failed to fetch");

describe("OperatorStages planning bar", () => {
  it("V-01h shows the not-started state only inside the bar, above the tab content", async () => {
    taskSetGet.mockResolvedValue(viewOf(null, []));
    await mount(AWAITING());
    expect(within(screen.getByRole("region", BAR)).getByText(NOT_STARTED)).toBeTruthy();
    expect(screen.getAllByText(NOT_STARTED)).toHaveLength(1);
    expect(screen.queryByRole("heading", { name: NOT_STARTED })).toBeNull();
  });

  it("V-01h keeps Iniciar sessão disabled and explained until the operator chooses where to work", async () => {
    taskSetGet.mockResolvedValue(viewOf(null, []));
    await mount({ ...approvedDetail(), worktree: { mode: null, locked: false, branch: "flow/issue-41", chosenAt: null, baseStart: null } });
    const start = within(screen.getByRole("region", BAR)).getByRole("button", { name: "Iniciar sessão" }) as HTMLButtonElement;
    expect(start.disabled).toBe(true);
    expect(document.getElementById(start.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Salve onde trabalhar na sub-aba Decisão.");
  });

  it("V-01i shows the server error of an approval in the bar as an alert", async () => {
    taskSetGet.mockResolvedValue(viewOf(null, []));
    taskApi.planning.approve.mutate.mockRejectedValue(taskRejection("PRECONDITION_FAILED", "planning_approved"));
    await mount(reviewDetail());
    await userEvent.click(within(screen.getByRole("region", BAR)).getByRole("button", { name: "Aprovar planejamento" }));
    const alert = await within(screen.getByRole("region", BAR)).findByRole("alert");
    expect(alert.textContent).toBe("O planejamento já foi aprovado e não aceita mudanças.");
  });

  it("V-01i offers to verify and then to resend an uncertain approval inside the bar", async () => {
    taskSetGet.mockResolvedValue(viewOf(null, []));
    taskApi.planning.approve.mutate.mockRejectedValue(lostResponse());
    taskApi.planning.submission.query.mockResolvedValue({ status: "not_accepted" });
    await mount(reviewDetail());
    const bar = () => within(screen.getByRole("region", BAR));
    await userEvent.click(bar().getByRole("button", { name: "Aprovar planejamento" }));
    await userEvent.click(await bar().findByRole("button", { name: "Verificar envio" }));
    expect(await bar().findByRole("button", { name: "Reenviar a mesma ação" })).toBeTruthy();
  });
});
