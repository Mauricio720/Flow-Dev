import type { TelegramPollStateDao } from "../../database/dao/telegramPollStateDao";
import { TaskError } from "../tasks/taskErrors";
import { TelegramClientError } from "../../notifications/telegramClientError";

const TELEGRAM_POLL_TIMEOUT_SECONDS = 25;
const TELEGRAM_CONFLICT_WAIT_MS = 30_000;
type Log = (event: string, fields?: Record<string, string | null>) => void;
type TelegramUpdateClient = { getUpdates(input: { offset: number; timeoutSeconds: number }): Promise<unknown[]> };

export function createTelegramUpdateLoop(input: { client: TelegramUpdateClient; state: TelegramPollStateDao; handler: { handle(update: unknown): Promise<void> }; clock?: () => Date; log: Log }) {
  const clock = input.clock ?? (() => new Date());
  let nextPollAt = 0;
  return {
    runOnce: async () => {
      if (clock().getTime() < nextPollAt) return;
      const offset = await input.state.readOffset();
      let updates: unknown[];
      try { updates = await input.client.getUpdates({ offset, timeoutSeconds: TELEGRAM_POLL_TIMEOUT_SECONDS }); }
      catch (error) { if (handlePollFailure(error, input.log)) { nextPollAt = clock().getTime() + TELEGRAM_CONFLICT_WAIT_MS; return; } throw error; }
      for (const update of updates) await processUpdate(update, input.handler, input.state, clock);
    },
  };
}

function handlePollFailure(error: unknown, log: Log) {
  if (!(error instanceof TelegramClientError) || error.failure.code !== "conflict") return false;
  log("telegram_polling_conflict");
  return true;
}

async function processUpdate(update: unknown, handler: { handle(update: unknown): Promise<void> }, state: TelegramPollStateDao, clock: () => Date) {
  await handler.handle(update);
  const updateId = updateIdOf(update);
  if (updateId !== null) await state.saveOffset(updateId + 1, clock());
}

function updateIdOf(update: unknown) {
  if (typeof update !== "object" || update === null || !("update_id" in update) || typeof update.update_id !== "number") return null;
  return update.update_id;
}

export async function telegramReply<T>(send: () => Promise<T>, log: Log): Promise<T | undefined> {
  try { return await send(); }
  catch (error) {
    if (!(error instanceof TelegramClientError) || !("transient" in error.failure) || error.failure.transient) throw error;
    log("telegram_reply_failed", { code: error.failure.code });
    return undefined;
  }
}

export function isTelegramAnswerRefusal(error: unknown): boolean {
  if (error instanceof TaskError) return true;
  if (typeof error !== "object" || error === null || !("cause" in error) || error.cause === error) return false;
  return isTelegramAnswerRefusal(error.cause);
}
