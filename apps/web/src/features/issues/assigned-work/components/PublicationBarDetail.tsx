import type { ReactNode } from "react";
import type { PublicationBarModel } from "../publicationBarModel";
import type { PublicationStageView } from "../publicationContract";
import { PullRequestLink } from "./PublicationLinks";

export function publicationBarDetail(model: PublicationBarModel, view: PublicationStageView): ReactNode {
  const linkInDetail = model.pullRequestUrl !== null && !model.secondary.includes("pull_request");
  if (!model.detail && !linkInDetail) return undefined;
  return (
    <div className="flex flex-wrap items-center gap-x-3">
      {model.detail ? <span className="[overflow-wrap:anywhere]">{model.detail}</span> : null}
      {linkInDetail ? <PullRequestLink url={model.pullRequestUrl!} last={view.latest?.state !== "opened"} /> : null}
    </div>
  );
}
