import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { sessionOf } from "@/test/execution";
import { qaOf } from "@/test/qa";
import { regressionOf } from "@/test/regression";
import { CART_PROJECT, approvedDetail } from "@/test/tasks";
import { snapshotOf } from "@/test/work";
import type { TaskDetail } from "@/features/issues/assigned-work/contract";
import { OperatorStages } from "@/features/issues/assigned-work/components/OperatorStages";

export const taskSetGet = vi.mocked(trpc.tasks.taskSet.get.query);
export const reviewGet = vi.mocked(trpc.tasks.review.get.query);
export const qaGet = vi.mocked(trpc.tasks.qa.get.query);
export const regressionGet = vi.mocked(trpc.tasks.regression.get.query);
export const running = () => sessionOf({ status: "running", runtime: "terminal" });
export const withSessions = (sessions: ReturnType<typeof sessionOf>[]): TaskDetail => ({ ...approvedDetail(), execution: { sessions, artifacts: [] } });
const stageTabs = () => within(screen.getByRole("tablist", { name: "Etapas do trabalho" })).getAllByRole("tab");
export const allTabNames = () => stageTabs().map((tab) => tab.textContent);
export const tabNames = () => allTabNames().filter((name) => !name?.startsWith("Detalhes"));
export const openDetails = () => userEvent.click(screen.getByRole("tab", { name: /^Detalhes/ }));
export const selectedTab = () => stageTabs().find((tab) => tab.getAttribute("aria-selected") === "true")?.textContent;

export async function mountStages(detail: TaskDetail, viewerCanOperate = true) {
  if (!qaGet.getMockImplementation()) qaGet.mockResolvedValue(qaOf(null));
  if (!regressionGet.getMockImplementation()) regressionGet.mockResolvedValue(regressionOf(null));
  render(<OperatorStages project={CART_PROJECT} snapshot={snapshotOf({ viewerCanOperate }, detail)} refresh={async () => undefined} onFailure={() => undefined} />);
  await act(async () => undefined);
}
