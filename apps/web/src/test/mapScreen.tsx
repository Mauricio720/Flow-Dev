import { fireEvent, render, screen } from "@testing-library/react";
import { MapScreen } from "@/features/application-map";
import type { MapLoad, MapView } from "@/features/application-map/mapContract";
import { CART_PROJECT } from "./tasks";

export const MAP_PROJECT = { ...CART_PROJECT, id: "p1" };
type Options = { levelId?: string | null; isAdmin?: boolean; itemId?: string | null };

export function renderMapLoad(initial: MapLoad, { levelId = null, isAdmin = false, itemId = null }: Options = {}) {
  return render(<MapScreen project={MAP_PROJECT} isAdmin={isAdmin} initial={initial} initialLevelId={levelId} initialItemId={itemId} />);
}

export function renderMapScreen(view: MapView, options?: Options) {
  return renderMapLoad({ kind: "loaded", view }, options);
}

export function openChat() {
  fireEvent.click(screen.getByRole("button", { name: "Abrir chat" }));
}

export function renderMapChat(view: MapView, options?: Options) {
  const screenView = renderMapScreen(view, options);
  openChat();
  return screenView;
}
