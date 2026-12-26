import type { SessionPrincipal } from "../../../context";
import type { ComprehensionDeps, SourceInput } from "./comprehensionContext";
import { ensureText } from "./automaticRequests";
import { cancelRequest, generateText, redoIllustration, type CancelInput, type RedoInput } from "./comprehensionRequests";
import { buildView } from "./comprehensionView";

export class ComprehensionService {
  constructor(private readonly deps: ComprehensionDeps) {}

  view(actor: SessionPrincipal, input: SourceInput) {
    return buildView(this.deps, actor, input);
  }

  ensure(actor: SessionPrincipal, input: SourceInput) {
    return ensureText(this.deps, actor, input);
  }

  generate(actor: SessionPrincipal, input: SourceInput) {
    return generateText(this.deps, actor, input);
  }

  cancel(actor: SessionPrincipal, input: CancelInput) {
    return cancelRequest(this.deps, actor, input);
  }

  redoIllustration(actor: SessionPrincipal, input: RedoInput) {
    return redoIllustration(this.deps, actor, input);
  }
}
