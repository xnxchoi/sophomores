import { z } from "zod";

export function unlockTicketEmailMode(env: Readonly<Record<string, string | undefined>> = process.env) {
  return env.UNLOCK_TICKET_EMAIL_ENABLED === "0" ? "off" : "default";
}

/**
 * A separate authority resolves buyer and metadata from the claimed intent.
 * It must fence the attempt, enforce single-use admission across grant attempts,
 * and never send an explicit email or use the grant signer.
 */
export type PrepareTicketEmail = (input: Readonly<{ intentID: string; attemptID: string; signal: AbortSignal }>) =>
  Promise<"acknowledged" | "skipped" | "unconfirmed">;

const address = z.string().regex(/^0x[0-9a-f]{40}$/i).transform(value => value.toLowerCase());
export const ticketEmailState = z.strictObject({
  recipient: address,
  metadata: z.enum(["unknown", "accepted", "rejected"]),
  delivery: z.enum(["unknown", "not_sent", "accepted"]),
  attempts: z.int().min(1).max(2),
});
export type TicketEmailState = z.infer<typeof ticketEmailState>;

type MetadataEntry = { network: number; lockAddress: string; userAddress: string; metadata: { protected: { email: string } } };
export type TicketEmailTransport = (request: ({
  method: "PUT";
  path: "/v2/api/metadata/users";
  body: { users: [MetadataEntry] };
} | {
  method: "POST";
  path: `/v2/api/ticket/${number}/${string}/${string}/email`;
}) & { signal: AbortSignal }) => Promise<{ status: number; body: unknown }>;

const response = z.object({
  error: z.array(address).max(1),
  result: z.array(z.object({
    network: z.int(), lockAddress: address, userAddress: address,
    metadata: z.object({ protected: z.object({ email: z.string() }) }),
  })).max(1),
});

/** Only a matching, uncontradicted row acknowledges metadata. It never acknowledges delivery. */
export function ticketEmailResult(reply: { status: number; body: unknown }, expected: MetadataEntry): TicketEmailState["metadata"] {
  if (reply.status !== 200) return "unknown";
  const parsed = response.safeParse(reply.body);
  if (!parsed.success) return "unknown";
  const { error, result } = parsed.data;
  if (!result.length && error.length === 1 && error[0] === expected.userAddress) return "rejected";
  const [row] = result;
  if (error.length || !row || row.network !== expected.network || row.lockAddress !== expected.lockAddress ||
    row.userAddress !== expected.userAddress || row.metadata.protected.email !== expected.metadata.protected.email) return "unknown";
  return "accepted";
}

/** Only the pinned controller's pre-notification 404 proves this POST did not send. */
export function ticketDeliveryResult(reply: { status: number; body: unknown }): TicketEmailState["delivery"] {
  if (reply.status === 404 && z.object({ message: z.literal("No key found for lock and keyId") }).safeParse(reply.body).success) return "not_sent";
  if (reply.status === 200 && z.object({ sent: z.literal(true) }).safeParse(reply.body).success) return "accepted";
  return "unknown";
}
