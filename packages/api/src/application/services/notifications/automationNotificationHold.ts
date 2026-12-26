import type { NotificationEventCode } from "./notificationCatalog";

const RETAINED_CODES: NotificationEventCode[] = ["EV-02", "EV-11", "EV-29"];

export function automationHolds(code: NotificationEventCode, running: boolean) {
  return running && !RETAINED_CODES.includes(code);
}
