import { and, eq } from "drizzle-orm";
import type { NotificationContentDao } from "../../../../application/database/dao/notificationContentDao";
import type { Database } from "../../client";
import { projects, taskIssueSnapshots, taskIssueSources, tasks } from "../../schema";

export class DrizzleNotificationContentDao implements NotificationContentDao {
  constructor(private readonly database: Database) {}
  async workContent(projectId: string, taskId: string) {
    const [row] = await this.database.select({ projectName: projects.name, issueNumber: taskIssueSources.issueNumber, snapshotTitle: taskIssueSnapshots.title, taskTitle: tasks.title }).from(tasks).innerJoin(projects, eq(projects.id, tasks.projectId)).innerJoin(taskIssueSources, eq(taskIssueSources.taskId, tasks.id)).leftJoin(taskIssueSnapshots, eq(taskIssueSnapshots.id, taskIssueSources.currentSnapshotId)).where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId))).limit(1);
    if (!row) return null;
    return { projectName: row.projectName, issueNumber: row.issueNumber, issueTitle: row.snapshotTitle ?? row.taskTitle };
  }
}
