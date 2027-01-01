import { check, foreignKey, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { mapConnections, mapEntities, projectMaps } from "./applicationMap";
import { tasks } from "./tasks/records";
import { users } from "../schema";

export const taskMapLinks = pgTable("task_map_links", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "restrict" }),
  mapId: uuid("map_id").notNull().references(() => projectMaps.id, { onDelete: "restrict" }),
  entityId: uuid("entity_id"),
  connectionId: uuid("connection_id"),
  operation: text("operation").notNull(),
  intent: text("intent").notNull(),
  baseRevision: integer("base_revision").notNull(),
  version: integer("version").default(1).notNull(),
  createdByUserId: uuid("created_by_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  updatedByUserId: uuid("updated_by_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  foreignKey({ columns: [table.mapId, table.entityId], foreignColumns: [mapEntities.mapId, mapEntities.id], name: "task_map_links_entity_fk" }).onDelete("restrict"),
  foreignKey({ columns: [table.mapId, table.connectionId], foreignColumns: [mapConnections.mapId, mapConnections.id], name: "task_map_links_connection_fk" }).onDelete("restrict"),
  check("task_map_links_item_check", sql`(${table.entityId} is not null)::integer + (${table.connectionId} is not null)::integer = 1`),
  check("task_map_links_operation_check", sql`${table.operation} in ('create','change','remove','investigate')`),
  check("task_map_links_intent_check", sql`char_length(${table.intent}) between 1 and 500`),
  check("task_map_links_base_revision_check", sql`${table.baseRevision} >= 0`),
  check("task_map_links_version_check", sql`${table.version} >= 1`),
  uniqueIndex("task_map_links_task_entity_unique").on(table.taskId, table.entityId).where(sql`${table.entityId} is not null`),
  uniqueIndex("task_map_links_task_connection_unique").on(table.taskId, table.connectionId).where(sql`${table.connectionId} is not null`),
  index("task_map_links_entity_created_idx").on(table.entityId, table.createdAt, table.id),
  index("task_map_links_connection_created_idx").on(table.connectionId, table.createdAt, table.id),
]);
