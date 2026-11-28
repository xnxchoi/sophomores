import { escapeOrigin, foregroundOpen, panelOpen } from "@/components/shell/_shared/escape-layers";

/**
 * The shop's character shortcuts (Space, C, ~, H, i, J, K, <, >, x) belong to the shop and its reader only (Review-B
 * HOLDs on a10cf9d5d and 1d617d280): they act when focus is inside the shop or on no control. They yield while the key is being typed into an editable field or composed by an IME, while focus
 * is in the site header, one of its panels or the menu, and while a foreground layer is open: the guide (a Base UI
 * Dialog), any modal dialog, an open header panel or the open header menu. The layer reads are the shell's own
 * (`shell/_shared/escape-layers.ts`), so the shop and the shell agree on what is in front. Pure: no React; shared by
 * shop-home.tsx and use-look-inside.tsx, which own the listeners.
 */
export function shortcutYields(event: KeyboardEvent): boolean {
  if (event.isComposing || event.keyCode === 229) return true;
  const doc = document, target = event.target;
  if (target instanceof Element
    && target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false']), [role=textbox]")) return true;
  const origin = escapeOrigin(target, doc);
  if (origin === "header" || origin === "panel" || origin === "menu") return true;
  // Focus inside the shop (its root carries data-shop-root: the scene, the reader's bar, the site menu, the cart
  // column), or on no control at all (the body, where focus rests on the shop page); anything else, such as a footer
  // link, keeps its keys.
  if (origin === "page" && !(target instanceof Element && target.closest("[data-shop-root]"))) return true;
  return foregroundOpen(doc) || panelOpen(doc) || doc.querySelector("[data-menu='open']") !== null;
}
