import type { ComprehensionProfile } from "../comprehensionSource";
import { criteriaProfile } from "./criteriaProfile";
import { genericProfile } from "./genericProfile";
import { qaProfile } from "./qaProfile";
import { regressionProfile } from "./regressionProfile";
import { reviewProfile } from "./reviewProfile";
import { specProfile } from "./specProfile";
import { taskProfile } from "./taskProfile";
export const DOCUMENT_PROFILES: ComprehensionProfile[] = [specProfile, criteriaProfile, taskProfile, reviewProfile, qaProfile, regressionProfile, genericProfile];
