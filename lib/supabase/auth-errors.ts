/**
 * 4xx от Auth — «не вошёл»: нет сессии (AuthSessionMissingError, 400), токен истёк или подделан
 * (AuthApiError 401/403), сессия завершена. Сеть (AuthRetryableFetchError, status 0), 5xx и ответ
 * без статуса (AuthUnknownError) — сбой сервера. Модуль без импортов: его тянет и proxy.ts.
 */
export function isSignedOut(error: { status?: number }): boolean {
  return typeof error.status === "number" && error.status >= 400 && error.status < 500;
}
