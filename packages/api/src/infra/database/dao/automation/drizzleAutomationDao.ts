import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { AutomationDao, AutomationEventRecord, AutomationNext, AutomationRecord, NewAutomation, NewAutomationEvent } from "../../../../application/database/dao/automationDao";
import type { AutomationEventKind, AutomationPauseCode, AutomationStage, AutomationState } from "../../../../application/services/automation/automationTypes";
import { automationConfigSchema } from "../../../../schemas/automation";
import { TaskError } from "../../../../application/services/tasks/taskErrors";
import type { Database } from "../../client";
import { taskAutomationEvents, taskAutomations } from "../../schema";
import { AutomationPublicationOwner } from "./automationPublicationOwner";

const ACTIVE_STATES = ["running", "paused"];
const STAGE_RULES_SCHEMA = { safeParse(value: unknown) { if (!value || typeof value !== "object") return { success: false as const }; const item = value as Record<string, unknown>; const valid = Number.isInteger(item.roundLimit) && Number(item.roundLimit) >= 1 && Number(item.roundLimit) <= 10 && typeof item.acceptCaveats === "boolean"; return valid ? { success: true as const, data: { roundLimit: Number(item.roundLimit), acceptCaveats: item.acceptCaveats as boolean } } : { success: false as const }; } };

export class DrizzleAutomationDao implements AutomationDao {
  private readonly publicationOwners: AutomationPublicationOwner;
  constructor(private readonly database: Database) { this.publicationOwners = new AutomationPublicationOwner(database); }
  async create(input: NewAutomation) { const config = automationConfigSchema.safeParse(input.config); if (!config.success) throw new TaskError("automation_config_invalid", { message: "A configuração da automação é inválida.", field: config.error.issues[0]?.path.join(".") ?? "config" }); const [row] = await this.database.insert(taskAutomations).values({ ...input, config: config.data }).returning(); return automationRecord(row!); }
  async findActive(taskId: string) { return this.findOne(and(eq(taskAutomations.taskId, taskId), inArray(taskAutomations.state, ACTIVE_STATES))); }
  async findLatest(taskId: string) { return this.findOne(eq(taskAutomations.taskId, taskId), true); }
  async findByRequestKey(userId: string, requestKey: string) { return this.findOne(and(eq(taskAutomations.startedBy, userId), eq(taskAutomations.requestKey, requestKey))); }
  async listForHost(hostId: string) { const rows = await this.database.select().from(taskAutomations).where(and(eq(taskAutomations.hostId, hostId), inArray(taskAutomations.state, ACTIVE_STATES))).orderBy(taskAutomations.createdAt); return rows.map(automationRecord); }
  private async findOne(condition: ReturnType<typeof eq> | ReturnType<typeof and>, latest = false) { const query = this.database.select().from(taskAutomations).where(condition); const [row] = latest ? await query.orderBy(desc(taskAutomations.createdAt)).limit(1) : await query.limit(1); return row ? automationRecord(row) : null; }
  async transition(input: { id: string; revision: number; next: AutomationNext; event?: NewAutomationEvent }) {
    return this.database.transaction(async (tx) => { const [row] = await tx.update(taskAutomations).set({ ...input.next, revision: sql`${taskAutomations.revision} + 1`, updatedAt: new Date() }).where(and(eq(taskAutomations.id, input.id), eq(taskAutomations.revision, input.revision))).returning(); if (!row) return null; if (input.event) await tx.insert(taskAutomationEvents).values({ automationId: input.id, createdAt: new Date(), ...input.event }); return automationRecord(row); });
  }
  async events(automationId: string) { const rows = await this.database.select().from(taskAutomationEvents).where(eq(taskAutomationEvents.automationId, automationId)).orderBy(taskAutomationEvents.createdAt); return rows.map(eventRecord); }
  async roundLimitFor(taskId: string) { const [row] = await this.database.select({ rules: taskAutomations.stageRules }).from(taskAutomations).where(and(eq(taskAutomations.taskId, taskId), inArray(taskAutomations.state, ACTIVE_STATES))).limit(1); if (!row) return null; const parsed = STAGE_RULES_SCHEMA.safeParse(row.rules); if (!parsed.success) throw new TaskError("invalid_stored_content"); return parsed.data.roundLimit; }
  publicationOwner(input: { taskId: string; publicationId: string; requestKey: string }) { return this.publicationOwners.find(input); }
}

function automationRecord(row: typeof taskAutomations.$inferSelect): AutomationRecord {
  const config = automationConfigSchema.safeParse(row.config);
  const rules = STAGE_RULES_SCHEMA.safeParse(row.stageRules);
  if (!config.success || !rules.success) throw new TaskError("invalid_stored_content");
  return { ...row, state: row.state as AutomationState, stage: row.stage as AutomationStage, pauseCode: row.pauseCode as AutomationPauseCode | null, config: config.data, stageRules: rules.data };
}

function eventRecord(row: typeof taskAutomationEvents.$inferSelect): AutomationEventRecord {
  return { ...row, kind: row.kind as AutomationEventKind, stage: row.stage as AutomationStage };
}
