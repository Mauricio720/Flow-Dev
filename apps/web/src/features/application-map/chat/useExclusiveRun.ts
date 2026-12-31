import { useRef, useState } from "react";
import { failureMessage } from "./failureMessage";

export function useExclusiveRun(reload: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  async function run(work: () => Promise<unknown>) {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try { await work(); return true; }
    catch (failure) { setError(failureMessage(failure)); return false; }
    finally {
      await reload();
      inFlight.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}
