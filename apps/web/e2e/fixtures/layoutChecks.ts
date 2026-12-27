import { expect, type Locator, type Page } from "@playwright/test";

export const ACCEPTANCE_SIZES = [
  { name: "celular", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "notebook", width: 1280, height: 720 },
  { name: "monitor", width: 1440, height: 900 },
];
export const COLOR_SCHEMES = ["light", "dark"] as const;
const TOLERANCE_PX = 1;

function clippedElements(tolerance: number) {
  const scrolls = (element: Element | null): boolean => element !== null && (/(auto|scroll)/.test(getComputedStyle(element).overflowX) && element.scrollWidth > element.clientWidth ? true : scrolls(element.parentElement));
  const visible = (element: Element) => element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && element.getBoundingClientRect().width > tolerance;
  return [...document.querySelectorAll("body *")]
    .filter((element) => visible(element) && element.getBoundingClientRect().right > window.innerWidth + tolerance && !scrolls(element.parentElement))
    .map((element) => `${element.tagName.toLowerCase()} ${element.textContent?.trim().slice(0, 60)}`);
}

function cutPlaceholders(tolerance: number) {
  const pen = document.createElement("canvas").getContext("2d")!;
  const room = (field: HTMLInputElement, style: CSSStyleDeclaration) => field.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const cut = (field: HTMLInputElement) => {
    const style = getComputedStyle(field);
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    return field.checkVisibility() && pen.measureText(field.placeholder).width > room(field, style) + tolerance;
  };
  return [...document.querySelectorAll<HTMLInputElement>("input[placeholder]")].filter(cut).map((field) => field.placeholder);
}

export async function expectWholePlaceholders(page: Page) {
  expect(await page.evaluate(cutPlaceholders, TOLERANCE_PX)).toEqual([]);
}

export async function expectWholeText(text: Locator) {
  expect(await text.evaluateAll((elements, tolerance) => elements.filter((element) => element.scrollWidth > element.clientWidth + tolerance).map((element) => element.textContent), TOLERANCE_PX)).toEqual([]);
}

export async function expectNoHorizontalOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(clippedElements, TOLERANCE_PX)).toEqual([]);
}
