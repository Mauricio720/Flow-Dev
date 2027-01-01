import type { TaskPlanningController } from "../controllers/taskPlanningController";
import type { ExecutionPlanController } from "../controllers/executionPlanController";
import type { PlanRunController } from "../controllers/planRunController";
import type { TaskSetController } from "../controllers/taskSetController";
import type { TaskArtifactController } from "../controllers/taskArtifactController";
import type { TerminalSessionController } from "../controllers/terminalSessionController";
import type { WorktreeChoiceController } from "../controllers/worktreeChoiceController";
import type { WorkAccountController } from "../controllers/workAccountController";
import type { PublicationController } from "../controllers/publicationController";
import type { WorkTimeController } from "../controllers/workTimeController";
import type { UsageLimitsController } from "../controllers/usageLimitsController";
import type { WorkMachineController } from "../controllers/workMachineController";
import type { AutomationController } from "../controllers/automationController";
import type { MapEntityAcceptanceController } from "../controllers/mapEntityAcceptanceController";
import type { SessionControllers } from "../infra/sessionInteractionComposition";
import type { StageCycleControllers } from "./stageCycleRouters";

export type TasksRouterExtras = { planning?: TaskPlanningController; terminal?: TerminalSessionController; artifacts?: TaskArtifactController; session?: SessionControllers; taskSet?: TaskSetController; plan?: ExecutionPlanController; planRun?: PlanRunController; worktree?: WorktreeChoiceController; workAccounts?: WorkAccountController; usageLimits?: UsageLimitsController; publication?: PublicationController; machine?: WorkMachineController; workTime?: WorkTimeController; automation?: AutomationController; mapEntityAcceptance?: MapEntityAcceptanceController } & StageCycleControllers;
