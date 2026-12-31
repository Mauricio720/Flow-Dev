import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { MapChatMessage, MapChatRead, MapView } from "../mapContract";
import { ASSISTANT, CANCELLED, YOU } from "./chatCopy";
import { latestRequest } from "./chatOutcome";
import { RequestResult } from "./RequestResult";

export function ChatMessage({ message, result }: { message: MapChatMessage; result?: ReactNode }) {
  if (message.role === "system") return <li className="rounded-md bg-state-attention-wash px-3 py-1.5 text-xs text-state-attention-ink">{message.content}</li>;
  const mine = message.role === "user";
  return (
    <li className={cn("max-w-[92%] space-y-1 rounded-lg px-3 py-2", mine ? "self-end bg-project-wash" : "self-start border border-line bg-surface")}>
      <p className="text-xs text-ink-3">{mine ? YOU : ASSISTANT}</p>
      {result}
      <p className="text-sm break-words whitespace-pre-wrap text-ink">{message.content}</p>
    </li>
  );
}

type Props = { chat: MapChatRead; map: MapView; onOpen: (itemId: string) => void };

function UnansweredOutcome({ chat, map, onOpen }: Props) {
  const latest = latestRequest(chat);
  if (latest?.state === "cancelled") return <li className="text-xs text-ink-3">{CANCELLED}</li>;
  if (latest?.state !== "done" || !latest.result) return null;
  if (chat.messages.some((message) => message.role === "assistant" && message.requestId === latest.id)) return null;
  return <li><RequestResult map={map} result={latest.result} onOpen={onOpen} /></li>;
}

export function ChatMessages({ chat, map, onOpen }: Props) {
  const results = new Map(chat.requests.map((request) => [request.id, request.result]));
  return (
    <ul className="flex flex-col gap-3">
      {chat.messages.map((message) => {
        const result = message.role === "assistant" && message.requestId ? results.get(message.requestId) : null;
        return <ChatMessage key={message.id} message={message} result={result ? <RequestResult map={map} result={result} onOpen={onOpen} /> : null} />;
      })}
      <UnansweredOutcome chat={chat} map={map} onOpen={onOpen} />
    </ul>
  );
}
