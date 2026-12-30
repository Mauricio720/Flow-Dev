import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const DEFAULT_POOL_SIZE = 5;
const databaseUrl = process.env.DATABASE_URL;
export const sql = databaseUrl ? postgres(databaseUrl, { max: Number(process.env.DATABASE_POOL_MAX) || DEFAULT_POOL_SIZE }) : null;
export const db = sql ? drizzle(sql, { schema }) : null;
export type Database = NonNullable<typeof db>;

export function requireDatabase() {
  if (!db) throw new Error("DATABASE_URL is required for database operations");
  return db;
}

export function requireSql() {
  if (!sql) throw new Error("DATABASE_URL is required for database operations");
  return sql;
}
