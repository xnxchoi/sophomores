import { cn } from "@/lib/utils";

/**
 * stripe.press's SafariTopEdgeTint and SafariBottomEdgeTint (components/HomeLayoutStyles/HomeLayoutStyles.f291.ts:183-205,
 * mounted in pages/index.tsx with `data-safari-top-tint` / `data-safari-bottom-tint`): two fixed bands at the window's
 * top and bottom edges, in the page's surface colour, which Safari samples to tint its toolbars. Their condition is CSS
 * only, no browser check: below 900 px wide, and masked fully transparent, so no browser paints them. The bottom one
 * reaches 120 px past the window's foot (132 px tall), under the collapsing toolbar. Their surface colour is the page
 * ground here (bg-background); theirs switches the bottom band to the open book's paper and the top to their boot colour,
 * which the shop doesn't have.
 */
export function SafariEdgeTints() {
  return <>
    <EdgeTint edge="top" />
    <EdgeTint edge="bottom" />
  </>;
}

function EdgeTint({ edge }: { edge: "top" | "bottom" }) {
  return <div aria-hidden="true" data-safari-top-tint={edge === "top" ? "" : undefined} data-safari-bottom-tint={edge === "bottom" ? "" : undefined}
    className={cn("pointer-events-none fixed left-0 z-[2147483646] w-full bg-background [-webkit-mask-image:linear-gradient(transparent,transparent)] [mask-image:linear-gradient(transparent,transparent)] min-[900px]:hidden",
      edge === "top" ? "top-0 h-3" : "-bottom-[120px] h-[132px]")} />;
}
