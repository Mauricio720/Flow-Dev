import { latestRequest } from "./chatOutcome";
import type { MapChatProps } from "./MapChat";
import { RemovalCard } from "./RemovalCard";
import { RequestFailure } from "./RequestFailure";
import { RequestProgress } from "./RequestProgress";

export function ChatStatus({ projectId, chat, map, onMapChanged }: MapChatProps) {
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
