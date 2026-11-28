export const SESSION_PURPOSES = ["route", "generate_tasks", "plan_item", "review", "review_execute", "publish"] as const;

export type SessionPurposeKind = (typeof SESSION_PURPOSES)[number];
