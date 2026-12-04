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
    const created = await adapter.createUser({ email: address, name: accountDisplayName(address), emailVerified: false });
    if (!created) throw new Error("Staff sign-in user was not created.");
    return "created";
  } catch (error) {
    // Two sends at once: the other one created it.
    if (await adapter.findUserByEmail(address)) return "exists";
    throw error;
  }
}
