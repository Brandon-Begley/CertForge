import { redact, redactText } from "./redact";

type Level = "debug" | "info" | "warn" | "error";
const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

/** Minimal structured logger (JSON lines). All fields pass through the redactor. */
export function createLogger(scope: string, minLevel: Level = (process.env.LOG_LEVEL as Level) || "info") {
  const emit = (level: Level, msg: string, fields?: Record<string, unknown>) => {
    if (ORDER[level] < ORDER[minLevel]) return;
    const line = JSON.stringify({
      t: new Date().toISOString(),
      level,
      scope,
      msg: redactText(msg),
      ...(fields ? (redact(fields) as Record<string, unknown>) : {}),
    });
    (level === "error" || level === "warn" ? process.stderr : process.stdout).write(line + "\n");
  };
  return {
    debug: (msg: string, f?: Record<string, unknown>) => emit("debug", msg, f),
    info: (msg: string, f?: Record<string, unknown>) => emit("info", msg, f),
    warn: (msg: string, f?: Record<string, unknown>) => emit("warn", msg, f),
    error: (msg: string, f?: Record<string, unknown>) => emit("error", msg, f),
  };
}
export type Logger = ReturnType<typeof createLogger>;
