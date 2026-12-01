/**
 * Payment gateway adapter. A live gateway (Razorpay, PayU, Cashfree…) would implement the same
 * interface with its own order/intent API and signature check. Only the sandbox exists today: the shop
 * has no gateway account, and none is opened (they need KYC). No real money moves.
 */
export type PaymentIntent = {
  gateway: string;
  mode: "sandbox" | "live";
  token: string;
  orderId: string;
  amount: number;
  reference: string;
  upiUri: string;
  expiresAt: number;
};

export type ConfirmResult = { status: "captured"; orderId: string; amount: number; reference: string; method: "upi" } | { status: "failed" | "expired" | "invalid"; reason: string };

export interface PaymentGateway {
  id: string;
  label: string;
  mode: "sandbox" | "live";
  createIntent(input: { orderId: string; orderNumber: string; amount: number }): PaymentIntent;
  /** Confirms a payment from the gateway's callback/payload. */
  confirm(token: string, payload: Record<string, unknown>): ConfirmResult;
}

export function upiUri(p: { vpa: string; payee: string; amount: number; note: string; ref: string }): string {
  const q = new URLSearchParams({ pa: p.vpa, pn: p.payee, am: (p.amount / 100).toFixed(2), cu: "INR", tn: p.note.slice(0, 50), tr: p.ref });
  return `upi://pay?${q.toString().replace(/\+/g, "%20")}`;
}
