const BACKGROUND_TASKS_FIELD = "background_tasks";
const TASK_NOTIFICATION_OPENING = "<task-notification>";
const TASK_NOTIFICATION_SUMMARY = /<summary>([\s\S]*?)<\/summary>/;
const FINISHED_BACKGROUND_WORK = "Processo em segundo plano terminou";

export function hasBackgroundWork(hook: Record<string, unknown>): boolean {
  const tasks = hook[BACKGROUND_TASKS_FIELD];
  return Array.isArray(tasks) && tasks.length > 0;
}

export function taskNotificationSummary(prompt: string): string | null {
  if (!prompt.trimStart().startsWith(TASK_NOTIFICATION_OPENING)) return null;
  const summary = TASK_NOTIFICATION_SUMMARY.exec(prompt)?.[1]?.trim();
  return summary ? `${FINISHED_BACKGROUND_WORK}: ${summary}` : FINISHED_BACKGROUND_WORK;
}
