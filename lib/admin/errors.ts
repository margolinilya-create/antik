import { errorCode } from "@/lib/log-code";

/**
 * Ожидаемые исходы действий админки — не сбой, в журнал не пишутся: занятый адрес (23505),
 * используемая запись (23503), CHECK (23514), нет прав (42501), строки нет (P0002, PGRST116),
 * отказы резерва (RQ001–RQ004). Всё остальное — сбой: журнал получает scope и код.
 */
const EXPECTED_CODES: ReadonlySet<string> = new Set([
  "23505",
  "23503",
  "23514",
  "42501",
  "P0002",
  "PGRST116",
  "RQ001",
  "RQ002",
  "RQ003",
  "RQ004",
]);

/** Ожидаемый ли это отказ (тогда в журнал не пишем). Нет кода — сбой. */
export function isExpectedFailure(code?: string | null): boolean {
  return typeof code === "string" && EXPECTED_CODES.has(code);
}

/** SQLSTATE классов 22 (данные) и 23 (ограничения): виноваты поля формы, а не сервер. */
const isFieldError = (code?: string | null): boolean => typeof code === "string" && /^2[23][0-9A-Z]{3}$/.test(code);

/** Ограничение цены «по запросу» (0020): единственный CHECK, о котором текст про цену. */
export const PRICE_ON_REQUEST_CONSTRAINT = "items_price_on_request_hides_price";
const SLUG_CHECK_MESSAGE = "Проверьте поля: адрес (slug) — только латинские буквы, цифры и дефисы.";

/**
 * Ограничения адреса: slug_redirects_* (0018, 0029) и <таблица>_slug_check (0029) — не любое
 * «path» (storage_path, cover_path).
 */
const isSlugConstraint = (constraint?: string | null): boolean =>
  typeof constraint === "string" && /(^|_)slug(_|$)/.test(constraint);

/** Имя нарушенного ограничения из текста ошибки Postgres («… violates check constraint "имя"»). */
export function violatedConstraint(error: unknown): string | null {
  const message = (error as { message?: unknown } | null | undefined)?.message;
  if (typeof message !== "string") return null;
  return message.match(/constraint "([^"]+)"/)?.[1] ?? null;
}

/**
 * Текст ошибки сохранения предмета по SQLSTATE; для 23514 (CHECK) — по имени ограничения:
 * текст про цену — только для ограничения цены, адрес — для ограничений адреса (в т. ч.
 * slug_redirects), прочее — «Проверьте поля».
 */
export function itemSaveErrorMessage(code?: string | null, constraint?: string | null): string {
  switch (code) {
    case "23505":
      return "Такой slug уже занят — измените название или укажите свой slug.";
    case "23514":
      if (constraint === PRICE_ON_REQUEST_CONSTRAINT) return "Цена «по запросу»: оставьте поле «Цена» пустым.";
      if (isSlugConstraint(constraint)) return SLUG_CHECK_MESSAGE;
      return "Ошибка сохранения. Проверьте поля.";
    case "42501":
      return "Нет доступа";
    case "P0002":
      return "Предмет не найден — обновите страницу.";
    default:
      return isFieldError(code)
        ? "Ошибка сохранения. Проверьте поля."
        : "Сбой сервера — предмет не сохранён. Попробуйте ещё раз.";
  }
}

/** Ошибка сохранения предмета: текст и, если известно, поле формы, у которого его показать. */
export function itemSaveError(error: unknown): { error: string; field?: "price" | "slug" } {
  const code = errorCode(error);
  const constraint = code === "23514" ? violatedConstraint(error) : null;
  const message = itemSaveErrorMessage(code, constraint);
  if (code === "23505" || message === SLUG_CHECK_MESSAGE) return { error: message, field: "slug" };
  if (constraint === PRICE_ON_REQUEST_CONSTRAINT) return { error: message, field: "price" };
  return { error: message };
}

/** Ошибка сохранения статьи журнала по SQLSTATE; 23514 адреса (0029) — текст про slug. */
export function journalSaveErrorMessage(code?: string | null, constraint?: string | null): string {
  if (code === "23514" && isSlugConstraint(constraint)) return SLUG_CHECK_MESSAGE;
  switch (code) {
    case "23505":
      return "Статья с таким адресом уже есть — измените адрес (slug).";
    case "42501":
      return "Нет доступа";
    case "PGRST116":
      return "Статья не найдена — обновите страницу.";
    default:
      return isFieldError(code)
        ? "Не удалось сохранить статью. Проверьте поля."
        : "Сбой сервера — статья не сохранена. Попробуйте ещё раз.";
  }
}

/**
 * Ошибка записи справочника: адрес занят, адрес не по правилу (0029), нет прав (42501 — RLS), поля
 * или сбой сервера.
 */
export function taxonomySaveErrorMessage(
  code: string | null,
  verb: "сохранить" | "создать" | "удалить",
  constraint?: string | null,
): string {
  if (code === "42501") return `Не удалось ${verb}: нет прав.`;
  if (code === "23505") return "Такой адрес (slug) уже занят — укажите другой.";
  if (code === "23514" && isSlugConstraint(constraint)) return SLUG_CHECK_MESSAGE;
  return isFieldError(code)
    ? `Не удалось ${verb}. Проверьте поля.`
    : `Не удалось ${verb}: сбой сервера. Попробуйте ещё раз.`;
}

/** Ошибки RPC резерва (0025). details — названия занятых предметов из RQ002. */
export function reservationErrorMessage(code?: string | null, details?: string | null): string {
  switch (code) {
    case "RQ001":
      return "В заявке нет предметов из каталога — резервировать нечего.";
    case "RQ002":
      return `Резерв не поставлен: не в наличии — ${details || "часть предметов"}. Остальные предметы заявки не тронуты.`;
    case "RQ003":
      return "Заявка закрыта («Сделка» или «Отказ») — верните её «В работу», чтобы поставить резерв.";
    case "RQ004":
      return "У заявки нет активного резерва — обновите страницу.";
    case "P0002":
      return "Заявка не найдена";
    case "42501":
      return "Нет доступа";
    default:
      return "Не удалось изменить резерв. Попробуйте ещё раз.";
  }
}
