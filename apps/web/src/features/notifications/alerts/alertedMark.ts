const KEY_PREFIX = "flow-dev:notifications:alerted-at:";
const LOCK_NAME = "flow-dev-notification-alert";
export const NO_ITEM_MARK = new Date(0).toISOString();

export const alertedMarkKey = (userId: string) => `${KEY_PREFIX}${userId}`;

export async function claimAlert(userId: string, createdAt: string): Promise<boolean> {
  if (!navigator.locks) return advanceMark(userId, createdAt);
  return navigator.locks.request(LOCK_NAME, () => advanceMark(userId, createdAt));
}

export function isRemoteAlert(event: StorageEvent, userId: string) {
  if (event.key !== alertedMarkKey(userId) || !event.oldValue || !event.newValue) return false;
  return isAfter(event.newValue, event.oldValue);
}

function advanceMark(userId: string, createdAt: string) {
  const key = alertedMarkKey(userId);
  const mark = window.localStorage.getItem(key);
  if (mark && !isAfter(createdAt, mark)) return false;
  window.localStorage.setItem(key, createdAt);
  return mark !== null;
}

function isAfter(moment: string, reference: string) {
  return Date.parse(moment) > Date.parse(reference);
}
