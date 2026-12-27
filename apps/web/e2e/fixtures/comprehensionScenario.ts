import { illustrationAnswer, skillHumanAnswers } from "./skillHumanScripts";
import { criteriaAnswers, workDocumentAnswers } from "./workDocumentScripts";

const UNKNOWN_DOCUMENT = { mode: "fail", stderr: "documento sem roteiro no e2e" };

export function comprehensionScenario() {
  return { claude: [skillHumanAnswers(), workDocumentAnswers(), criteriaAnswers(), UNKNOWN_DOCUMENT], codex: illustrationAnswer() };
}
