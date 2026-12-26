import { requestKeyOf } from "../review/reviewRequestKeys";

const AUTOMATION_REQUEST_PREFIX = "automation";

export function automationRequestKey(input: { automationId: string; sequence: number }) {
  return requestKeyOf(`${AUTOMATION_REQUEST_PREFIX}:${input.automationId}:${input.sequence}`);
}
