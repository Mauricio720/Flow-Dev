import type { UnreadLatest } from "../types";

const GRANTED = "granted";

export function showNativeNotification(item: UnreadLatest, onClick: () => void) {
  if (typeof Notification === "undefined" || Notification.permission !== GRANTED) return;
  try {
    const notification = new Notification(`Flow Dev · #${item.issueNumber} ${item.issueTitle}`, { body: item.subject, tag: item.id });
    notification.onclick = () => {
      onClick();
      notification.close();
    };
  } catch {
    return;
  }
}
