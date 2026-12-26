import { illustrationAnswer, skillHumanAnswers } from "./skillHumanScripts";
import { workDocumentAnswers } from "./workDocumentScripts";

const UNKNOWN_DOCUMENT = { mode: "fail", stderr: "documento sem roteiro no e2e" };

export function comprehensionScenario() {
  return { claude: [skillHumanAnswers(), workDocumentAnswers(), UNKNOWN_DOCUMENT], codex: illustrationAnswer() };
}
