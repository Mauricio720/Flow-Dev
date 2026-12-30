import { pathToFileURL } from "node:url";

export function isMainModule(moduleUrl: string) {
  const entry = process.argv[1];
  return entry !== undefined && moduleUrl === pathToFileURL(entry).href;
}

export function shutdownSignal() {
  const abort = new AbortController();
  process.once("SIGINT", () => abort.abort());
  process.once("SIGTERM", () => abort.abort());
  return abort.signal;
}
