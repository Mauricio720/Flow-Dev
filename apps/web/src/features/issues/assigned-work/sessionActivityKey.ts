import type { TaskDetail } from "./contract";

export const sessionActivityKeyOf = (detail: TaskDetail) => detail.execution.sessions.map((session) => `${session.id}:${session.status}`).join(",");
