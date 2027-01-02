import { check, foreignKey, index, integer, jsonb, pgTable, primaryKey, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { projects, users } from "../schema";
import { tasks } from "./tasks/records";

export const projectMaps = pgTable("project_maps", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id").notNull().unique().references(() => projects.id, { onDelete: "cascade" }),
  revisionNumber: integer("revision_number").default(0).notNull(),
  layoutVersion: integer("layout_version").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [check("project_maps_revision_check", sql`${table.revisionNumber} >= 0`), check("project_maps_layout_check", sql`${table.layoutVersion} >= 0`)]);

export const mapEntities = pgTable("map_entities", {
  id: uuid("id").defaultRandom().primaryKey(),
  mapId: uuid("map_id").notNull().references(() => projectMaps.id, { onDelete: "cascade" }),
  parentId: uuid("parent_id"), type: text("type").notNull(), name: text("name").notNull(), technology: text("technology"),
  responsibility: text("responsibility"), state: text("state").default("planned").notNull(), codeRefs: jsonb("code_refs").default([]).notNull(),
  version: integer("version").default(1).notNull(), removedAt: timestamp("removed_at", { withTimezone: true }),
}, (table) => [
  unique("map_entities_map_id_id_unique").on(table.mapId, table.id),
  foreignKey({ columns: [table.mapId, table.parentId], foreignColumns: [table.mapId, table.id], name: "map_entities_parent_fk" }).onDelete("cascade"),
  index("map_entities_map_parent_idx").on(table.mapId, table.parentId),
  check("map_entities_type_check", sql`${table.type} in ('frontend','backend','database','worker','queue','external_service')`),
  check("map_entities_state_check", sql`${table.state} in ('planned','identified','inferred','divergent')`),
  check("map_entities_name_check", sql`char_length(${table.name}) between 1 and 80`),
  check("map_entities_technology_check", sql`${table.technology} is null or char_length(${table.technology}) <= 80`),
  check("map_entities_responsibility_check", sql`${table.responsibility} is null or char_length(${table.responsibility}) <= 500`),
  check("map_entities_parent_check", sql`${table.parentId} is null or ${table.parentId} <> ${table.id}`),
  check("map_entities_version_check", sql`${table.version} >= 1`),
]);

export const mapConnections = pgTable("map_connections", {
  id: uuid("id").defaultRandom().primaryKey(), mapId: uuid("map_id").notNull().references(() => projectMaps.id, { onDelete: "cascade" }),
  sourceId: uuid("source_id").notNull(), targetId: uuid("target_id").notNull(), type: text("type").notNull(), direction: text("direction").default("forward").notNull(),
  protocol: text("protocol"), evidence: text("evidence"), version: integer("version").default(1).notNull(), removedAt: timestamp("removed_at", { withTimezone: true }),
}, (table) => [
  unique("map_connections_map_id_id_unique").on(table.mapId, table.id),
  foreignKey({ columns: [table.mapId, table.sourceId], foreignColumns: [mapEntities.mapId, mapEntities.id], name: "map_connections_source_fk" }).onDelete("cascade"),
  foreignKey({ columns: [table.mapId, table.targetId], foreignColumns: [mapEntities.mapId, mapEntities.id], name: "map_connections_target_fk" }).onDelete("cascade"),
  check("map_connections_type_check", sql`${table.type} in ('calls','reads','writes','publishes','consumes','depends_on')`),
  check("map_connections_direction_check", sql`${table.direction} in ('forward','both')`),
  check("map_connections_endpoints_check", sql`${table.sourceId} <> ${table.targetId}`),
  check("map_connections_protocol_check", sql`${table.protocol} is null or char_length(${table.protocol}) <= 40`),
  check("map_connections_evidence_check", sql`${table.evidence} is null or char_length(${table.evidence}) <= 500`),
  check("map_connections_version_check", sql`${table.version} >= 1`),
]);

export const mapPositions = pgTable("map_positions", {
  view: text("view").notNull(), entityId: uuid("entity_id").notNull().references(() => mapEntities.id, { onDelete: "cascade" }),
  x: integer("x").notNull(), y: integer("y").notNull(),
}, (table) => [primaryKey({ columns: [table.view, table.entityId], name: "map_positions_pk" }), check("map_positions_view_check", sql`${table.view} = 'system_design'`)]);

export const mapRevisions = pgTable("map_revisions", {
  id: uuid("id").defaultRandom().primaryKey(), mapId: uuid("map_id").notNull().references(() => projectMaps.id, { onDelete: "cascade" }),
  number: integer("number").notNull(), itemKind: text("item_kind").notNull(), itemId: uuid("item_id").notNull(), action: text("action").notNull(),
  before: jsonb("before"), after: jsonb("after"), authorUserId: uuid("author_user_id").references(() => users.id, { onDelete: "set null" }),
  requestId: uuid("request_id"), taskId: uuid("task_id").references(() => tasks.id, { onDelete: "set null" }), createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [unique("map_revisions_map_number_unique").on(table.mapId, table.number), index("map_revisions_map_item_idx").on(table.mapId, table.itemId, table.number), check("map_revisions_action_check", sql`${table.action} in ('created','updated','removed','restored')`)]);
