import { useEffect, useRef } from "react";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Button } from "@/components/ui/button";
import { activeEntities } from "../mapProjection";
import { ChatExamples } from "./ChatExamples";
import { ChatMessages } from "./ChatMessages";
import { CHAT_FAILED, CHAT_LOADING, RETRY } from "./chatCopy";
import { latestRequest } from "./chatOutcome";
import type { MapChatProps } from "./MapChat";
import { RemovalCard } from "./RemovalCard";
import { RequestFailure } from "./RequestFailure";
import { RequestProgress } from "./RequestProgress";

function useFollowEnd(dependency: unknown) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = end.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [dependency]);
  return end;
}

function ChatStatus({ projectId, chat, map, onMapChanged }: MapChatProps) {
  const latest = latestRequest(chat.chat);
  const readOnly = map.readOnlyReason !== null;
  const reloadAll = async () => {
    onMapChanged();
    await chat.reload();
  };
  return (
    <>
      {chat.chat?.active ? <RequestProgress request={chat.chat.active} busy={chat.busy} onCancel={(id) => void chat.cancel(id)} /> : null}
      {latest?.state === "failed" ? <RequestFailure projectId={projectId} request={latest} disabled={chat.busy || readOnly} onRetry={(id) => void chat.retry(id)} /> : null}
      {chat.chat?.removal ? <RemovalCard key={chat.chat.removal.requestId} projectId={projectId} pending={chat.chat.removal} readOnly={readOnly} onResolved={reloadAll} /> : null}
    </>
  );
}

export function ChatFeed(props: MapChatProps) {
  const { chat, map, onDraft, onOpenItem } = props;
  const box = useFollowEnd(chat.chat?.messages.length);
  const showExamples = !activeEntities(map).size && map.readOnlyReason === null;
  return (
    <div ref={box} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
      {showExamples ? <ChatExamples onPick={onDraft} /> : null}
      {!chat.chat && !chat.failed ? <LoadingSkeleton label={CHAT_LOADING} shape="rows" /> : null}
      {chat.failed ? <div role="alert" className="space-y-2"><p className="text-sm text-state-error-ink">{CHAT_FAILED}</p><Button type="button" size="sm" variant="outline" onClick={() => void chat.reload()}>{RETRY}</Button></div> : null}
      {chat.chat ? <ChatMessages chat={chat.chat} map={map} onOpen={onOpenItem} /> : null}
      <ChatStatus {...props} />
    </div>
  );
}
