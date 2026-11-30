import { createAuthHandlers } from "./auth";
import { loadConfig, type PreviewAuthConfig } from "./session";

let config: PreviewAuthConfig | undefined;
let handlers: ReturnType<typeof createAuthHandlers> | undefined;

// Check both authorities: Next can build its URL from the private listener. Every host under the preview host (the
// preview shop host, shop.preview.sophomores.co) is the preview too, so it can never fall outside the gate.
export function isPreviewHost(request: Request): boolean {
  const previewHost = "preview.sophomores.co";
  const host = request.headers.get("host")?.split(":")[0];
  return [host, new URL(request.url).hostname].some(value => {
    const name = value?.toLowerCase().replace(/\.$/, "");
    return name === previewHost || name?.endsWith(`.${previewHost}`) === true;
  });
}

/** Explicit public mode is for the public site; unset configuration fails closed. */
export function authMode(): "protected" | "public" {
  const value = process.env.PREVIEW_AUTH_MODE;
  if (value === undefined || value === "protected") return "protected";
  if (value === "public") return "public";
  throw new Error("Invalid preview authentication mode");
}

/** Read secrets lazily at runtime, never while Next builds the application. */
export function getPreviewConfig(): PreviewAuthConfig {
  config ??= loadConfig();
  return config;
}

/** One limiter and hash gate per application process, not per request. */
export function getPreviewHandlers(): ReturnType<typeof createAuthHandlers> {
  handlers ??= createAuthHandlers(getPreviewConfig());
  return handlers;
}
