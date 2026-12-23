export interface CheckoutChangedFiles {
  markdownChangedSince(input: { checkoutPath: string; since: Date }): Promise<string[]>;
}
