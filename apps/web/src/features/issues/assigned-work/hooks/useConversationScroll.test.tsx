import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConversationScroll } from "../components/ConversationScroll";

const VISIBLE_HEIGHT = 400;
const SCROLL_PROPERTIES = ["scrollHeight", "clientHeight", "scrollTop", "scrollTo"] as const;
const originals = new Map<string, PropertyDescriptor | undefined>();
const tops = new WeakMap<Element, number>();
const resizeCallbacks: (() => void)[] = [];
let contentHeight = 1_000;

function clampTop(value: number) {
  return Math.max(0, Math.min(value, contentHeight - VISIBLE_HEIGHT));
}

function fakeLayout() {
  SCROLL_PROPERTIES.forEach((name) => originals.set(name, Object.getOwnPropertyDescriptor(Element.prototype, name)));
  Object.defineProperty(Element.prototype, "scrollHeight", { configurable: true, get: () => contentHeight });
  Object.defineProperty(Element.prototype, "clientHeight", { configurable: true, get: () => VISIBLE_HEIGHT });
  Object.defineProperty(Element.prototype, "scrollTop", { configurable: true, get() { return tops.get(this as Element) ?? 0; }, set(value: number) { tops.set(this as Element, clampTop(value)); } });
  Object.defineProperty(Element.prototype, "scrollTo", { configurable: true, writable: true, value(this: Element, options: ScrollToOptions) { this.scrollTop = options.top ?? 0; } });
  vi.stubGlobal("ResizeObserver", class { constructor(callback: () => void) { resizeCallbacks.push(callback); } observe() {} disconnect() {} });
}

function restoreLayout() {
  originals.forEach((descriptor, name) => (descriptor ? Object.defineProperty(Element.prototype, name, descriptor) : Reflect.deleteProperty(Element.prototype, name)));
  vi.unstubAllGlobals();
  resizeCallbacks.length = 0;
}

function conversation(count: number, followRequest = 0) {
  return <ConversationScroll entryCount={count} followRequest={followRequest} label="Conversa">{Array.from({ length: count }, (_, index) => <li key={index}>Mensagem {index + 1}</li>)}</ConversationScroll>;
}

const region = () => screen.getByRole("region", { name: "Histórico da conversa" });

function scrollUserTo(top: number) {
  region().scrollTop = top;
  fireEvent.scroll(region());
}

function resizeContent(height: number) {
  contentHeight = height;
  act(() => resizeCallbacks.forEach((callback) => callback()));
}

describe("useConversationScroll", () => {
  beforeEach(() => {
    contentHeight = 1_000;
    fakeLayout();
  });

  afterEach(restoreLayout);

  it("CA-06 opens the conversation scrolled to the latest message", () => {
    render(conversation(3));
    expect(region().scrollTop).toBe(600);
    expect(screen.queryByRole("button", { name: "Ir para o fim" })).toBeNull();
  });

  it("CA-07 keeps the end when a message arrives and when the content or the region change size", () => {
    const view = render(conversation(3));
    contentHeight = 1_200;
    view.rerender(conversation(4));
    expect(region().scrollTop).toBe(800);
    resizeContent(1_500);
    expect(region().scrollTop).toBe(1_100);
  });

  it("CA-07 keeps following after the content shrinks and grows again", () => {
    render(conversation(3));
    contentHeight = 700;
    scrollUserTo(region().scrollTop);
    resizeContent(1_300);
    expect(region().scrollTop).toBe(900);
  });

  it("CA-08 stops following after scrolling up, offers the new messages, and follows again from the button", async () => {
    const view = render(conversation(3));
    scrollUserTo(100);
    expect(screen.getByRole("button", { name: "Ir para o fim" })).toBeTruthy();
    contentHeight = 1_200;
    view.rerender(conversation(4));
    resizeContent(1_200);
    expect(region().scrollTop).toBe(100);
    fireEvent.click(screen.getByRole("button", { name: "Novas mensagens" }));
    fireEvent.scroll(region());
    expect(region().scrollTop).toBe(800);
    expect(screen.queryByRole("button", { name: /Ir para o fim|Novas mensagens/ })).toBeNull();
    contentHeight = 1_400;
    view.rerender(conversation(5));
    expect(region().scrollTop).toBe(1_000);
  });

  it("CA-08 follows again when the operator acts in the conversation", () => {
    const view = render(conversation(3));
    scrollUserTo(100);
    contentHeight = 1_200;
    view.rerender(conversation(3, 1));
    expect(region().scrollTop).toBe(800);
  });
});
