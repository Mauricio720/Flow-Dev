import type { NotificationDelivery } from "../../database/dao/notificationDeliveryDao";
import type { NotificationSettingsDao, NotificationSettingsRow } from "../../database/dao/notificationSettingsDao";
import type { IssueClaimDao } from "../../database/dao/issueClaimDao";
import type { NotificationRelevance } from "./notificationRelevance";
import type { NotificationChannelPreferences, ChannelPreferences } from "./notificationChannelPreferences";
import { confirmationDiscardReason } from "./notificationConfirmationChecks";
import { NOTIFICATION_CATALOG, type NotificationEventCode } from "./notificationCatalog";

export type DispatchDependencies = { claims: IssueClaimDao; settings: NotificationSettingsDao; channels?: NotificationChannelPreferences; relevance: NotificationRelevance; configured: boolean; channelConfigured?: { email: boolean; telegram: boolean }; telegramLinked?: boolean; tokenSecret: string; now: Date };
const DELIVERY_EXPIRY_MS = 24 * 60 * 60 * 1000;

export async function discardReason(delivery: NotificationDelivery, deps: DispatchDependencies): Promise<string | null> {
  if (!(deps.channelConfigured?.[delivery.channel] ?? deps.configured)) return "not_configured";
  if (delivery.channel === "telegram" && !deps.telegramLinked) return "no_address";
  if (delivery.kind === "address_confirmation") return confirmationDiscardReason(delivery, { settings: await deps.settings.get(delivery.userId), tokenSecret: deps.tokenSecret, now: deps.now });
  if (deps.now.getTime() - delivery.createdAt.getTime() > DELIVERY_EXPIRY_MS) return "expired";
  const claim = delivery.projectId && delivery.taskId ? await deps.claims.claimByTask(delivery.projectId, delivery.taskId) : null;
  if (!claim || claim.operatorUserId !== delivery.userId) return "operator_changed";
  const settings = await deps.settings.get(delivery.userId);
  const preferences = await channelPreferences(deps.channels, delivery.userId, delivery.channel);
  if (preferences ? !preferences.enabled : settings && !settings.enabled && delivery.channel === "email") return "disabled";
  const groupEnabled = isEvent(delivery.kind) && (preferences ? preferenceGroupIsEnabled(preferences, delivery.kind) : delivery.channel === "email" && groupIsEnabled(settings, delivery.kind));
  if (!groupEnabled) return "group_off";
  if (delivery.channel === "email" && !settings?.email) return "no_address";
  if (delivery.channel === "telegram" && !preferences) return "disabled";
  if (!await deps.relevance.isStillRelevant(delivery)) return "resolved";
  return null;
}

async function channelPreferences(channels: NotificationChannelPreferences | undefined, userId: string, channel: "email" | "telegram"): Promise<ChannelPreferences | null> {
  if (!channels) return null;
  return (await channels.readChannels(userId))[channel];
}

function preferenceGroupIsEnabled(preferences: ChannelPreferences, kind: NotificationEventCode) {
  return preferences.groups[NOTIFICATION_CATALOG[kind].group];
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
