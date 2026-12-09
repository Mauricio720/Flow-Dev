"use client";

import { Popover } from "radix-ui";
import { BellIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useNotificationInbox } from "../hooks/useNotificationInbox";
import { INBOX_HEADING, inboxBellLabel } from "../notificationsCopy";
import { NotificationBellPanel } from "./NotificationBellPanel";

const MAX_SHOWN_COUNT = 9;
const OVERFLOW_COUNT = "9+";

export function NotificationBell() {
  const inbox = useNotificationInbox();
  const shown = inbox.unread > MAX_SHOWN_COUNT ? OVERFLOW_COUNT : String(inbox.unread);
  const tone = inbox.unread > 0 ? "bg-ink text-ground" : "text-ink-3";
  return (
    <Popover.Root open={inbox.open} onOpenChange={inbox.changeOpen}>
      <Popover.Trigger asChild>
        <Button variant="ghost" size="sm" aria-label={inboxBellLabel(inbox.unread)}>
          <BellIcon />
          <span aria-hidden="true" className={`min-w-5 rounded-full px-1 text-center font-mono text-xs tabular-nums ${tone}`}>{shown}</span>
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} collisionPadding={12} aria-label={INBOX_HEADING} className="z-50 max-h-[70vh] w-[min(24rem,calc(100vw-1.5rem))] overflow-y-auto rounded-lg border border-line bg-raised shadow-[var(--shadow-raised)]">
          <NotificationBellPanel inbox={inbox} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
