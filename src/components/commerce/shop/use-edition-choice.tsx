"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Which edition is chosen on a book that carries several (Edition I, owner 30 Nov), shared by the details' picker and
 * the scene's finish swap, which live in different React trees (the details are server-rendered nodes in the page; the
 * swap runs in the shop's home). Per book, per page lifetime; null until something is chosen (the book's default).
 */
const chosen = new Map<string, string>();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function chooseEdition(bookID: string, productID: string) {
  if (chosen.get(bookID) === productID) return;
  chosen.set(bookID, productID);
  listeners.forEach((listener) => listener());
}

/** The book's chosen edition (its product ID), or `initial` until one is chosen. */
export function useEditionChoice(bookID: string | null, initial: string | null) {
  const value = useSyncExternalStore(subscribe, () => (bookID ? chosen.get(bookID) ?? null : null), () => null);
  const choose = useCallback((productID: string) => { if (bookID) chooseEdition(bookID, productID); }, [bookID]);
  return [value ?? initial, choose] as const;
}
