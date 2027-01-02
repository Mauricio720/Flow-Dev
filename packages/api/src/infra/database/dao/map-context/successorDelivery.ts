import { desc, eq } from "drizzle-orm";
import { taskMapContextDeliveries } from "../../schema";
import type { Database } from "../../client";

export async function copyMapContextDelivery(database: Database, input: { oldSessionId: string; successorId: string }) {
  const [delivery] = await database.select({ contextId: taskMapContextDeliveries.contextId, missingGuides: taskMapContextDeliveries.missingGuides }).from(taskMapContextDeliveries).where(eq(taskMapContextDeliveries.sessionId, input.oldSessionId)).orderBy(desc(taskMapContextDeliveries.deliveredAt), desc(taskMapContextDeliveries.id)).limit(1);
  if (!delivery) return false;
  await database.insert(taskMapContextDeliveries).values({ contextId: delivery.contextId, sessionId: input.successorId, missingGuides: delivery.missingGuides });
  return true;
}
