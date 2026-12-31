"use client";

import { Popover } from "radix-ui";
import { useRef, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { ChatExamples } from "../chat/ChatExamples";
import { ChatMessages } from "../chat/ChatMessages";
import { ChatStatus } from "../chat/ChatStatus";
import type { MapChatProps } from "../chat/MapChat";
import { sendDraft } from "../chat/sendDraft";
import { activeEntities } from "../mapProjection";
import { ADJUST, ADJUST_ACTIVE, ADJUST_TITLE } from "./adjustCopy";
import { AdjustForm } from "./AdjustForm";
import { followedChat, useFollowedRequest } from "./useFollowedRequest";

type Props = MapChatProps & { panel: { open: boolean; onOpenChange: (open: boolean) => void }; triggerRef: RefObject<HTMLButtonElement | null>; onCreateIssue: (() => void) | null };

function AdjustOutcome(props: MapChatProps & { followedId: string | null }) {
  const { map, onDraft, onOpenItem, followedId } = props;
  const chat = followedChat(props.chat.chat, followedId);
  const showExamples = !followedId && !activeEntities(map).size && map.readOnlyReason === null;
  if (!chat) return null;
  return (
    <div className="max-h-[45vh] space-y-3 overflow-y-auto empty:hidden">
      {showExamples ? <ChatExamples onPick={onDraft} /> : null}
      {chat.messages.length || chat.requests.length ? <ChatMessages chat={chat} map={map} onOpen={onOpenItem} /> : null}
      <ChatStatus {...props} chat={{ ...props.chat, chat }} />
    </div>
  );
}

export function AdjustDialog({ panel, triggerRef, onCreateIssue, ...props }: Props) {
  const { chat, map, draft, onDraft, context } = props;
  const field = useRef<HTMLTextAreaElement>(null);
  const followedId = useFollowedRequest(chat.chat);
  const active = Boolean(chat.chat?.active);
  return (
    <Popover.Root open={panel.open} onOpenChange={panel.onOpenChange}>
      <Popover.Trigger asChild>
        <Button ref={triggerRef} type="button" size="sm" aria-label={active ? ADJUST_ACTIVE : ADJUST} className="shadow-raised">
          {active ? <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-project motion-reduce:animate-none" /> : null}
          {ADJUST}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={8} collisionPadding={12} aria-label={ADJUST_TITLE} onInteractOutside={(event) => event.preventDefault()} onOpenAutoFocus={(event) => { event.preventDefault(); field.current?.focus(); }} className="z-40 max-h-(--radix-popover-content-available-height) w-[min(24rem,calc(100vw-1.5rem))] space-y-3 overflow-y-auto rounded-lg border border-line bg-raised p-3 shadow-raised">
          <h2 className="text-[15px] font-semibold text-ink">{ADJUST_TITLE}</h2>
          <AdjustOutcome {...props} followedId={followedId} />
          <AdjustForm fieldRef={field} draft={draft} onDraft={onDraft} context={context.text} readOnlyReason={map.readOnlyReason} busy={chat.busy} error={chat.error} onSend={() => void sendDraft(props)} onCreateIssue={onCreateIssue} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
