export type NotificationWorkContent = { projectName: string; issueNumber: number; issueTitle: string };

export interface NotificationContentDao {
  workContent(projectId: string, taskId: string): Promise<NotificationWorkContent | null>;
}
