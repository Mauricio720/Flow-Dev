import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sessionOf } from "@/test/execution";
import { approvedDetail } from "@/test/tasks";
import { mountTasksTab } from "@/test/tasksTab";
import { setOf, specOf, taskOf, viewOf } from "@/test/taskSet";

const bar = () => within(screen.getByRole("region", { name: "Estado e ações da etapa" }));
const openSpec = () => userEvent.click(screen.getByRole("tab", { name: /^Spec/ }));
const withRouteSession = () => ({ ...approvedDetail(), execution: { sessions: [sessionOf({ purpose: "route", status: "ended" })], artifacts: [] } });

beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }));

describe("Spec bar", () => {
  it("V-05a shows Spec capturada with the capture time in mono, Gerar tarefas and Ver terminal when there is no set", async () => {
    await mountTasksTab({ view: viewOf(null), detail: withRouteSession() });
    await openSpec();
    expect(bar().getByText("Spec capturada")).toBeTruthy();
    const time = bar().getByText(/\d{2}:\d{2}/);
    expect(time.tagName).toBe("TIME");
    expect(time.getAttribute("datetime")).toBe(specOf().updatedAt);
    expect(time.className).toContain("font-mono");
    expect(bar().getByRole("button", { name: "Gerar tarefas" })).toBeTruthy();
    expect(bar().getByRole("button", { name: /^Ver terminal/ })).toBeTruthy();
  });

  it("V-05a does not offer Gerar tarefas once the set exists, nor to a reader", async () => {
    const view = viewOf(setOf([taskOf("01")]));
    const withSet = await mountTasksTab({ view, detail: withRouteSession() });
    await openSpec();
    expect(bar().getByText("Spec capturada")).toBeTruthy();
    expect(bar().queryByRole("button", { name: "Gerar tarefas" })).toBeNull();
    withSet.unmount();
    await mountTasksTab({ view: viewOf(null), detail: withRouteSession(), reader: true });
    await openSpec();
    expect(bar().queryByRole("button", { name: "Gerar tarefas" })).toBeNull();
    expect(bar().getByRole("button", { name: /^Ver terminal/ })).toBeTruthy();
  });
});
