import { UsageLimitsReadError } from "../../application/usage-limits/usageLimitsProbe";

export const USAGE_PROBE_TIMEOUT_MS = 20_000;
const TIMEOUT_MESSAGE = "O provedor não respondeu a tempo";

export type ProbeTimer = (fire: () => void, delayMs: number) => () => void;

export const realProbeTimer: ProbeTimer = (fire, delayMs) => {
  const timer = setTimeout(fire, delayMs);
  return () => clearTimeout(timer);
};

export async function withProbeTimeout<T>(work: Promise<T>, timer: ProbeTimer): Promise<T> {
  let cancel = () => {};
  const expired = new Promise<never>((_resolve, reject) => {
    cancel = timer(() => reject(new UsageLimitsReadError(TIMEOUT_MESSAGE)), USAGE_PROBE_TIMEOUT_MS);
  });
  try {
    return await Promise.race([work, expired]);
  } finally {
    cancel();
  }
}
