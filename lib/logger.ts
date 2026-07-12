import "server-only";

type LogLevel = "info" | "warn" | "error";
type LogFields = Record<string, string | number | boolean | undefined>;

/** Minimal structured (JSON-lines) logger — no external dependency. Every
 * production log aggregator (CloudWatch, Datadog, Vercel's own log drain,
 * etc.) can parse JSON lines out of the box, so this is deliberately not a
 * bespoke format that would need a custom parser wired up later. */
function log(level: LogLevel, message: string, fields?: LogFields) {
  const entry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...fields,
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  info: (message: string, fields?: LogFields) => log("info", message, fields),
  warn: (message: string, fields?: LogFields) => log("warn", message, fields),
  error: (message: string, fields?: LogFields) => log("error", message, fields),
};
