import "server-only";

type Context = Record<string, unknown>;

/** Сервер пишет ошибки в журнал процесса Next.js. */
export function logError(error: unknown, context?: Context): void {
  const payload = {
    level: "error",
    time: new Date().toISOString(),
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    ...context,
  };
  console.error("[error]", JSON.stringify(payload));
}
