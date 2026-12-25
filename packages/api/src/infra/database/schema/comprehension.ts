import { check, index, integer, jsonb, pgTable, primaryKey, text, timestamp, unique, uniqueIndex, uuid, customType } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { projects, users } from "../schema";

const bytea = customType<{ data: Uint8Array; driverData: Buffer }>({ dataType: () => "bytea", toDriver: (value) => Buffer.from(value), fromDriver: (value) => new Uint8Array(value) });
const createdAt = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();

export const comprehensionExperiences = pgTable("comprehension_experiences", {
  id: uuid("id").defaultRandom().primaryKey(), projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  profile: text("profile").notNull(), sourceHash: text("source_hash").notNull(), contractVersion: integer("contract_version").notNull(),
  sourceFiles: jsonb("source_files").notNull(), content: jsonb("content"), report: jsonb("report"), agent: text("agent"), model: text("model"), effort: text("effort"),
  generatedAt: timestamp("generated_at", { withTimezone: true }), createdAt: createdAt(),
}, (table) => [unique("comprehension_experiences_project_profile_hash_unique").on(table.projectId, table.profile, table.sourceHash), index("comprehension_experiences_project_idx").on(table.projectId), check("comprehension_experiences_version_check", sql`${table.contractVersion} >= 1`), check("comprehension_experiences_hash_check", sql`char_length(${table.sourceHash}) = 64`)]);

export const comprehensionRequests = pgTable("comprehension_requests", {
  id: uuid("id").defaultRandom().primaryKey(), experienceId: uuid("experience_id").notNull().references(() => comprehensionExperiences.id, { onDelete: "cascade" }),
  sourceType: text("source_type").notNull(), sourceRef: text("source_ref").notNull(), kind: text("kind").notNull(), illustrationKey: text("illustration_key"),
  hostId: text("host_id").notNull(), requestedBy: uuid("requested_by").references(() => users.id, { onDelete: "set null" }), state: text("state").default("queued").notNull(),
  reason: text("reason"), stage: text("stage"), knowledge: jsonb("knowledge"), attempts: integer("attempts").default(0).notNull(), fence: integer("fence").default(0).notNull(), leaseUntil: timestamp("lease_until", { withTimezone: true }),
  createdAt: createdAt(), startedAt: timestamp("started_at", { withTimezone: true }), finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (table) => [index("comprehension_requests_host_kind_idx").on(table.hostId, table.kind, table.state, table.createdAt), uniqueIndex("comprehension_requests_active_unique").on(table.experienceId, table.kind, sql`coalesce(${table.illustrationKey}, '')`).where(sql`${table.state} in ('queued','running')`), check("comprehension_requests_kind_check", sql`${table.kind} in ('text','illustration')`), check("comprehension_requests_state_check", sql`${table.state} in ('queued','running','ready','failed','cancelled')`), check("comprehension_requests_key_check", sql`(${table.kind} = 'text' and ${table.illustrationKey} is null) or (${table.kind} = 'illustration' and ${table.illustrationKey} is not null)`), check("comprehension_requests_attempts_check", sql`${table.attempts} between 0 and 2`), check("comprehension_requests_stage_check", sql`${table.stage} in ('reading','composing')`)]);

export const comprehensionImages = pgTable("comprehension_images", {
  id: uuid("id").defaultRandom().primaryKey(), experienceId: uuid("experience_id").notNull().references(() => comprehensionExperiences.id, { onDelete: "cascade" }),
  illustrationKey: text("illustration_key").notNull(), altText: text("alt_text").notNull(), contentType: text("content_type").default("image/png").notNull(),
  sizeBytes: integer("size_bytes").notNull(), sha256: text("sha256").notNull(), content: bytea("content").notNull(), identity: text("identity"), createdAt: createdAt(),
}, (table) => [unique("comprehension_images_experience_key_unique").on(table.experienceId, table.illustrationKey), check("comprehension_images_size_check", sql`${table.sizeBytes} between 1 and 5242880 and octet_length(${table.content}) = ${table.sizeBytes}`), check("comprehension_images_type_check", sql`${table.contentType} = 'image/png'`), check("comprehension_images_identity_check", sql`char_length(${table.identity}) = 64`)]);

export const comprehensionOpenings = pgTable("comprehension_openings", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }), projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  sourceType: text("source_type").notNull(), sourceRef: text("source_ref").notNull(), experienceId: uuid("experience_id").notNull().references(() => comprehensionExperiences.id, { onDelete: "cascade" }), openedAt: timestamp("opened_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.userId, table.projectId, table.sourceType, table.sourceRef], name: "comprehension_openings_pk" })]);

export type ComprehensionExperience = typeof comprehensionExperiences.$inferSelect;
export type ComprehensionRequest = typeof comprehensionRequests.$inferSelect;
export type ComprehensionImage = typeof comprehensionImages.$inferSelect;
