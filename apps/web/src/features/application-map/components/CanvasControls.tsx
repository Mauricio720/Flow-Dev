import { Panel, useReactFlow } from "@xyflow/react";
import { Button } from "@/components/ui/button";
import { FIT_VIEW, ZOOM_IN, ZOOM_OUT } from "../flowLabels";
import { FIT_OPTIONS } from "./canvasSettings";

export function CanvasControls() {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  return (
    <Panel position="bottom-left" className="flex gap-1.5">
      <Button variant="secondary" size="sm" onClick={() => void zoomIn()}>{ZOOM_IN}</Button>
      <Button variant="secondary" size="sm" onClick={() => void zoomOut()}>{ZOOM_OUT}</Button>
      <Button variant="secondary" size="sm" onClick={() => void fitView(FIT_OPTIONS)}>{FIT_VIEW}</Button>
    </Panel>
  );
}
