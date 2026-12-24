import { WorkAccountController } from "../src/controllers/workAccountController";
import { createWorkAccountService } from "../src/infra/agentAccountComposition";
import { createArtifactController } from "../src/infra/artifactComposition";
import { createExecutionReviewController } from "../src/infra/executionReviewComposition";
import { createPlanController } from "../src/infra/planComposition";
import { createTaskPlanningController } from "../src/infra/planningComposition";
import { createPlanRunController } from "../src/infra/planRunComposition";
import { createPublicationController } from "../src/infra/publicationComposition";
import { createQaController } from "../src/infra/qaComposition";
import { createRegressionController } from "../src/infra/regressionComposition";
import { createReviewController } from "../src/infra/reviewComposition";
import { createSessionControllers } from "../src/infra/sessionInteractionComposition";
import { createTerminalController } from "../src/infra/terminalComposition";
import { createWorkMachineController } from "../src/infra/workTransferComposition";
import { createWorktreeController } from "../src/infra/worktreeComposition";
import type { MachineRuntime } from "./work-machine-routers-support";

function executionControllers({ setup, hostId, env, workAuthorization, context, tools, now }: MachineRuntime) {
  const { database, repositoryAccess: repositories } = setup;
  return {
    planning: createTaskPlanningController(database, { hostId, workAuthorization }),
    terminal: createTerminalController(database, { hostId, env, context, tools, now, workAuthorization }),
    session: createSessionControllers(database, { hostId, workAuthorization, repositories, now }),
    plan: createPlanController(database, { hostId, workAuthorization, repositories }),
    planRun: createPlanRunController(database, { hostId, env, context, tools, now, authorization: workAuthorization }),
    worktree: createWorktreeController(database, { hostId, workAuthorization, now }),
    artifacts: createArtifactController(database, repositories),
  };
}

function stageControllers({ setup, hostId, env, workAuthorization, context, tools, now }: MachineRuntime) {
  const { database, repositoryAccess: repositories } = setup;
  return {
    review: createReviewController(database, { hostId, env, context, tools, now, repositories, authorization: workAuthorization }),
    qa: createQaController(database, hostId, workAuthorization),
    regression: createRegressionController(database, hostId, workAuthorization),
    executionReview: createExecutionReviewController(database, { hostId, workAuthorization, repositories, now }),
    publication: createPublicationController(database, { hostId, workAuthorization, now }),
    machine: createWorkMachineController(database, { hostId, workAuthorization }),
    workAccounts: new WorkAccountController(createWorkAccountService(database, workAuthorization, { hostId, env })),
  };
}

export function machineControllers(machine: MachineRuntime) {
  return { ...executionControllers(machine), ...stageControllers(machine) };
}
