import { and, desc, eq, gt, inArray } from "drizzle-orm";
import type { ComprehensionDao, ExperienceKey, OpeningKey, NewTextRequest, NewIllustrationRequest, StoredExperience, StoredRequest, RequestKind, CatalogStatesQuery, SourceKey } from "../../../../application/database/dao/comprehensionDao";
import type { Database } from "../../client";
import { comprehensionExperiences, comprehensionOpenings, comprehensionRequests } from "../../schema/comprehension";
import { enqueueIllustration, enqueueText } from "./comprehensionEnqueue";
import { storedExperience, toStoredRequest } from "./comprehensionMapping";
import { enqueueMissingText, latestGenerated } from "./comprehensionMissingText";
import { readCatalogStates } from "./comprehensionStates";

export class DrizzleComprehensionDao implements ComprehensionDao {
  constructor(private readonly database: Database) {}

  async findByKey(key: ExperienceKey) {
    const [row] = await this.database.select().from(comprehensionExperiences).where(this.keyFilter(key)).limit(1);
    return row ? storedExperience(row) : null;
  }

  async findById(experienceId: string) {
    const [row] = await this.database.select().from(comprehensionExperiences).where(eq(comprehensionExperiences.id, experienceId)).limit(1);
    return row ? storedExperience(row) : null;
  }

  async lastOpened(key: OpeningKey) {
    const [opening] = await this.database.select({ experienceId: comprehensionOpenings.experienceId }).from(comprehensionOpenings).where(and(eq(comprehensionOpenings.userId, key.userId), eq(comprehensionOpenings.projectId, key.projectId), eq(comprehensionOpenings.sourceType, key.sourceType), eq(comprehensionOpenings.sourceRef, key.sourceRef))).limit(1);
    return opening ? this.findById(opening.experienceId) : null;
  }

  async recordOpening(key: OpeningKey, experienceId: string) {
    await this.database.insert(comprehensionOpenings).values({ ...key, experienceId }).onConflictDoUpdate({ target: [comprehensionOpenings.userId, comprehensionOpenings.projectId, comprehensionOpenings.sourceType, comprehensionOpenings.sourceRef], set: { experienceId, openedAt: new Date() } });
  }

  async findOpening(userId: string, experienceId: string) {
    const [row] = await this.database.select().from(comprehensionOpenings).where(and(eq(comprehensionOpenings.userId, userId), eq(comprehensionOpenings.experienceId, experienceId))).limit(1);
    return row ? { userId: row.userId, projectId: row.projectId, sourceType: row.sourceType, sourceRef: row.sourceRef } : null;
  }

  latestGenerated(key: SourceKey) { return latestGenerated(this.database, key); }
  enqueueMissingText(input: NewTextRequest) { return enqueueMissingText(this.database, input); }
  enqueueText(input: NewTextRequest) { return enqueueText(this.database, input); }
  enqueueIllustration(input: NewIllustrationRequest) { return enqueueIllustration(this.database, input); }

  async findRequest(requestId: string) {
    const [row] = await this.database.select().from(comprehensionRequests).where(eq(comprehensionRequests.id, requestId)).limit(1);
    return row ? toStoredRequest(row) : null;
  }

  async cancelQueued(requestId: string) {
    const [row] = await this.database.update(comprehensionRequests).set({ state: "cancelled", finishedAt: new Date() }).where(and(eq(comprehensionRequests.id, requestId), eq(comprehensionRequests.state, "queued"))).returning();
    return row ? toStoredRequest(row) : null;
  }

  async latestRequests(experienceId: string) {
    const rows = await this.database.select().from(comprehensionRequests).where(eq(comprehensionRequests.experienceId, experienceId)).orderBy(desc(comprehensionRequests.createdAt));
    return rows.map(toStoredRequest);
  }

  async hostBusy(input: { hostId: string; kind: RequestKind; now: Date }) {
    const [row] = await this.database.select({ id: comprehensionRequests.id }).from(comprehensionRequests).where(and(eq(comprehensionRequests.hostId, input.hostId), eq(comprehensionRequests.kind, input.kind), eq(comprehensionRequests.state, "running"), gt(comprehensionRequests.leaseUntil, input.now))).limit(1);
    return Boolean(row);
  }

  states(input: CatalogStatesQuery) { return readCatalogStates(this.database, input); }

  private keyFilter(key: ExperienceKey) {
    return and(eq(comprehensionExperiences.projectId, key.projectId), eq(comprehensionExperiences.profile, key.profile), eq(comprehensionExperiences.sourceHash, key.sourceHash));
  }
}
