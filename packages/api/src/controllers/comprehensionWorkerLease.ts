import type { ComprehensionClaim, ComprehensionWorkerDao } from "../application/database/dao/comprehensionWorkerDao";

const HEARTBEAT_MS = 15_000;

export type LeaseOptions = { shutdown?: AbortSignal; heartbeatMs?: number };

export function holdComprehensionLease(claims: ComprehensionWorkerDao, claim: ComprehensionClaim, options: LeaseOptions) {
  const abort = new AbortController();
  const stop = () => abort.abort();
  if (options.shutdown?.aborted) stop();
  options.shutdown?.addEventListener("abort", stop, { once: true });
  const timer = setInterval(() => { void claims.heartbeat(claim).then((held) => { if (!held) stop(); }, stop); }, options.heartbeatMs ?? HEARTBEAT_MS);
  const release = () => {
    clearInterval(timer);
    options.shutdown?.removeEventListener("abort", stop);
  };
  return { signal: abort.signal, release };
}
