import type { QaImageFailure } from "../../services/review/qaImageRefs";

export type NewQaImage = {
  roundId: string;
  taskId: string;
  projectId: string;
  sourcePath: string;
  failure: QaImageFailure | null;
  contentType: "image/png" | "image/jpeg" | "image/gif" | "image/webp" | null;
  byteSize: number | null;
  sha256: string | null;
  content: Uint8Array | null;
};

export type QaImageRefRecord = { id: string; sourcePath: string };
export type QaImageContent = { id: string; projectId: string; contentType: "image/png" | "image/jpeg" | "image/gif" | "image/webp"; content: Uint8Array };

export interface QaImageWriter {
  insert(images: NewQaImage[]): Promise<QaImageRefRecord[]>;
}

export interface QaImageReader {
  projectId(imageId: string): Promise<string | null>;
  readContent(imageId: string): Promise<QaImageContent | null>;
}

export interface QaImageDao extends QaImageWriter {}
