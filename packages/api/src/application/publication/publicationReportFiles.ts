export type PublicationReportFiles = {
  read(input: { folder: string; publicationId: string }): Promise<string | null>;
  remove(input: { folder: string; publicationId: string }): Promise<void>;
};
