import type { SessionPurposeKind } from "../../terminal/sessionPurposeKind";

export type MapContextDeliveryLog = { taskId: string; purpose: SessionPurposeKind; version: number; bytes: number; targets: number; missingGuides: number };
export interface MapContextLog { delivered(fields: MapContextDeliveryLog): void }
export class ConsoleMapContextLog implements MapContextLog {
  delivered(fields: MapContextDeliveryLog) { console.info(`[map-context] delivered task=${fields.taskId} purpose=${fields.purpose} version=${fields.version} bytes=${fields.bytes} targets=${fields.targets} missing_guides=${fields.missingGuides}`); }
}
