import type { ReactNode } from "react";
import { SignInSurfaceProvider } from "./field-feedback";
import { SignInProgress } from "./sign-in-progress";

/**
 * The /sign-in page and the registration steps on it. Owner, 29 Nov: "background should be much darker", "the sign-in
 * isn't vertically centered", "this should all be visible, even in the mobile, without having to scroll down", then
 * "The underlying email, the overall layout is fucking ugly ... take the registration or sign-in layout of the
 * immersive one and the multi-step", and "skeletons we borrow from ArcUI, but we always implement it to our own style
 * and standard".
 *
 * From Arc's Immersive login: the full-bleed ground with the form standing in it, no card. From Arc's Multi-step form:
 * the step list, shown only while a registration is under way. Ours: Carbon Darker lit from below by the footer flame's
 * own colours (Deep Cinnabar and Medici Cypress), the display face for the title, and an editorial split from lg (title,
 * note and steps on the left, the step on the right) so the page carries content edge to edge rather than a narrow
 * column between empty margins. On a phone it is one left-aligned column. Council of 29 Nov: no card (it costs the
 * height the no-scroll rule needs), progress from the real path only.
 *
 * The page fills the window between the floating header and the in-flow footer (UI-Shell prints the seller facts
 * there), and the block is centred in that space.
 */
export function SignInShell({
  title,
  introduction,
  progress,
  children
}: {
  title: string;
  introduction?: string;
  progress?: { label: string; steps: readonly string[]; current: number; doneLabel: string };
  children: ReactNode;
}) {
  return (
    <main
      data-sign-in-shell=""
      className="relative isolate flex flex-1 flex-col justify-center overflow-hidden bg-carbon-deep px-4 pt-20 pb-8 text-foreground [--background:var(--carbon-deep)] sm:px-8 sm:pt-24 lg:px-12"
    >
      <div
        aria-hidden="true"
        data-sign-in-glow=""
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-1 h-3/4 bg-[radial-gradient(55%_60%_at_22%_100%,oklch(from_var(--red)_l_c_h/0.2),transparent_72%),radial-gradient(50%_55%_at_80%_100%,oklch(from_var(--deep-green)_l_c_h/0.55),transparent_72%)]"
      />
      <div className="mx-auto grid w-full max-w-[68rem] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center lg:gap-20">
        <header className="flex min-w-0 flex-col gap-4 lg:gap-8">
          {progress && (
            <div className="lg:order-last">
              <SignInProgress {...progress} />
            </div>
          )}
          <div>
            <h1 className="m-0 font-display text-[2rem] leading-[1.05] font-normal tracking-[-0.02em] text-balance sm:text-[2.5rem] lg:text-[4rem] lg:leading-[0.98]">
              {title}
            </h1>
            {introduction && (
              <p className="mt-3 mb-0 max-w-[26rem] text-sm leading-5 text-pretty text-muted-foreground lg:mt-5 lg:text-[15px] lg:leading-6">
                {introduction}
              </p>
            )}
          </div>
        </header>
        <div className="min-w-0">
          <SignInSurfaceProvider value>{children}</SignInSurfaceProvider>
        </div>
      </div>
    </main>
  );
}
