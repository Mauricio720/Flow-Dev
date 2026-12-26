import type { ComprehensionService } from "../application/services/comprehension/comprehensionService";
import type { SourceInput } from "../application/services/comprehension/comprehensionContext";
import type { CancelInput, RedoInput } from "../application/services/comprehension/comprehensionRequests";
import type { SessionPrincipal } from "../context";

export class ComprehensionController {
  constructor(private readonly service: ComprehensionService) {}

  view(actor: SessionPrincipal, input: SourceInput) {
    return this.service.view(actor, input);
  }

  ensure(actor: SessionPrincipal, input: SourceInput) {
    return this.service.ensure(actor, input);
  }

  generate(actor: SessionPrincipal, input: SourceInput) {
    return this.service.generate(actor, input);
  }

  cancel(actor: SessionPrincipal, input: CancelInput) {
    return this.service.cancel(actor, input);
  }

  redoIllustration(actor: SessionPrincipal, input: RedoInput) {
    return this.service.redoIllustration(actor, input);
  }
}
