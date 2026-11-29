"use client";

import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/**
 * Payload Live Preview's server-rendered pattern (docs: live-preview/server): the admin iframe posts on every autosave,
 * and the page re-renders on the server with the new draft. Render it only for verified staff in draft mode.
 */
export function RefreshOnSave() {
  const router = useRouter();
  const origin = useSyncExternalStore(noSubscription, () => window.location.origin, () => "");
  if (!origin) return null;
  return <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={origin} />;
}
