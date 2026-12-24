export interface ComprehensionImageDao {
  find(imageId: string): Promise<{ id: string; projectId: string; experienceId: string } | null>;
  list(experienceId: string): Promise<{ id: string; illustrationKey: string; altText: string }[]>;
  readContent(imageId: string): Promise<{ contentType: string; bytes: Uint8Array; altText: string } | null>;
}
