import type { ReactNode } from "react";
import { segmentNamespaces } from "@/i18n/client-namespaces";
import { SegmentMessages } from "../_intl/segment-messages";

// The Teaser's sign-up receives its own copy only (src/i18n/client-namespaces.ts).
export default function PreLaunchLayout({ children }: { children: ReactNode }) {
  return <SegmentMessages namespaces={segmentNamespaces["pre-launch"]}>{children}</SegmentMessages>;
}
