"use client";

import { useId } from "react";
import type { Block, ExperienceBlocksProps } from "../experienceContract";
import { OVERVIEW_LABEL } from "../experienceCopy";
import { ownUnitIds, unitsOf } from "../unitLookup";
import { BlockBody, type BlockContext } from "./BlockBody";
import { UnitEvidence } from "./UnitEvidence";

const OVERVIEW_DEPTH = "overview";

function orderedBlocks(blocks: Block[]) {
  return [...blocks.filter((block) => block.depth === OVERVIEW_DEPTH), ...blocks.filter((block) => block.depth !== OVERVIEW_DEPTH)];
}

function BlockSection({ block, context }: { block: Block; context: BlockContext }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <header>
        {block.depth === OVERVIEW_DEPTH ? <p className="text-xs text-ink-3">{OVERVIEW_LABEL}</p> : null}
        <h3 id={headingId} className="text-[15px] font-semibold text-ink">{block.title}</h3>
      </header>
      <BlockBody block={block} context={context} />
      <UnitEvidence units={unitsOf(context.unitsById, ownUnitIds(block))} onOpenSource={context.onOpenSource} />
    </section>
  );
}

export function ExperienceBlocks({ content, illustrations, onOpenSource, onRedoIllustration }: ExperienceBlocksProps) {
  const context = { unitsById: new Map(content.units.map((unit) => [unit.id, unit])), onOpenSource, illustrations, onRedoIllustration };
  return <div className="space-y-8">{orderedBlocks(content.blocks).map((block) => <BlockSection key={block.id} block={block} context={context} />)}</div>;
}
