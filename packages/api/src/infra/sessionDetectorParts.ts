import { CriteriaService } from "../application/services/terminal/criteriaService";
import { RouteSwitchService } from "../application/services/terminal/routeSwitchService";
import type { SessionLog } from "../application/services/terminal/sessionLog";
import type { RecorderEvents } from "../application/services/terminal/sessionRecorder";
import type { SessionMessageDao } from "../application/terminal/sessionInteractionPorts";
import type { Database } from "./database/client";
import { DrizzleCriteriaDao } from "./database/dao/terminal/drizzleCriteriaDao";
import { DrizzleRouteSwitchDao } from "./database/dao/terminal/drizzleRouteSwitchDao";
import { createWorkNotificationRecorderFor } from "./workNotificationComposition";

const CRITERIA_CAPTURE_SKILL = "direct-executor";
const DETECTION_CAPTURE_TRIGGER = "stop";

export type DetectorOverrides = { routeSwitches?: Pick<RouteSwitchService, "propose">; criteria?: Pick<CriteriaService, "propose"> };
type DetectorInput = { database: Database; messages: SessionMessageDao; events: RecorderEvents; log: SessionLog; now: () => Date; overrides: DetectorOverrides };

export function buildSessionDetectors({ database, messages, events, log, now, overrides }: DetectorInput) {
  const notifications = createWorkNotificationRecorderFor(database);
  const routeSwitches = overrides.routeSwitches ?? new RouteSwitchService({ routeSwitches: new DrizzleRouteSwitchDao(database), messages, log, now, notifications });
  const capture = (sessionId: string, path: string) => events.capture(sessionId, DETECTION_CAPTURE_TRIGGER, [{ path, skill: CRITERIA_CAPTURE_SKILL }]);
  const criteria = overrides.criteria ?? new CriteriaService({ criteria: new DrizzleCriteriaDao(database), messages, capture, log, now, notifications });
  return { routeSwitches, criteria };
}
