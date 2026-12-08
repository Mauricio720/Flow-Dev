import { formatRelativeMoment } from "../formatRelativeMoment";
import { INBOX_RESOLVED_LABEL, INBOX_UNREAD_LABEL } from "../notificationsCopy";
import type { InboxItem } from "../types";

type Props = { item: InboxItem; now: number; onOpen: (item: InboxItem) => void };

export function NotificationBellItem({ item, now, onOpen }: Props) {
  const unread = !item.readAt;
  return (
    <li className="border-t border-line">
      <button type="button" onClick={() => onOpen(item)} className="flex w-full items-start gap-2.5 px-4 py-3 text-left hover:bg-ink/5">
        <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${unread ? "bg-ink" : "bg-transparent"}`} />
        <span className="min-w-0 flex-1">
          <span className={`block text-sm ${unread ? "font-medium text-ink" : "text-ink-2"}`}>{`#${item.issueNumber} ${item.issueTitle}: ${item.subject}`}</span>
          <span className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-ink-3">
            <span>{item.projectName}</span>
            <span>{formatRelativeMoment(item.createdAt, now)}</span>
            {item.resolvedAt && <span className="font-medium">{INBOX_RESOLVED_LABEL}</span>}
            {unread && <span className="sr-only">{INBOX_UNREAD_LABEL}</span>}
          </span>
        </span>
      </button>
    </li>
  );
}
