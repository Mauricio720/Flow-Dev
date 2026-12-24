import type { ExecutionReviewController } from "../controllers/executionReviewController";
import type { QaCycleController } from "../controllers/qaCycleController";
import type { RegressionCycleController } from "../controllers/regressionCycleController";
import type { ReviewCycleController } from "../controllers/reviewCycleController";
import { createProductionExecutionReviewController } from "../infra/executionReviewComposition";
import { createProductionQaController } from "../infra/qaComposition";
import { createProductionRegressionController } from "../infra/regressionComposition";
import { createProductionReviewController } from "../infra/reviewComposition";
import { createExecutionReviewRouter } from "./executionReview";
import { lazyController } from "./lazyController";
import { createQaRouter } from "./qa";
import { createRegressionRouter } from "./regression";
import { createReviewRouter } from "./review";

export type StageCycleControllers = { review?: ReviewCycleController; qa?: QaCycleController; regression?: RegressionCycleController; executionReview?: ExecutionReviewController };

export function createStageCycleRouters(extras: StageCycleControllers) {
  return {
    review: createReviewRouter(lazyController(extras.review, createProductionReviewController)),
    qa: createQaRouter(lazyController(extras.qa, createProductionQaController)),
    regression: createRegressionRouter(lazyController(extras.regression, createProductionRegressionController)),
    executionReview: createExecutionReviewRouter(lazyController(extras.executionReview, createProductionExecutionReviewController)),
  };
}
