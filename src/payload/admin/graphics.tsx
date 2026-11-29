import { BrandMark } from "@/components/core/BrandMark";

/** The admin's sign-in and header logo: the Sophomores mark, never Payload's (owner, 29 Nov). */
export function AdminLogo() {
  return <BrandMark aria-label="Sophomores" className="text-[2rem] text-[var(--theme-text)]" />;
}

/** The admin's small nav icon: the same mark at icon size. */
export function AdminIcon() {
  return <BrandMark aria-label="Sophomores" className="text-[1.125rem] text-[var(--theme-text)]" />;
}
