import type { CycleProfile } from "./cycleProfile";
import { readRegressionStage, type RegressionStageReadInput, type RegressionStageReadResult } from "./regressionStageValidation";
import { regressionStageDocumentPath as stageDocumentPath } from "./regressionStageDocumentPath";
import { allowedRegressionActions, applyRegressionAction, applyRegressionStage } from "./regressionRules";
import * as prompts from "./regressionPrompts";

export type RegressionProfile = CycleProfile & {
  stageDocumentPath: typeof stageDocumentPath;
  readStage(input: RegressionStageReadInput): RegressionStageReadResult;
  rules: { allowedActions: typeof allowedRegressionActions; applyAction: typeof applyRegressionAction; applyStage: typeof applyRegressionStage };
  prompts: typeof prompts;
};

export const regressionProfile: RegressionProfile = {
  kind: "regression",
  roles: {
    regression: { purpose: "regression", stages: ["aprovada", "quebras", "bloqueada"], documentPath: stageDocumentPath },
    execute: { purpose: "regression_execute", stages: ["regressao"], documentPath: stageDocumentPath },
    integrate: { purpose: "regression_execute", stages: ["integrada", "bloqueada"], documentPath: stageDocumentPath },
  },
  stageDocumentPath,
  readStage: readRegressionStage,
  rules: { allowedActions: allowedRegressionActions, applyAction: applyRegressionAction, applyStage: applyRegressionStage },
  prompts,
};
