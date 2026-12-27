export type DocumentText = { path: string; content: string };
export type PlannedFile = DocumentText & { artifactId: string };
export type ReportKind = "review" | "qa" | "regression";
export type ReportText = DocumentText & { kind: ReportKind };
export type DocumentKey = { taskId: string; id: string };
export type DocumentWork = { projectId: string; taskId: string };

export interface WorkDocumentDao {
  taskInProject(work: DocumentWork): Promise<boolean>;
  sessionWork(sessionId: string): Promise<DocumentWork | null>;
  spec(key: DocumentKey): Promise<DocumentText | null>;
  specIds(taskId: string, paths: string[]): Promise<string[]>;
  criteria(key: DocumentKey): Promise<DocumentText | null>;
  criteriaIds(taskId: string, paths: string[]): Promise<string[]>;
  plannedTask(key: DocumentKey): Promise<DocumentText | null>;
  plannedTaskIds(taskId: string, paths: string[]): Promise<string[]>;
  plannedFolder(taskId: string, folder: string): Promise<PlannedFile[]>;
  report(key: DocumentKey): Promise<ReportText | null>;
}
