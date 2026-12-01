import { randomBytes } from "node:crypto";
import { seal, unseal } from "../sign";
import { SITE } from "../site";
import { upiUri, type ConfirmResult, type PaymentGateway, type PaymentIntent } from "./gateway";

const TTL_SEC = 15 * 60;
type Sealed = { o: string; a: number; r: string };

/**
 * SANDBOX gateway. The intent is a signed token (order, amount, reference, 15-minute expiry); the
 * "payment" is a button that simulates the bank's answer. Captures are recorded in furniture-ms with a
 * `SBX-` reference so they can never be mistaken for real money.
 */
export const sandboxGateway: PaymentGateway = {
  id: "sandbox",
  label: "Sandbox UPI (test mode, no real money)",
  mode: "sandbox",
  createIntent({ orderId, orderNumber, amount }): PaymentIntent {
    if (!Number.isInteger(amount) || amount <= 0) throw new Error("amount must be positive paise");
    const reference = `SBX-${randomBytes(5).toString("hex").toUpperCase()}`;
    const token = seal("pay-intent", { o: orderId, a: amount, r: reference } satisfies Sealed, TTL_SEC);
    return {
      gateway: "sandbox",
      mode: "sandbox",
      token,
      orderId,
      amount,
      reference,
      upiUri: upiUri({ vpa: SITE.upiId, payee: `${SITE.name} (TEST)`, amount, note: `Order ${orderNumber} (sandbox)`, ref: reference }),
      expiresAt: Date.now() + TTL_SEC * 1000,
    };
  },
  confirm(token, payload): ConfirmResult {
    const s = unseal<Sealed>("pay-intent", token);
    if (!s) return { status: "invalid", reason: "This payment link has expired or is not valid. Start the payment again." };
    if (payload.outcome === "failure") return { status: "failed", reason: "The (simulated) bank declined the payment. Nothing was charged." };
    if (payload.outcome !== "success") return { status: "invalid", reason: "Unknown outcome." };
    return { status: "captured", orderId: s.o, amount: s.a, reference: s.r, method: "upi" };
  },
};

export const gateway: PaymentGateway = sandboxGateway;
