import { createHmac } from "node:crypto";

/** NCP SENS SMS (v2) settings, by name only; values come from the server environment and are never logged. */
export type SensConfig = { accessKey: string; secretKey: string; serviceId: string; sender: string };

export function readSensConfig(env: Readonly<Record<string, string | undefined>> = process.env): SensConfig | null {
  const accessKey = env.NCP_SENS_ACCESS_KEY?.trim(), secretKey = env.NCP_SENS_SECRET_KEY?.trim();
  const serviceId = env.NCP_SENS_SERVICE_ID?.trim(), sender = env.NCP_SENS_SENDER?.replace(/\D/g, "");
  return accessKey && secretKey && serviceId && sender ? { accessKey, secretKey, serviceId, sender } : null;
}

/**
 * x-ncp-apigw-signature-v2 (NCP API common guide): Base64(HMAC-SHA256(secretKey, `${method} ${uri}\n${timestamp}\n${accessKey}`)),
 * the URI with its query, the timestamp in epoch milliseconds.
 */
export function sensSignature(method: string, uri: string, timestamp: string, accessKey: string, secretKey: string): string {
  return createHmac("sha256", secretKey).update(`${method} ${uri}\n${timestamp}\n${accessKey}`, "utf8").digest("base64");
}

/** Sends one SMS to a Korean number (+8210...). Throws on any non-2xx answer; the provider's text is never surfaced. */
export async function sendSensSms(config: SensConfig, toE164: string, content: string,
  { fetchImpl = fetch, now = Date.now }: { fetchImpl?: typeof fetch; now?: () => number } = {}): Promise<void> {
  const uri = `/sms/v2/services/${encodeURIComponent(config.serviceId)}/messages`;
  const timestamp = String(now());
  const to = toE164.startsWith("+82") ? `0${toE164.slice(3)}` : toE164;
  const response = await fetchImpl(`https://sens.apigw.ntruss.com${uri}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "x-ncp-apigw-timestamp": timestamp,
      "x-ncp-iam-access-key": config.accessKey,
      "x-ncp-apigw-signature-v2": sensSignature("POST", uri, timestamp, config.accessKey, config.secretKey)
    },
    body: JSON.stringify({ type: "SMS", contentType: "COMM", countryCode: "82", from: config.sender, content, messages: [{ to }] }),
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error(`SMS provider answered ${response.status}`);
}
