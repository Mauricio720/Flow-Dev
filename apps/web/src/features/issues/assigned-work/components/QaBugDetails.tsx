import type { QaBug } from "../qaContract";
import { QA_BUG_PART_LABEL } from "../qaCopy";
import { QaCaptureGallery } from "./QaCaptureGallery";
import { QaMarkdownView } from "./QaMarkdownView";

const TEXT_PARTS = ["summary", "reproduction", "expected", "actual"] as const;

function BugPart({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section aria-label={heading} className="space-y-1">
      <h4 className="text-sm font-medium text-ink">{heading}</h4>
      {children}
    </section>
  );
}

export function QaBugDetails({ bug }: { bug: QaBug }) {
  return (
    <div className="space-y-4 border-t border-line px-4 py-3">
      {TEXT_PARTS.map((part) => {
        const source = bug.details?.[part];
        if (!source) return null;
        return (
          <BugPart key={part} heading={QA_BUG_PART_LABEL[part]}>
            <QaMarkdownView source={source} reportPath={bug.path} round={bug.lastRound} images={[]} documentName={QA_BUG_PART_LABEL[part]} />
          </BugPart>
        );
      })}
      <BugPart heading={QA_BUG_PART_LABEL.captures}>
        <QaCaptureGallery title={bug.title} images={bug.images} />
      </BugPart>
    </div>
  );
}
