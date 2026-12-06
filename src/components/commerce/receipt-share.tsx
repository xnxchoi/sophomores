"use client";

import { useEffect, useState } from "react";
import { CopyButton } from "@/components/core/Button";

export function ReceiptShare({ href, label }: { href: string; label: string }) {
  const [link, setLink] = useState("");
  useEffect(() => {
    setLink(new URL(href, window.location.origin).href);
  }, [href]);
  // Share an authenticated URL, not address or payment information.
  return <CopyButton value={link} label={label} disabled={!link} variant="plain" className="min-h-12" />;
}
