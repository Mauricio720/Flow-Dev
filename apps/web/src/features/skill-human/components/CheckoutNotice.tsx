import Link from "next/link";
import { projectSettingsPath } from "@/lib/navigation/projectRoutes";
import type { CheckoutProblem } from "../skillHumanContract";
import { CHECKOUT_TEXT, CONFIGURE_LINK } from "../skillHumanCopy";

export function CheckoutNotice({ projectId, problem }: { projectId: string; problem: CheckoutProblem }) {
  return (
    <div className="space-y-2 rounded-xl border border-line bg-surface p-4">
      <p className="text-sm text-ink">{CHECKOUT_TEXT[problem]}</p>
      <Link href={projectSettingsPath(projectId)} className="text-sm font-medium text-ink underline">{CONFIGURE_LINK}</Link>
    </div>
  );
}
