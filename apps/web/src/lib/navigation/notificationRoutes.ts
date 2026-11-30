export const NOTIFICATIONS_PATH = "/settings/notifications";
export const NOTIFICATION_CONFIRM_PATH = `${NOTIFICATIONS_PATH}/confirm`;
export const NOTIFICATION_UNSUBSCRIBE_PATH = "/notifications/unsubscribe";
const NOTIFICATION_TOKEN_PATTERN = /^[0-9a-f]{64}$/;

export function isNotificationToken(value: string | undefined): value is string {
  return value !== undefined && NOTIFICATION_TOKEN_PATTERN.test(value);
}

export function notificationConfirmPath(token: string) {
  return `${NOTIFICATION_CONFIRM_PATH}?token=${token}`;
}
