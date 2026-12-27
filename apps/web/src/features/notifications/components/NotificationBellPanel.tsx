import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import type { NotificationInbox } from "../hooks/useNotificationInbox";
import { INBOX_EMPTY_NOTE, INBOX_FAILURE_NOTE, INBOX_HEADING, INBOX_LOAD_MORE_LABEL, INBOX_LOADING_NOTE, INBOX_MARK_ALL_LABEL } from "../notificationsCopy";
import { NotificationBellItem } from "./NotificationBellItem";

const NOTE_CLASS = "border-t border-line px-4 py-6 text-sm text-ink-3";

function PanelNote({ list }: { list: NotificationInbox["list"] }) {
  if (list.phase === "loading") return <LoadingSkeleton label={INBOX_LOADING_NOTE} shape="lines" className="border-t border-line px-4 py-4" />;
  if (list.phase === "failed") return <p role="alert" className={NOTE_CLASS}>{INBOX_FAILURE_NOTE}</p>;
  if (list.items.length === 0) return <p className={NOTE_CLASS}>{INBOX_EMPTY_NOTE}</p>;
  return null;
}

export function NotificationBellPanel({ inbox }: { inbox: NotificationInbox }) {
  const { list } = inbox;
  return (
    <>
      <div className="flex min-h-12 items-center justify-between gap-2 px-4">
        <h2 className="text-[15px] font-semibold text-ink">{INBOX_HEADING}</h2>
        {list.items.length > 0 && <Button variant="ghost" size="sm" onClick={() => void inbox.markAll()}>{INBOX_MARK_ALL_LABEL}</Button>}
      </div>
      <PanelNote list={list} />
      {list.items.length > 0 && (
        <ul aria-label={INBOX_HEADING}>
          {list.items.map((item) => <NotificationBellItem key={item.id} item={item} now={list.loadedAt} onOpen={(chosen) => void inbox.openItem(chosen)} />)}
        </ul>
      )}
      {list.nextCursor && (
        <div className="border-t border-line p-2">
          <Button variant="ghost" size="sm" className="w-full" onClick={() => void inbox.loadMore()}>{INBOX_LOAD_MORE_LABEL}</Button>
        </div>
      )}
    </>
  );
}
