import type { Config } from "payload";

type PostgresDiagnostic = { code: string; message: string };
const messages: Readonly<Record<string, string>> = {
  "23503": "PostgreSQL foreign key violation",
  "23505": "PostgreSQL unique constraint violation",
  "25006": "PostgreSQL read-only transaction",
  "28P01": "PostgreSQL password authentication failed",
  "3D000": "PostgreSQL database does not exist",
  "40001": "PostgreSQL serialization failure",
  "40P01": "PostgreSQL deadlock detected",
  "42501": "PostgreSQL permission denied",
  "42P01": "PostgreSQL undefined table",
  "53300": "PostgreSQL connection limit reached",
  "57014": "PostgreSQL query cancelled",
  "57P01": "PostgreSQL administrative shutdown",
  "57P02": "PostgreSQL crash shutdown",
  "57P03": "PostgreSQL cannot connect now",
};

export function postgresTickError(error: unknown): PostgresDiagnostic | undefined {
  // Drizzle can wrap the driver error in a message containing the query and its parameters.
  // Read only the code; even the driver's own message can contain database values.
  try {
    for (let depth = 0; depth < 8 && error instanceof Error; depth++) {
      const { code, cause } = error as Error & { code?: unknown };
      if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code) && /[0-9]/.test(code)) {
        return { code, message: messages[code] ?? "PostgreSQL reported an error" };
      }
      error = cause;
    }
  } catch { /* Malformed failure objects still get the fixed fallback line. */ }
}

export function tickStartupLogger(record: (diagnostic: PostgresDiagnostic) => void) {
  // Payload logs the driver error before rethrowing a new Error without a cause.
  // Capture the safe diagnostic without forwarding any Payload log arguments to a destination.
  return { destination: { write() {} }, options: {
    level: "error", enabled: true,
    hooks: { logMethod([value]) {
      if (!value || typeof value !== "object" || !("err" in value)) return;
      const diagnostic = postgresTickError(value.err);
      if (diagnostic) record(diagnostic);
    } },
  } } satisfies Config["logger"];
}

export function tickErrorLine(error: unknown, startup?: PostgresDiagnostic): string {
  return JSON.stringify({
    event: "tick_error",
    ...(postgresTickError(error) ?? startup ?? { message: "No safe PostgreSQL detail available" }),
  });
}
