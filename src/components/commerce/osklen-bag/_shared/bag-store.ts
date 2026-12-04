import type { MouseEvent } from "react";

/**
 * The bag drawer's open state, shared by the header's Cart link and the product page's add-to-bag link. It holds a
 * boolean and whether a drawer is mounted on this page; no personal data, so nothing here needs clearing at sign-out.
 * Where no drawer is mounted (every shop page but the Osklen ones), the links keep their /shop/cart navigation.
 */
let open = false;
let mounted = false;
const listeners = new Set<() => void>();

const emit = () => { for (const listener of listeners) listener(); };

export function subscribeBag(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const bagOpen = () => open;
export const bagServerOpen = () => false;

export function setBagOpen(next: boolean) {
  if (open === next) return;
  open = next;
  emit();
}

export function setBagMounted(next: boolean) {
  if (mounted === next) return;
  mounted = next;
  if (!next && open) open = false;
  emit();
}

/** A link's click: opens the drawer in place when one is mounted; otherwise the link navigates as it always has. */
export function openBagFromLink(event: MouseEvent<HTMLElement>) {
  if (!mounted) return;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  setBagOpen(true);
}
