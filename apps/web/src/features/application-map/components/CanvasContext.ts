"use client";

import { createContext, type Dispatch, type SetStateAction } from "react";
import type { MapEntity, MapSelection } from "../mapContract";
import type { MapLine } from "../mapProjection";

export type CanvasActions = {
  openLevel: (levelId: string | null) => void;
  goTo: (entity: MapEntity) => void;
  select: Dispatch<SetStateAction<MapSelection>>;
  pick: (line: MapLine) => void;
};

export const CanvasContext = createContext<CanvasActions>({ openLevel: () => {}, goTo: () => {}, select: () => {}, pick: () => {} });
