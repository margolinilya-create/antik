const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** id из формы или URL — до того, как он попадёт в запрос. */
export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID.test(v);
}
