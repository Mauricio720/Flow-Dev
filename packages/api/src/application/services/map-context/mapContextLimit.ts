import { Buffer } from "node:buffer";
import type { MapContextInput, MapContextTarget } from "./mapContextTypes";
import { mapContextContent } from "./mapContextContent";

const MAX_CONTEXT_BYTES = 64 * 1024;
const MAX_CONNECTIONS_PER_TARGET = 50;

export function limitMapContext(input: MapContextInput) {
  const initial = rendered(input);
  if (initial.bytes <= MAX_CONTEXT_BYTES) return initial;
  const withoutNeighborResponsibilities = { ...input, targets: input.targets.map((target) => ({ ...target, includeNeighborResponsibilities: false })) };
  const reduced = rendered(withoutNeighborResponsibilities);
  if (reduced.bytes <= MAX_CONTEXT_BYTES) return reduced;
  const limited = { ...withoutNeighborResponsibilities, targets: withoutNeighborResponsibilities.targets.map(limitConnections) };
  return rendered(limited);
}

function limitConnections(target: MapContextTarget): MapContextTarget {
  if (target.connections.length <= MAX_CONNECTIONS_PER_TARGET) return target;
  return { ...target, connections: target.connections.slice(0, MAX_CONNECTIONS_PER_TARGET), omittedConnections: target.connections.length - MAX_CONNECTIONS_PER_TARGET };
}

function rendered(input: MapContextInput) {
  const content = mapContextContent(input);
  return { input, content, bytes: Buffer.byteLength(content, "utf8") };
}
