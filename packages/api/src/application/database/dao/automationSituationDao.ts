import type { AutomationSituation } from "../../services/automation/automationSituationTypes";
import type { StoredPlan } from "../../services/tasks-set/planTypes";

export type AutomationSituationSnapshot = Omit<AutomationSituation, "regression"> & { regression: (Omit<NonNullable<AutomationSituation["regression"]>, "code"> & { codeTree: string | null }) | null; plan?: StoredPlan | null };

export interface AutomationSituationDao {
  read(input: { taskId: string; projectId: string }): Promise<AutomationSituationSnapshot>;
}
