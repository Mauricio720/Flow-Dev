import { render } from "@testing-library/react";
import { vi } from "vitest";
import { StageTabs } from "@/features/issues/assigned-work/components/StageTabs";
import type { TaskDetail } from "@/features/issues/assigned-work/contract";
import { usePlanningTab } from "@/features/issues/assigned-work/hooks/usePlanningTab";
import type { PlanningActions } from "@/features/issues/assigned-work/hooks/usePlanningActions";
import { IDLE_COMMAND } from "@/features/issues/assigned-work/planningCommandState";

type Props = { detail: TaskDetail; actions: PlanningActions | null; started?: boolean };

export const planningActionsOf = (overrides: Partial<PlanningActions> = {}) => ({ command: IDLE_COMMAND, draftRoute: null, setDraftRoute: vi.fn(), reconcile: vi.fn(), resend: vi.fn(), reviewed: vi.fn(), refresh: vi.fn(), start: vi.fn(), retry: vi.fn(), replan: vi.fn(), saveRoute: vi.fn(), approve: vi.fn(), dirty: false, approvalBlocked: false, ...overrides }) as unknown as PlanningActions;

function PlanningHarness({ detail, actions, started = true }: Props) {
  const tab = usePlanningTab({ detail, actions, started, onRefresh: () => undefined });
  return tab ? <StageTabs tabs={[tab]} current={tab.id} canAct /> : null;
}

export const renderPlanning = (props: Props) => render(<PlanningHarness {...props} />);
