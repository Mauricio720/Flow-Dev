import type { ReviewPurpose } from "../../terminal/launchSessionInput";
import type { CycleStepRole, ReviewCycleKind } from "../reviewCycleTypes";

export type CycleRoleProfile = {
  purpose: ReviewPurpose;
  stages: readonly string[];
  documentPath(folder: string): string;
};

export type CycleProfile = {
  kind: ReviewCycleKind;
  roles: Partial<Record<CycleStepRole, CycleRoleProfile>>;
};
