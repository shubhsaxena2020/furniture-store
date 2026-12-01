import { z } from "zod";

/** Indian mobile: 10 digits starting 6-9, optional +91 / 0 prefix; returned as the bare 10 digits. */
export const phoneSchema = z
  .string()
  .trim()
  .transform((s) => s.replace(/[\s()-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, ""))
  .refine((s) => /^[6-9]\d{9}$/.test(s), "Enter a 10-digit Indian mobile number.");

export const nameSchema = z.string().trim().min(2, "Enter your name.").max(80);
export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.").max(120);
export const pincodeSchema = z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit pincode.");
export const gstinSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "That does not look like a GSTIN (15 characters, e.g. 09ABCDE1234F1Z5).");

export const optional = <T extends z.ZodTypeAny>(s: T) => z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), s.optional());

export function firstIssue(e: z.ZodError): string {
  const i = e.issues[0];
  return i ? i.message : "Check the form.";
}
