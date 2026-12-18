export const SESSION_PURPOSES = ["route", "generate_tasks", "plan_item", "review", "review_execute", "publish", "qa", "qa_execute", "manual_test", "execution_review"] as const;

export type SessionPurposeKind = (typeof SESSION_PURPOSES)[number];
