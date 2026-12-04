// The entry gate (owner, 4 Dec: "we need a preloader: quiet, but edgy~intriguing, and enabling theme + language
// setting before entering."): a first visit chooses theme and language, then enters. The "entered" mark is a cookie
// shared by the main host and the shop host, so one visit covers both. Read by the site layout (server), the gate
// itself and the theme boot script (lib/content/theme.ts), so the three agree before the first paint.

export const enteredCookie = "sphmrs_entered";

// Off (owner, 4 Dec, via the coordinator: he strongly dislikes the gate as built; it stays off until he says what is
// wrong). The code stays; the layout and the theme boot script read this one switch.
export const entryGateEnabled = false;

// Pages a visitor reaches mid-task, often in a fresh or in-app browser: the purchase steps and payment returns (they
// belong to the payment and auth mechanisms), sign-in, the post-sign-up welcome and the email-link landing that
// confirms teaser messages. The gate never stands in front of them, on a full load or an in-site navigation; the next
// ordinary page shows it until the visitor enters.
export const entryGateSkippedPrefixes: readonly string[] = [
  "/tickets/payment",
  "/shop/payment",
  "/shop/checkout",
  "/shop/orders",
  "/shop/invitations",
  "/account/continue",
  "/sign-in",
  "/welcome",
  "/pre-launch/confirm-messages"
];

export function entryGateSkips(pathname: string | null): boolean {
  if (!pathname) return true;
  return entryGateSkippedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
