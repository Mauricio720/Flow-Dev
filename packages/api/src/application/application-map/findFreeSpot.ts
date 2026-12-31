export type Point = { x: number; y: number };
export type FindFreeSpotInput = { occupied: Point[]; neighbors: Point[] };

const CARD_WIDTH = 260;
const CARD_HEIGHT = 140;
const HORIZONTAL_GAP = 60;
const VERTICAL_GAP = 60;
const RING_LIMIT = 40;

export function findFreeSpot(input: FindFreeSpotInput): Point {
  if (input.occupied.length === 0 && input.neighbors.length === 0) return { x: 0, y: 0 };
  for (const candidate of candidates(input.neighbors)) if (isFree(candidate, input.occupied)) return candidate;
  return findOpenGridPoint(input.occupied);
}

function* candidates(neighbors: Point[]) {
  const anchors = neighbors.length ? neighbors : [{ x: 0, y: 0 }];
  for (let ring = 1; ring <= RING_LIMIT; ring += 1) {
    for (const anchor of anchors) yield* ringPoints(anchor, ring);
  }
}

function ringPoints(anchor: Point, ring: number) {
  const xStep = CARD_WIDTH + HORIZONTAL_GAP;
  const yStep = CARD_HEIGHT + VERTICAL_GAP;
  const result: Point[] = [];
  for (let offset = -ring; offset <= ring; offset += 1) {
    result.push({ x: anchor.x + ring * xStep, y: anchor.y + offset * yStep });
    result.push({ x: anchor.x - ring * xStep, y: anchor.y + offset * yStep });
    if (Math.abs(offset) !== ring) {
      result.push({ x: anchor.x + offset * xStep, y: anchor.y + ring * yStep });
      result.push({ x: anchor.x + offset * xStep, y: anchor.y - ring * yStep });
    }
  }
  return result;
}

function isFree(candidate: Point, occupied: Point[]) {
  return occupied.every((point) => Math.abs(candidate.x - point.x) >= CARD_WIDTH + HORIZONTAL_GAP || Math.abs(candidate.y - point.y) >= CARD_HEIGHT + VERTICAL_GAP);
}

function findOpenGridPoint(occupied: Point[]): Point {
  let index = 1;
  while (true) {
    const candidate = { x: index * (CARD_WIDTH + HORIZONTAL_GAP), y: index * (CARD_HEIGHT + VERTICAL_GAP) };
    if (isFree(candidate, occupied)) return candidate;
    index += 1;
  }
}
