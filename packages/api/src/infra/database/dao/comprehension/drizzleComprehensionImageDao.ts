import { eq } from "drizzle-orm";
import type { ComprehensionImageDao } from "../../../../application/database/dao/comprehensionImageDao";
import type { Database } from "../../client";
import { comprehensionExperiences, comprehensionImages } from "../../schema/comprehension";
import { imageBytes } from "./comprehensionMapping";

export class DrizzleComprehensionImageDao implements ComprehensionImageDao {
  constructor(private readonly database: Database) {}

  async find(imageId: string) {
    const [row] = await this.database.select({ id: comprehensionImages.id, projectId: comprehensionExperiences.projectId, experienceId: comprehensionImages.experienceId }).from(comprehensionImages).innerJoin(comprehensionExperiences, eq(comprehensionExperiences.id, comprehensionImages.experienceId)).where(eq(comprehensionImages.id, imageId)).limit(1);
    return row ?? null;
  }

  list(experienceId: string) {
    return this.database.select({ id: comprehensionImages.id, illustrationKey: comprehensionImages.illustrationKey, altText: comprehensionImages.altText }).from(comprehensionImages).where(eq(comprehensionImages.experienceId, experienceId));
  }

  async readContent(imageId: string) {
    const [row] = await this.database.select().from(comprehensionImages).where(eq(comprehensionImages.id, imageId)).limit(1);
    return row ? { contentType: row.contentType, bytes: imageBytes(row), altText: row.altText } : null;
  }
}
