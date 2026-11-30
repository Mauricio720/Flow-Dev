import type { CycleProfile } from "./cycleProfile";
import { readQaStage, type QaStageReadInput, type QaStageReadResult } from "./qaStageValidation";
import { qaStageDocumentPath as stageDocumentPath } from "./qaStageDocumentPath";
import { allowedQaActions, applyQaAction, applyQaStage } from "./qaRules";
import * as prompts from "./qaPrompts";

export type QaProfile = CycleProfile & {
  stageDocumentPath: typeof stageDocumentPath;
  readStage(input: QaStageReadInput): QaStageReadResult;
  rules: { allowedActions: typeof allowedQaActions; applyAction: typeof applyQaAction; applyStage: typeof applyQaStage };
  prompts: typeof prompts;
};

export const qaProfile: QaProfile = {
  kind: "qa",
  roles: {
    qa_plan: { purpose: "qa", stages: ["plano", "bloqueada"], documentPath: stageDocumentPath },
    qa: { purpose: "qa", stages: ["execute", "aprovada", "ressalvas", "bloqueada"], documentPath: stageDocumentPath },
    execute: { purpose: "qa_execute", stages: ["qa"], documentPath: stageDocumentPath },
  },
  stageDocumentPath,
  readStage: readQaStage,
  rules: { allowedActions: allowedQaActions, applyAction: applyQaAction, applyStage: applyQaStage },
  prompts,
};
