import type { ReactNode } from "react";
import { SignInSurfaceProvider } from "./field-feedback";

/**
 * The /sign-in page (owner, 29 Nov): "background should be much darker", "the layout generally looks ugly", "this
 * should all be visible, even in the mobile, without having to scroll down", and "the sign-in isn't vertically
 * centered". Arc's Sign in block is the skeleton (a 432 px column, 32 px step padding, a display heading over a short
 * line, then the form); the look is ours. Near-black ground on this page only (Carbon Darker -1); the site's other
 * grounds keep the colour hold. On a phone the block sits flat on the ground, since a card's border and padding would
 * cost the height the no-scroll rule needs; from sm up it stands on a Gunmetal card.
 *
 * The page fills the window between the floating header and the footer (UI-Shell prints the footer in flow here,
 * with the seller facts), and the block is centred in that space.
 */
export function SignInShell({
  title,
  introduction,
  children
}: {
  title: string;
  introduction?: string;
  children: ReactNode;
}) {
  return (
    <main
      data-sign-in-shell=""
      className="flex flex-1 flex-col items-center justify-center bg-carbon-deep px-4 pt-20 pb-8 text-foreground [--background:var(--carbon-deep)] sm:px-6 sm:pt-24"
    >
      <div className="w-full max-w-[27rem] sm:rounded-xl sm:border sm:border-border sm:bg-card sm:p-8">
        <header className="mb-6">
          <h1 className="m-0 font-display text-[1.75rem] leading-[1.1] font-normal tracking-[-0.02em] text-balance sm:text-[2rem]">
            {title}
          </h1>
          {introduction && (
            <p className="mt-2 mb-0 text-sm leading-5 text-pretty text-muted-foreground">{introduction}</p>
          )}
        </header>
        <SignInSurfaceProvider value>{children}</SignInSurfaceProvider>
      </div>
    </main>
  );
}
