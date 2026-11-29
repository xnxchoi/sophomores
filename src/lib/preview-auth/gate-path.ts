/** The gate's own address (owner, 29 Nov: "Change it to enter"). */
export const GATE_PATH = "/enter";

/**
 * A return address after the gate, or null: only a same-origin absolute path ("/shop?x=1"). No scheme, no "//" or
 * backslash (protocol-relative or Windows-style), no control characters, not the gate itself, at most 2048 characters.
 */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f\u007f]/.test(value)) return null;
  let url: URL;
  try { url = new URL(value, "https://gate.invalid"); } catch { return null; }
  if (url.origin !== "https://gate.invalid" || url.pathname === GATE_PATH) return null;
  return `${url.pathname}${url.search}`;
}
