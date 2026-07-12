import "server-only";

export type CheckoutSession = { url: string };

/** Contract for a payment processor backend (Sprint 10). */
export interface BillingProvider {
  readonly id: string;
  isConfigured(): boolean;
  createCheckoutSession(userId: string, planId: string): Promise<CheckoutSession | null>;
}

/** Active provider while payment-processor credentials are unset. Never
 * fabricates a checkout URL — returns null so calling code can show a clear
 * "billing unavailable" state rather than a broken or fake checkout link. */
class UnavailableBillingProvider implements BillingProvider {
  readonly id = "unavailable";

  isConfigured(): boolean {
    return false;
  }

  async createCheckoutSession(): Promise<CheckoutSession | null> {
    return null;
  }
}

export function isBillingConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

export function getBillingProvider(): BillingProvider {
  return new UnavailableBillingProvider();
}
