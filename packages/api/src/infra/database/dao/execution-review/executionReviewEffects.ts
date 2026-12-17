import type { ReviewEffects } from "../../../../application/database/dao/executionReviewDao";
import type { Database } from "../../client";
import { DrizzleSessionControlDao } from "../terminal/drizzleSessionControlDao";
import { DrizzleSessionMessageDao } from "../terminal/drizzleSessionMessageDao";

export async function applyReviewEffects(database: Database, effects: ReviewEffects) {
  const messages = new DrizzleSessionMessageDao(database);
  const controls = new DrizzleSessionControlDao(database);
  for (const message of effects.messages) {
    const inserted = await messages.insertUserMessage({ sessionId: message.sessionId, content: message.content, requestKey: crypto.randomUUID() });
    if (!inserted.created) throw new Error("execution_review_message_conflict");
  }
  for (const sessionId of effects.endSessionIds) await controls.requestEnd(sessionId, effects.at);
}
