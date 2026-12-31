import { describe, expect, it } from "vitest";
import { connectionFixture, entityFixture, mapFixture, shopMap } from "@/test/applicationMap";
import { projectLevel, type LevelProjection } from "./mapProjection";

const ids = (items: { id: string }[]) => items.map((item) => item.id);
const ends = ({ lines }: LevelProjection) => lines.map((line) => [line.sourceId, line.targetId]);

describe("level projection", () => {
  it("V-10a draws a connection into an inner level between the two figures of the main level", () => {
    const level = projectLevel(shopMap(), null);
    expect(ids(level.figures)).toEqual(["frontend", "backend"]);
    expect(ends(level)).toEqual([["frontend", "backend"]]);
    expect(level.outsiders).toEqual([]);
  });

  it("V-10b links the inner service to the outside figure of the frontend", () => {
    const level = projectLevel(shopMap(), "backend");
    expect(ids(level.figures)).toEqual(["orders"]);
    expect(ids(level.outsiders)).toEqual(["frontend"]);
    expect(ends(level)).toEqual([["frontend", "orders"]]);
  });

  it("V-10c represents an end two levels below by the figure that contains it", () => {
    const map = shopMap();
    const deep = entityFixture("repository", { parentId: "orders" });
    const level = projectLevel({ ...map, entities: [...map.entities, deep], connections: [connectionFixture("deep", ["repository", "frontend"])] }, null);
    expect(ends(level)).toEqual([["backend", "frontend"]]);
  });

  it("V-10d draws nothing when both ends fall on one figure or neither is inside the level", () => {
    const entities = [...shopMap().entities, entityFixture("billing", { parentId: "backend" })];
    const inside = mapFixture({ entities, connections: [connectionFixture("internal", ["orders", "billing"])] });
    expect(projectLevel(inside, null).lines).toEqual([]);
    const outside = shopMap({ connections: [connectionFixture("root", ["frontend", "backend"])] });
    expect(projectLevel(outside, "orders")).toEqual({ figures: [], outsiders: [], lines: [] });
  });

  it("V-10e groups two inner connections of the same pair and keeps direct ones apart", () => {
    const entities = [...shopMap().entities, entityFixture("billing", { parentId: "backend" })];
    const grouped = mapFixture({ entities, connections: [connectionFixture("c1", ["frontend", "orders"]), connectionFixture("c2", ["frontend", "billing"])] });
    expect(projectLevel(grouped, null).lines).toMatchObject([{ sourceId: "frontend", targetId: "backend", connectionIds: ["c1", "c2"] }]);
    const direct = shopMap({ connections: [connectionFixture("c3", ["frontend", "backend"]), connectionFixture("c4", ["frontend", "backend"], { type: "reads" })] });
    expect(projectLevel(direct, null).lines.map((line) => line.connectionIds)).toEqual([["c3"], ["c4"]]);
  });

  it("V-10f hides a parent and child connection above and shows the parent as outside inside it", () => {
    const map = shopMap({ connections: [connectionFixture("child", ["backend", "orders"])] });
    expect(projectLevel(map, null).lines).toEqual([]);
    const inside = projectLevel(map, "backend");
    expect(ids(inside.outsiders)).toEqual(["backend"]);
    expect(ends(inside)).toEqual([["backend", "orders"]]);
  });

  it("V-10g keeps both senses of a two-way connection and of opposite grouped ones", () => {
    const twoWay = shopMap({ connections: [connectionFixture("c5", ["frontend", "backend"], { direction: "both" })] });
    expect(projectLevel(twoWay, null).lines[0]?.bothWays).toBe(true);
    const opposite = shopMap({ connections: [connectionFixture("c1", ["frontend", "orders"]), connectionFixture("c2", ["orders", "frontend"])] });
    expect(projectLevel(opposite, null).lines[0]?.bothWays).toBe(true);
    expect(projectLevel(shopMap(), null).lines[0]?.bothWays).toBe(false);
  });

  it("ignores removed entities and connections", () => {
    const map = shopMap({ connections: [connectionFixture("gone", ["frontend", "backend"], { removedAt: "2026-12-30T12:00:00.000Z" })] });
    const removed = entityFixture("old", { removedAt: "2026-12-30T12:00:00.000Z" });
    const level = projectLevel({ ...map, entities: [...map.entities, removed] }, null);
    expect(ids(level.figures)).toEqual(["frontend", "backend"]);
    expect(level.lines).toEqual([]);
  });
});
