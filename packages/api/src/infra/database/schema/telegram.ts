import { bigint, check, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users } from "../schema";
import { taskTerminalRequests } from "./tasks/terminalTables";

export const userTelegramLinks = pgTable("user_telegram_links", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  chatId: bigint("chat_id", { mode: "number" }).notNull().unique(),
  displayName: text("display_name").notNull(),
  linkedAt: timestamp("linked_at", { withTimezone: true }).defaultNow().notNull(),
});

export const telegramLinkCodes = pgTable("telegram_link_codes", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  codeHash: text("code_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const telegramQuestionMessages = pgTable("telegram_question_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id").notNull().references(() => taskTerminalRequests.id, { onDelete: "cascade" }),
  questionKey: text("question_key").notNull(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  chatId: bigint("chat_id", { mode: "number" }).notNull(),
  messageId: bigint("message_id", { mode: "number" }).notNull(),
  promptMessageId: bigint("prompt_message_id", { mode: "number" }),
  draft: jsonb("draft").notNull().default({ labels: [] }),
  state: text("state").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [unique("telegram_question_messages_chat_message_unique").on(table.chatId, table.messageId), unique("telegram_question_messages_request_question_chat_unique").on(table.requestId, table.questionKey, table.chatId), check("telegram_question_messages_state_check", sql`${table.state} in ('open','answered','closed')`)]);

export const telegramPollState = pgTable("telegram_poll_state", {
  id: integer("id").primaryKey().default(1),
  offset: bigint("offset", { mode: "number" }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [check("telegram_poll_state_singleton_check", sql`${table.id} = 1`)]);
