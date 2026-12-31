import { vi } from "vitest";

const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 800;
const WIDE_VIEWPORT = 1440;

function pixels(value: string, fallback: number) {
  return value.endsWith("px") ? Number.parseFloat(value) : fallback;
}

class BatchingResizeObserver {
  private pending: ResizeObserverEntry[] = [];
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe(target: Element) {
    if (!this.pending.length) setTimeout(() => this.flush(), 0);
    this.pending.push({ target } as ResizeObserverEntry);
  }
  unobserve() {}
  disconnect() {}
  private flush() {
    this.callback(this.pending.splice(0), this as unknown as ResizeObserver);
  }
}

class ScaleMatrix {
  m22: number;
  constructor(transform?: string) {
    this.m22 = Number(transform?.match(/scale\(([\d.]+)\)/)?.[1] ?? 1);
  }
}

export function mockViewport(width: number) {
  const matches = (query: string) => width >= Number(query.match(/min-width:\s*(\d+)px/)?.[1] ?? Infinity);
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: matches(query), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
}

export function mockReactFlow() {
  mockViewport(WIDE_VIEWPORT);
  vi.stubGlobal("ResizeObserver", BatchingResizeObserver);
  vi.stubGlobal("DOMMatrixReadOnly", ScaleMatrix);
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", { configurable: true, get(this: HTMLElement) { return pixels(this.style.width, CANVAS_WIDTH); } });
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get(this: HTMLElement) { return pixels(this.style.height, CANVAS_HEIGHT); } });
  Object.defineProperty(SVGElement.prototype, "getBBox", { configurable: true, value: () => ({ x: 0, y: 0, width: 0, height: 0 }) });
}
