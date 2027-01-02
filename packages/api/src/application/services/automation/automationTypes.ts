import type { z } from "zod";
import type { automationConfigSchema } from "../../../schemas/automation";

export type AutomationState = "running" | "paused" | "completed" | "cancelled";
export type AutomationStage = "execution" | "review" | "qa" | "regression" | "publication";
export type AutomationPauseCode = "operator" | "caveats" | "round_limit" | "criteria_blocked" | "stage_failed" | "usage_limit" | "stage_stopped" | "plan_waiting" | "work_changed" | "map_pending";
export type AutomationEventKind = "accepted" | "fix_requested" | "retried" | "paused" | "resumed" | "config_changed";
export type AutomationStageRules = { roundLimit: number; acceptCaveats: boolean };
export type AutomationConfig = z.infer<typeof automationConfigSchema>;
