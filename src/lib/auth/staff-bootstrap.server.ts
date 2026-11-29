import { isStaffAddress } from "./staff";
import { accountDisplayName } from "./staff-email";

type InternalAdapter = {
  findUserByEmail: (email: string) => Promise<unknown>;
  createUser: (user: { email: string; name: string; emailVerified: boolean }) => Promise<unknown>;
};

/**
 * Staff sign-in on a fresh database (Courtney, 29 Nov: nobody could get a code). Members sign up only through social
 * sign-in, so the email code and magic link keep disableSignUp; but a staff address (src/lib/auth/staff.ts
 * isStaffAddress: @sophomores.co, the first super admin, configured extras) has no user row until it has signed in once.
 * Before a staff address asks for a code or link, create its unverified user so the send can go out; the CMS row is
 * still provisioned only after the address proves itself (staff-strategy.ts). Every other address is left alone.
 */
export async function ensureStaffAuthUser(adapter: InternalAdapter, email: unknown,
  staff: (address: string) => boolean = (address) => isStaffAddress(address)): Promise<"created" | "exists" | "not-staff"> {
  if (typeof email !== "string") return "not-staff";
  const address = email.trim().toLowerCase();
  if (!address || !staff(address)) return "not-staff";
  if (await adapter.findUserByEmail(address)) return "exists";
  try {
    await adapter.createUser({ email: address, name: accountDisplayName(address), emailVerified: false });
    return "created";
  } catch (error) {
    // Two sends at once: the other one created it.
    if (await adapter.findUserByEmail(address)) return "exists";
    throw error;
  }
}

/** The staff-address email in a sign-in send's JSON body, without consuming the request. */
export async function sendEmail(request: Request): Promise<unknown> {
  try { return ((await request.clone().json()) as { email?: unknown })?.email; } catch { return undefined; }
}
