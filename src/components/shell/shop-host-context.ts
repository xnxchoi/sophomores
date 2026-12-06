"use client";

import { createContext } from "react";

/** Configured by the server layout. Without a provider, all site links stay relative. */
export const ShopHostContext = createContext<{ commerce: boolean; shopOrigin: string | null; mainOrigin: string | null }>(
  { commerce: true, shopOrigin: null, mainOrigin: null }
);
