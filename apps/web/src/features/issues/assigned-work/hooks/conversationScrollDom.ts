const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function prefersReducedMotion() {
  return typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function scrollRegionToEnd(region: HTMLElement | null, smooth: boolean) {
  if (!region) return;
  const behavior = smooth && !prefersReducedMotion() ? "smooth" : "auto";
  if (typeof region.scrollTo === "function") region.scrollTo({ top: region.scrollHeight, behavior });
  else region.scrollTop = region.scrollHeight;
}

export function revealElement(element: HTMLElement | null) {
  if (element && typeof element.scrollIntoView === "function") element.scrollIntoView({ block: "nearest" });
}

type SizeInput = { elements: (HTMLElement | null)[]; region: HTMLElement | null; following: { current: boolean }; measure: () => void };

export function followSizeChanges({ elements, region, following, measure }: SizeInput) {
  if (typeof ResizeObserver === "undefined") return undefined;
  const observer = new ResizeObserver(() => {
    if (following.current) scrollRegionToEnd(region, false);
    measure();
  });
  elements.forEach((element) => element && observer.observe(element));
  return () => observer.disconnect();
}
