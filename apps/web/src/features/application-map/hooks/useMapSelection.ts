"use client";

import { useState } from "react";
import type { MapSelection } from "../mapContract";

export function useMapSelection() {
  const [selected, select] = useState<MapSelection>(null);
  return { selected, select };
}
