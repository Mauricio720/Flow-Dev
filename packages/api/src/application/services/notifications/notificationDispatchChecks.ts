import type { NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationSettingsDao, NotificationSettingsRow } from "../../database/dao/notificationSettingsDao";
import type { IssueClaimDao } from "../../database/dao/issueClaimDao";
import type { NotificationRelevance } from "./notificationRelevance";
import { confirmationDiscardReason } from "./notificationConfirmationChecks";
import { NOTIFICATION_CATALOG, type NotificationEventCode } from "./notificationCatalog";

export type DispatchDependencies = { claims: IssueClaimDao; settings: NotificationSettingsDao; relevance: NotificationRelevance; configured: boolean; tokenSecret: string; now: Date };
const DELIVERY_EXPIRY_MS = 24 * 60 * 60 * 1000;

export async function discardReason(delivery: NotificationDelivery, deps: DispatchDependencies): Promise<string | null> {
  if (!deps.configured) return "not_configured";
  if (delivery.kind === "address_confirmation") return confirmationDiscardReason(delivery, { settings: await deps.settings.get(delivery.userId), tokenSecret: deps.tokenSecret, now: deps.now });
  if (deps.now.getTime() - delivery.createdAt.getTime() > DELIVERY_EXPIRY_MS) return "expired";
  const claim = delivery.projectId && delivery.taskId ? await deps.claims.claimByTask(delivery.projectId, delivery.taskId) : null;
  if (!claim || claim.operatorUserId !== delivery.userId) return "operator_changed";
  const settings = await deps.settings.get(delivery.userId);
  if (settings && !settings.enabled) return "disabled";
  const groupEnabled = isEvent(delivery.kind) ? groupIsEnabled(settings, delivery.kind) : false;
  if (!groupEnabled) return "group_off";
  if (!settings?.email) return "no_address";
  if (!await deps.relevance.isStillRelevant(delivery)) return "resolved";
  return null;
}

export function currentDestination(delivery: NotificationDelivery, settings: NotificationSettingsRow | null): string | null {
  return delivery.kind === "address_confirmation" ? settings?.pendingEmail ?? null : settings?.email ?? null;
}

function isEvent(kind: string): kind is NotificationEventCode { return kind in NOTIFICATION_CATALOG; }
function groupIsEnabled(settings: NotificationSettingsRow | null, kind: NotificationEventCode) {
  if (!settings) return false;
  const group = NOTIFICATION_CATALOG[kind].group;
  return group === "waiting" ? settings.waitingEnabled : group === "completed" ? settings.completedEnabled : settings.failuresEnabled;
}
