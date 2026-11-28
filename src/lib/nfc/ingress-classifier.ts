// NFC request classification on the raw request target, before any URL parsing, decoding or
// normalization by Next or an edge proxy (deployment/NFC-HANDOFF.md, "Public ingress contract").
// The same pattern is meant for the public edge; Proxy applies it as a second line.

// A letter, or its lower- or uppercase byte encoded once or twice.
const letter = (ch: string, lower: string, upper: string) => `(?:${ch}|%(?:25)?(?:${lower}|${upper}))`;
const separator = String.raw`(?:/|\\|%2f|%5c|%252f|%255c)`;
const dot = String.raw`(?:\.|%2e|%252e)`;

const nfc = `${letter("n", "6e", "4e")}${letter("f", "66", "46")}${letter("c", "63", "43")}`;
const after = String.raw`(?:$|[/\\?#;.]|%)`;
const dotDotSegment = `${separator}${dot}${dot}(?:${separator}|$)`;

/**
 * Any spelling that a single or double decode, slash/backslash cleanup or dot-segment removal turns into /nfc:
 * a leading /nfc segment, or an nfc segment anywhere in a path that also has a dot-dot segment.
 */
export const nfcSensitiveTarget = new RegExp(
  `^(?:${separator}(?:${separator}|${dot}{1,2}${separator})*${nfc}${after}` +
  `|(?=[^?#]*?${dotDotSegment})[^?#]*?${separator}${nfc}${after})`,
  "i",
);

/** The only NFC spelling handled past this point: literal lowercase, no encoding, doubled or dot segments, or backslashes. */
const literalNfc = /^\/nfc(?:[/?]|$)/;
const cleanPath = /^\/nfc(?:\/[A-Za-z0-9_-]+)*\/?$/;

export type NfcTargetClass = "other" | "nfc" | "noncanonical";

/** `target` is the origin-form request target: path plus optional query, exactly as received. */
export function classifyNfcTarget(target: string): NfcTargetClass {
  if (!nfcSensitiveTarget.test(target)) return "other";
  if (!literalNfc.test(target)) return "noncanonical";
  const queryAt = target.indexOf("?");
  const path = queryAt === -1 ? target : target.slice(0, queryAt);
  return cleanPath.test(path) ? "nfc" : "noncanonical";
}

/** The raw target of an absolute request URL, found without URL parsing. */
export function rawRequestTarget(url: string): string {
  const scheme = url.indexOf("://");
  const start = scheme === -1 ? -1 : url.indexOf("/", scheme + 3);
  if (start === -1) return "/";
  const fragment = url.indexOf("#", start);
  return fragment === -1 ? url.slice(start) : url.slice(start, fragment);
}
