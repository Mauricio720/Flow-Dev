import { check, index, integer, jsonb, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users } from "../schema";
import { projectMaps } from "./applicationMap";

export const mapChatMessages = pgTable("map_chat_messages", {
  id: uuid("id").defaultRandom().primaryKey(), mapId: uuid("map_id").notNull().references(() => projectMaps.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }), sequence: integer("sequence").notNull(), role: text("role").notNull(),
  content: text("content").notNull(), requestId: uuid("request_id"), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [unique("map_chat_messages_map_user_sequence_unique").on(table.mapId, table.userId, table.sequence), index("map_chat_messages_user_cursor_idx").on(table.mapId, table.userId, table.sequence), check("map_chat_messages_role_check", sql`${table.role} in ('user','assistant','system')`), check("map_chat_messages_content_check", sql`char_length(${table.content}) between 1 and 4000`)]);

export const mapChatRequests = pgTable("map_chat_requests", {
  id: uuid("id").defaultRandom().primaryKey(), mapId: uuid("map_id").notNull().references(() => projectMaps.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }), requestKey: text("request_key").notNull(), hostId: text("host_id").notNull(),
  context: jsonb("context").notNull(), state: text("state").default("queued").notNull(), result: jsonb("result"), removal: jsonb("removal"), removalState: text("removal_state"),
  reason: text("reason"), provider: text("provider"), model: text("model"), effort: text("effort"), attempts: integer("attempts").default(0).notNull(),
  fence: integer("fence").default(0).notNull(), leaseUntil: timestamp("lease_until", { withTimezone: true }), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }), finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (table) => [
  unique("map_chat_requests_user_key_unique").on(table.userId, table.requestKey),
  uniqueIndex("map_chat_requests_active_unique").on(table.mapId, table.userId).where(sql`${table.state} in ('queued','running')`),
  index("map_chat_requests_host_state_created_idx").on(table.hostId, table.state, table.createdAt),
  check("map_chat_requests_state_check", sql`${table.state} in ('queued','running','done','failed','cancelled')`),
  check("map_chat_requests_removal_state_check", sql`${table.removalState} is null or ${table.removalState} in ('pending','confirmed','discarded')`),
  check("map_chat_requests_attempts_check", sql`${table.attempts} between 0 and 2`), check("map_chat_requests_fence_check", sql`${table.fence} >= 0`),
]);
