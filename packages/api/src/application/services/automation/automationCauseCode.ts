import { TaskError } from "../tasks/taskErrors";

const SAFE_CODE = /^[A-Za-z0-9_]{2,40}$/;

type CodedError = { code?: unknown; cause?: { code?: unknown } };

export function automationCauseCode(error: unknown) {
  if (error instanceof TaskError) return error.reason;
  const coded = (error ?? {}) as CodedError;
  const code = coded.cause?.code ?? coded.code;
  if (typeof code === "string" && SAFE_CODE.test(code)) return code;
  return error instanceof Error ? error.name : "unknown";
}
