import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "@/config/env";

/** Genuka signs `{"event":…,"entity":…}` and appends the signature as the last key. */
const SIGNATURE_TAIL = /,"signature":"([0-9a-f]{64})"\}\s*$/;

export interface GenukaWebhook {
  type: string;
  data: Record<string, unknown>;
  company_id: string;
}

/**
 * The webhook, or null when Genuka did not sign it.
 * The raw body is checked, never a re-encoded one: PHP and JavaScript do not
 * write the same JSON (escaped slashes, unicode, decimals).
 */
export function readSignedWebhook(rawBody: string): GenukaWebhook | null {
  const secret = env.genuka.clientSecret;
  const match = SIGNATURE_TAIL.exec(rawBody);
  if (!secret || !match) return null;

  const signed = `${rawBody.slice(0, match.index)}}`;
  const expected = createHmac("sha256", secret).update(signed).digest();
  const received = Buffer.from(match[1]!, "hex");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;

  const { event, entity, company_id } = JSON.parse(rawBody);
  const data = (entity ?? {}) as Record<string, unknown>;
  const companyId = company_id ?? data.company_id ?? (String(event).startsWith("company.") ? data.id : "");
  return { type: String(event), data, company_id: String(companyId ?? "") };
}
