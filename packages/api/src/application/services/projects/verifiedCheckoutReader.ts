import type { LocalCheckoutDao } from "../../database/dao/localCheckoutDao";
import { TaskError } from "../tasks/taskErrors";
import { CheckoutValidationError } from "./localCheckoutErrors";
import type { LocalCheckoutService, VerifiedCheckout } from "./localCheckoutService";

export type CheckoutRequest = { userId: string; projectId: string; repository: string };
export type VerifiedCheckoutDeps = { checkouts: LocalCheckoutDao; verifier: Pick<LocalCheckoutService, "verify"> };

export async function findVerifiedCheckout(input: CheckoutRequest, deps: VerifiedCheckoutDeps) {
  const current = await deps.checkouts.find(input.userId, input.projectId);
  if (current) return current;
  const unassigned = await deps.checkouts.findUnassigned(input.userId, input.projectId);
  if (!unassigned) return null;
  try {
    await deps.verifier.verify(unassigned.path, input.repository);
  } catch (error) {
    if (error instanceof CheckoutValidationError) return null;
    throw error;
  }
  if (!(await deps.checkouts.adopt({ userId: input.userId, projectId: input.projectId }))) return null;
  return deps.checkouts.find(input.userId, input.projectId);
}

export class VerifiedCheckoutReader {
  constructor(private readonly deps: VerifiedCheckoutDeps) {}

  async require(input: CheckoutRequest): Promise<VerifiedCheckout> {
    const saved = await this.find(input);
    if (!saved) throw new TaskError("checkout_missing");
    try {
      return await this.deps.verifier.verify(saved.path, input.repository);
    } catch (error) {
      if (error instanceof CheckoutValidationError) throw new TaskError("checkout_invalid", { repository: input.repository }, error);
      throw error;
    }
  }

  async read(input: CheckoutRequest) {
    try {
      return await this.require(input);
    } catch (error) {
      if (error instanceof TaskError && (error.reason === "checkout_missing" || error.reason === "checkout_invalid")) return null;
      throw error;
    }
  }

  private async find(input: CheckoutRequest) {
    return findVerifiedCheckout(input, this.deps);
  }
}
