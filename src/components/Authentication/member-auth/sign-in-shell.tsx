import type { ReactNode } from "react";
import { cn } from "../../../lib/utils";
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
 * the step list, shown only while a registration is under way. Ours: plain Carbon Darker (sign-in stays monochrome; the
 * footer's flame below is the page's only light), the display face for the title, and an editorial split from lg
 * (title, note and steps on the left, the step on the right) so the page carries content edge to edge rather than a
 * narrow column between empty margins. On a phone it is one left-aligned column. Council of 29 Nov: no card (it costs the
 * height the no-scroll rule needs), progress from the real path only.
 *
 * The page fills the window between the floating header and the in-flow footer (UI-Shell prints the seller facts
 * there), and the block is centred in that space.
 */
export function SignInShell({
  title,
  introduction,
  introductionHidden = false,
  progress,
  children
}: {
  title: string;
  introduction?: string;
  /** Steps the note away (eased, like the no-account step) while the form row already says the same thing. */
  introductionHidden?: boolean;
  progress?: { label: string; steps: readonly string[]; current: number; doneLabel: string };
  children: ReactNode;
}) {
  return (
    <main
      data-sign-in-shell=""
      // At least the window's height on its own, so the block is centred under the header even where the page frame
      // isn't a flex column; inside UI-Shell's in-flow footer frame (data-footer=in-flow) flex-1 fills exactly the
      // space above the footer instead, so page and footer share one screen.
      className="group/sign-in flex min-h-svh flex-1 flex-col justify-center bg-noir px-4 pt-20 pb-8 text-foreground [--background:var(--noir)] in-data-[footer=in-flow]:min-h-0 sm:px-8 sm:pt-24 lg:px-12"
    >
      <div className="mx-auto grid w-full max-w-[68rem] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:items-center lg:gap-20">
        <header className="flex min-w-0 flex-col gap-4 lg:gap-8">
          {progress && (
            <div className="lg:order-last">
              <SignInProgress {...progress} />
            </div>
          )}
          <div>
            <h1 className="m-0 font-display text-[1.75rem] leading-[1.05] font-normal tracking-[-0.02em] text-balance sm:text-[2.5rem] lg:text-[4rem] lg:leading-[0.98]">
              {title}
            </h1>
            {/* The no-account step's own sentence already says how to register, so the note steps away there, on the
                same curve and length as the step's height morph (Courtney, 6 Dec: no duplicate on that step). */}
            {introduction && (
              // Visibility rides the same transition, so the note stays visible while it closes and then leaves the
              // accessibility tree too.
              <div
                className={cn(
                  "visible grid grid-rows-[1fr] opacity-100 transition-[grid-template-rows,opacity,visibility] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] group-has-[[data-account-no-account]]/sign-in:invisible group-has-[[data-account-no-account]]/sign-in:grid-rows-[0fr] group-has-[[data-account-no-account]]/sign-in:opacity-0",
                  introductionHidden && "invisible grid-rows-[0fr] opacity-0"
                )}
              >
                <div className="min-h-0 overflow-hidden">
                  <p className="mt-3 mb-0 max-w-[26rem] text-sm leading-5 text-pretty text-muted-foreground lg:mt-5 lg:text-[15px] lg:leading-6">
                    {introduction}
                  </p>
                </div>
              </div>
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
