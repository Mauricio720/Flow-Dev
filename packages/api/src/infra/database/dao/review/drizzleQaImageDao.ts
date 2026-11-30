import { and, eq, isNotNull, isNull } from "drizzle-orm";
import type { QaImageDao, NewQaImage, QaImageReader } from "../../../../application/database/dao/qaImageDao";
import type { Database } from "../../client";
import { taskQaImages } from "../../schema";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class DrizzleQaImageDao implements QaImageDao, QaImageReader {
  constructor(private readonly database: Database) {}

  async insert(images: NewQaImage[]) {
    if (images.length === 0) return [];
    return this.database.insert(taskQaImages).values(images).returning({ id: taskQaImages.id, sourcePath: taskQaImages.sourcePath });
  }

  async projectId(imageId: string) {
    if (!UUID_PATTERN.test(imageId)) return null;
    const [image] = await this.database.select({ projectId: taskQaImages.projectId }).from(taskQaImages).where(and(eq(taskQaImages.id, imageId), isNull(taskQaImages.failure), isNotNull(taskQaImages.content), isNotNull(taskQaImages.contentType))).limit(1);
    return image?.projectId ?? null;
  }

  async readContent(imageId: string) {
    if (!UUID_PATTERN.test(imageId)) return null;
    const [image] = await this.database.select({ id: taskQaImages.id, projectId: taskQaImages.projectId, contentType: taskQaImages.contentType, content: taskQaImages.content }).from(taskQaImages).where(and(eq(taskQaImages.id, imageId), isNull(taskQaImages.failure), isNotNull(taskQaImages.content), isNotNull(taskQaImages.contentType))).limit(1);
    if (!image?.content || !image.contentType) return null;
    return { id: image.id, projectId: image.projectId, content: image.content, contentType: image.contentType as "image/png" | "image/jpeg" | "image/gif" | "image/webp" };
  }
}
