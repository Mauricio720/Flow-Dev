import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { CURRENT_VERSION } from "../../../../application/comprehension/readableExperience";
import type { CatalogStatesQuery, StoredItemState } from "../../../../application/database/dao/comprehensionDao";
import { comprehensionExperiences, comprehensionOpenings, comprehensionRequests } from "../../schema/comprehension";
import type { Database } from "../../client";
import { toStoredRequest } from "./comprehensionMapping";

const partialReading = sql`(${comprehensionExperiences.contractVersion} = ${CURRENT_VERSION} and ${comprehensionExperiences.content}->>'plan' is null)`;
const generated = sql<boolean>`${comprehensionExperiences.content} is not null and not ${partialReading}`;

export async function readCatalogStates(database: Database, input: CatalogStatesQuery): Promise<StoredItemState[]> {
  if (!input.items.length) return [];
  const [experiences, openings] = await Promise.all([currentExperiences(database, input), openedExperiences(database, input)]);
  const requests = await latestTextRequests(database, experiences.map((experience) => experience.id));
  return input.items.map((item) => {
    const current = experiences.find((experience) => experience.profile === item.profile && experience.sourceHash === item.sourceHash) ?? null;
    const openedId = openings.find((opening) => opening.sourceRef === item.ref && opening.generated)?.experienceId ?? null;
    const request = requests.find((row) => row.experienceId === current?.id);
    return { sourceRef: item.ref, current: current ? { id: current.id, generated: current.generated } : null, openedId, request: request ? toStoredRequest(request) : null };
  });
}

function currentExperiences(database: Database, input: CatalogStatesQuery) {
  const hashes = input.items.flatMap((item) => item.sourceHash ? [item.sourceHash] : []);
  if (!hashes.length) return Promise.resolve([]);
  const columns = { id: comprehensionExperiences.id, profile: comprehensionExperiences.profile, sourceHash: comprehensionExperiences.sourceHash, generated };
  return database.select(columns).from(comprehensionExperiences).where(and(eq(comprehensionExperiences.projectId, input.projectId), inArray(comprehensionExperiences.sourceHash, hashes)));
}

function openedExperiences(database: Database, input: CatalogStatesQuery) {
  const columns = { sourceRef: comprehensionOpenings.sourceRef, experienceId: comprehensionOpenings.experienceId, generated };
  const filter = and(eq(comprehensionOpenings.userId, input.userId), eq(comprehensionOpenings.projectId, input.projectId), eq(comprehensionOpenings.sourceType, input.sourceType), inArray(comprehensionOpenings.sourceRef, input.items.map((item) => item.ref)));
  return database.select(columns).from(comprehensionOpenings).innerJoin(comprehensionExperiences, eq(comprehensionExperiences.id, comprehensionOpenings.experienceId)).where(filter);
}

function latestTextRequests(database: Database, experienceIds: string[]) {
  if (!experienceIds.length) return Promise.resolve([]);
  const filter = and(inArray(comprehensionRequests.experienceId, experienceIds), eq(comprehensionRequests.kind, "text"));
  return database.selectDistinctOn([comprehensionRequests.experienceId]).from(comprehensionRequests).where(filter).orderBy(comprehensionRequests.experienceId, desc(comprehensionRequests.createdAt));
}
