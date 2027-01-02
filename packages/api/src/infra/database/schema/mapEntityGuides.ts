import { check, foreignKey, index, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { mapEntities, projectMaps } from "./applicationMap";
import { users } from "../schema";

export const mapEntityGuides = pgTable("map_entity_guides", {
  id: uuid("id").defaultRandom().primaryKey(),
  mapId: uuid("map_id").notNull().references(() => projectMaps.id, { onDelete: "cascade" }),
  entityId: uuid("entity_id").notNull(),
  kind: text("kind").notNull(),
  name: text("name").notNull(),
  path: text("path").notNull(),
  otherPaths: text("other_paths").array().notNull().default([]),
  createdByUserId: uuid("created_by_user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  foreignKey({ columns: [table.mapId, table.entityId], foreignColumns: [mapEntities.mapId, mapEntities.id], name: "map_entity_guides_entity_fk" }).onDelete("cascade"),
  check("map_entity_guides_kind_check", sql`${table.kind} in ('skill','rule','spec')`),
  unique("map_entity_guides_unique").on(table.entityId, table.kind, table.path),
  index("map_entity_guides_map_entity_idx").on(table.mapId, table.entityId),
]);
