import { Check } from "lucide-react";
import { cn } from "../../../lib/utils";

/**
 * Where a registration stands (owner, 29 Nov: "take the registration or sign-in layout of the immersive one and the
 * multi-step"). Arc's Multi-step form lends the skeleton: an ordered list of numbered markers, the current one marked
 * as the step, finished ones ticked. The look is ours: monochrome marks on Carbon (sign-in stays monochrome), a row on
 * a phone and a column beside the title from lg. It lists only the steps on the path the person is actually on; the
 * caller decides that, so the count never promises a step they will skip.
 */
export function SignInProgress({
  label,
  steps,
  current,
  doneLabel
}: {
  /** Names the list for assistive tech, such as "Sign-up steps". */
  label: string;
  steps: readonly string[];
  /** Zero-based index of the step in progress. */
  current: number;
  /** Spoken after a finished step's name. */
  doneLabel: string;
}) {
  return (
    <ol aria-label={label} className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 lg:flex-col lg:gap-3">
      {steps.map((step, index) => (
        <li
          key={step}
          aria-current={index === current ? "step" : undefined}
          className={cn(
            "flex min-h-6 items-center gap-2.5 text-[13px] leading-5",
            index === current ? "text-foreground" : "text-muted-foreground"
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "grid size-6 shrink-0 place-items-center rounded-full border text-[11px] font-medium tabular-nums transition-[background-color,border-color,color] duration-200 ease-out",
              index < current && "border-foreground/40 text-foreground",
              index === current && "border-foreground bg-foreground text-carbon-deep",
              index > current && "border-foreground/20"
            )}
          >
            {index < current ? <Check className="size-3.5" strokeWidth={2} /> : index + 1}
          </span>
          <span>
            {step}
            {index < current && <span className="sr-only">, {doneLabel}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
