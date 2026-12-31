import type { MapChatProps } from "./MapChat";

export async function sendDraft({ chat, draft, onDraft, context }: Pick<MapChatProps, "chat" | "draft" | "onDraft" | "context">) {
  const sent = await chat.send({ message: draft.trim(), levelId: context.levelId, selected: context.selected });
  if (sent) onDraft("");
}
