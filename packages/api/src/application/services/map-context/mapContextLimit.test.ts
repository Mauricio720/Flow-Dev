import { describe, expect, it } from "vitest";
import type { MapContextInput, MapContextTarget } from "./mapContextTypes";
import { limitMapContext } from "./mapContextLimit";
import { entity, target } from "./mapContextTestFixtures";

const context = (targets: MapContextTarget[]): MapContextInput => ({ issueNumber: 12, targets });

describe("limitMapContext", () => {
  it("keeps all 51 connections when the full context is within 64 KB", () => {
    const links = connections(51, (index) => `Banco ${index}`);
    const result = limitMapContext(context([target(entity("api", "API"), { connections: links })]));
    expect(result.bytes).toBeLessThanOrEqual(64 * 1024);
    expect(result.content).toContain("Banco 50");
    expect(result.input.targets[0]!.connections).toHaveLength(51);
  });

  it("removes neighbor responsibilities before removing any connection", () => {
    const links = connections(51, (index) => `Banco ${index}`, "R".repeat(2_000));
    const result = limitMapContext(context([target(entity("api", "API"), { connections: links })]));
    expect(result.bytes).toBeLessThanOrEqual(64 * 1024);
    expect(result.content).toContain("Banco 50");
    expect(result.content).not.toContain("R".repeat(100));
    expect(result.input.targets[0]!.connections).toHaveLength(51);
  });

  it("keeps 50 connections and reports the one omitted when the remainder is still too large", () => {
    const first = target(entity("first", "First"), { number: 1, connections: connections(50, (index) => `${index} ${"A".repeat(1_500)}`) });
    const second = target(entity("second", "Second"), { number: 2, connections: connections(51, (index) => `${index} ${"B".repeat(1_500)}`) });
    const result = limitMapContext(context([first, second]));
    expect(result.bytes).toBeGreaterThan(64 * 1024);
    expect(result.input.targets.map((item) => item.connections.length)).toEqual([50, 50]);
    expect(result.content).toContain("1 conexão não mostrada");
    expect(result.content).not.toContain(`50 ${"B".repeat(1_500)}`);
  });
});

function connections(size: number, nameOf: (index: number) => string, responsibility = "Responsabilidade comum") {
  return Array.from({ length: size }, (_, index) => ({ connection: { id: `edge-${index}`, sourceId: "api", targetId: `target-${index}`, type: "writes" as const, direction: "forward" as const, protocol: "SQL", evidence: null, version: 1, removedAt: null }, source: entity("api", "API"), target: entity(`target-${index}`, nameOf(index), { type: "database", responsibility }) }));
}
