import { describe, expect, it } from "vitest";
import { findFreeSpot } from "./findFreeSpot";

const CARD_WIDTH = 260;
const CARD_HEIGHT = 140;

function overlaps(left: { x: number; y: number }, right: { x: number; y: number }) {
  return Math.abs(left.x - right.x) < CARD_WIDTH && Math.abs(left.y - right.y) < CARD_HEIGHT;
}

describe("findFreeSpot", () => {
  it("V-09a returns the initial position for an empty level", () => {
    expect(findFreeSpot({ occupied: [], neighbors: [] })).toEqual({ x: 0, y: 0 });
  });

  it("V-09b places a new figure beside a connected neighbor without overlap", () => {
    const linked = { x: 0, y: 0 };
    const unrelated = { x: 1400, y: 0 };
    const spot = findFreeSpot({ occupied: [linked, unrelated], neighbors: [linked] });
    expect(overlaps(spot, linked)).toBe(false);
    expect(overlaps(spot, unrelated)).toBe(false);
    expect(Math.hypot(spot.x - linked.x, spot.y - linked.y)).toBeLessThan(Math.hypot(spot.x - unrelated.x, spot.y - unrelated.y));
  });

  it("V-09c finds an open non-overlapping position when every neighbor slot is occupied", () => {
    const neighbors = [{ x: 0, y: 0 }];
    const occupied = Array.from({ length: 20 }, (_, index) => ({ x: (index % 5) * 320, y: Math.floor(index / 5) * 200 }));
    const spot = findFreeSpot({ occupied, neighbors });
    expect(occupied.every((point) => !overlaps(spot, point))).toBe(true);
  });
});
