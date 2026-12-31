import { Handle, Position } from "@xyflow/react";

const SIDES = [Position.Top, Position.Right, Position.Bottom, Position.Left];

export function FigureHandles() {
  return SIDES.map((side) => <Handle key={side} id={side} type="source" position={side} isConnectable={false} aria-hidden="true" className="pointer-events-none !opacity-0" />);
}
