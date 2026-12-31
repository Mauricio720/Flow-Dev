import type { MapView } from "../mapContract";
import { ChatComposer } from "./ChatComposer";
import { CHAT_LABEL } from "./chatCopy";
import { ChatFeed } from "./ChatFeed";
import type { MapChatState } from "./useMapChat";

export type MapChatProps = { projectId: string; chat: MapChatState; map: MapView; draft: string; onDraft: (draft: string) => void; context: ChatContext; onOpenItem: (itemId: string) => void; onMapChanged: () => void };
export type ChatContext = { text: string; levelId: string | null; selected: { kind: "entity" | "connection"; id: string } | null };

export function MapChat(props: MapChatProps) {
  const { chat, map, draft, onDraft, context } = props;
  async function send() {
    const message = draft.trim();
    if (await chat.send({ message, levelId: context.levelId, selected: context.selected })) onDraft("");
  }
  return (
    <section aria-label={CHAT_LABEL} className="flex h-full min-h-0 flex-col">
      <ChatFeed {...props} />
      <ChatComposer draft={draft} onDraft={onDraft} context={context.text} readOnlyReason={map.readOnlyReason} busy={chat.busy} error={chat.error} onSend={() => void send()} />
    </section>
  );
}
