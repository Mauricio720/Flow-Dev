import type { ReviewAutoFixDao } from "../../database/dao/reviewAutoFixDao";
import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { RoundLimitReader } from "../automation/roundLimit";
import { reachedRoundLimit } from "../automation/roundLimit";

const CAVEATS_STATE = "caveats";
const QA_KIND = "qa";
const REGRESSION_KIND = "regression";
const ONLY_CURRENT_ROUND = 1;
// Lê o campo "lotes" do frontmatter do relatório de revisão: um número inteiro na própria linha.
const BATCH_COUNT_LINE = /^lotes:\s*(\d+)\s*$/m;

export type CaveatsAutoFixInput = { cycle: ReviewCycleRecord; report: string | null; at: Date };

export function reportHasFixBatches(report: string | null) {
  const match = report ? BATCH_COUNT_LINE.exec(report) : null;
  return match !== null && Number(match[1]) > 0;
}

export class CaveatsAutoFix {
  constructor(private readonly dao: ReviewAutoFixDao, private readonly roundLimit?: RoundLimitReader) {}

  async request(input: CaveatsAutoFixInput): Promise<boolean> {
    const { cycle, report, at } = input;
    if (cycle.kind === REGRESSION_KIND) return false;
    if (cycle.state !== CAVEATS_STATE) return false;
    const limit = await this.roundLimit?.roundLimitFor(cycle.taskId) ?? null;
    if (reachedRoundLimit({ round: cycle.round, limit })) return false;
    if (cycle.kind !== QA_KIND && !reportHasFixBatches(report)) return false;
    if ((await this.dao.caveatRounds(cycle.id)) > ONLY_CURRENT_ROUND) return false;
    return this.dao.requestFix({ cycleId: cycle.id, revision: cycle.revision, by: cycle.startedBy, at });
  }
}
