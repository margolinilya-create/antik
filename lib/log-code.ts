/**
 * Код ошибки Postgres / PostgREST для журнала. В журнал заявок идёт только `scope` и этот код:
 * ни `message`, ни `details`, ни `hint` — в `details` бывает вся отвергнутая строка, то есть
 * имя и контакты посетителя.
 */
export function errorCode(error: unknown): string | null {
  const code = (error as { code?: unknown } | null | undefined)?.code;
  return typeof code === "string" && code !== "" ? code : null;
}
