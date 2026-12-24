import type { Block, EvidenceAccess, IllustrationSlot } from "../experienceContract";
import { ComparisonBlock } from "./ComparisonBlock";
import { FlowBlock } from "./FlowBlock";
import { IllustrationBlock } from "./IllustrationBlock";
import { SimulationBlock } from "./SimulationBlock";
import { TableBlock } from "./TableBlock";
import { TextBlock } from "./TextBlock";

export type BlockContext = EvidenceAccess & { illustrations: IllustrationSlot[]; onRedoIllustration: (key: string) => void };

export function BlockBody({ block, context }: { block: Block; context: BlockContext }) {
  if (block.type === "text") return <TextBlock block={block} />;
  if (block.type === "table") return <TableBlock block={block} />;
  if (block.type === "flow") return <FlowBlock block={block} access={context} />;
  if (block.type === "simulation") return <SimulationBlock block={block} access={context} />;
  if (block.type === "comparison") return <ComparisonBlock block={block} access={context} />;
  return <IllustrationBlock block={block} slot={context.illustrations.find((slot) => slot.key === block.key)} onRedo={context.onRedoIllustration} />;
}
