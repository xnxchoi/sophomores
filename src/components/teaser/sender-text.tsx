import { Fragment } from "react";
import { BrandMark } from "@/components/core/BrandMark";

/**
 * A CMS-written sender line ("From: sophomores", "sophomores is typing") with the brand name drawn as the BrandMark, never
 * as plain text (wordmark rule). The editor keeps writing the word; screen readers still read it.
 */
export function SenderText({ text }: { text: string }) {
  const parts = text.split(/(sophomores)/i);
  return (
    <>
      {parts.map((part, index) =>
        /^sophomores$/i.test(part) ? (
          <Fragment key={index}>
            <BrandMark className="h-[0.8em] align-baseline" />
            <span className="sr-only">{part}</span>
          </Fragment>
        ) : (
          part
        )
      )}
    </>
  );
}
