import { UsageLimitsReadError } from "../../usage-limits/usageLimitsProbe";

const UNRECOGNIZED_FORMAT = "Formato de resposta não reconhecido";
const MILLISECONDS_PER_SECOND = 1000;

export type RawRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is RawRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function unrecognizedFormat() {
  return new UsageLimitsReadError(UNRECOGNIZED_FORMAT);
}

export function finiteNumberOrNull(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function stringOrNull(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

export function isoFromText(value: unknown) {
  const text = stringOrNull(value);
  if (text === null) return null;
  const time = new Date(text).getTime();
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

export function isoFromUnixSeconds(value: unknown) {
  const seconds = finiteNumberOrNull(value);
  return seconds === null ? null : new Date(seconds * MILLISECONDS_PER_SECOND).toISOString();
}
