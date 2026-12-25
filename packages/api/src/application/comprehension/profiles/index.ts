import type { ComprehensionProfile } from "../comprehensionSource";
import { genericProfile } from "./genericProfile";
import { qaProfile } from "./qaProfile";
import { reviewProfile } from "./reviewProfile";
import { specProfile } from "./specProfile";
import { taskProfile } from "./taskProfile";
export const DOCUMENT_PROFILES: ComprehensionProfile[] = [specProfile, taskProfile, reviewProfile, qaProfile, genericProfile];
