import { check, customType, index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { projects } from "../../schema";
import { taskReviewRounds } from "./reviewCycles";
import { tasks } from "./records";

const bytea = customType<{ data: Uint8Array; driverData: Buffer }>({ dataType: () => "bytea", toDriver: (value) => Buffer.from(value), fromDriver: (value) => new Uint8Array(value) });

export const taskQaImages = pgTable("task_qa_images", {
  id: uuid("id").defaultRandom().primaryKey(),
  roundId: uuid("round_id").notNull().references(() => taskReviewRounds.id, { onDelete: "cascade" }),
  taskId: uuid("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "restrict" }),
  sourcePath: text("source_path").notNull(),
  failure: text("failure"),
  contentType: text("content_type"),
  byteSize: integer("byte_size"),
  sha256: text("sha256"),
  content: bytea("content"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  check("task_qa_images_failure_check", sql`${table.failure} is null or ${table.failure} in ('outside','not_found','not_image','too_large','limit')`),
  check("task_qa_images_content_type_check", sql`${table.contentType} is null or ${table.contentType} in ('image/png','image/jpeg','image/gif','image/webp')`),
  check("task_qa_images_content_size_check", sql`${table.content} is null or (${table.byteSize} between 1 and 5242880 and ${table.byteSize} = octet_length(${table.content}))`),
  check("task_qa_images_failure_content_check", sql`(${table.failure} is null) = (${table.content} is not null)`),
  unique("task_qa_images_round_source_unique").on(table.roundId, table.sourcePath),
  index("task_qa_images_task_round_idx").on(table.taskId, table.roundId),
]);
