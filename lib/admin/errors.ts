import { errorCode } from "@/lib/log-code";

/**
 * Ожидаемые исходы действий админки — не сбой, в журнал не пишутся: занятый адрес (23505),
 * используемая запись (23503), CHECK (23514), нет прав (42501), строки нет (P0002, PGRST116),
 * отказы резерва и версии (RQ001–RQ010, IT001–IT002). Всё остальное — сбой: журнал получает scope и код.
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
  "RQ005",
  "RQ006",
  "RQ007",
  "RQ008",
  "RQ009",
  "RQ010",
  "IT001",
  "IT002",
  "RF001",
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
    case "RQ010":
      return "Старая продажа. Перед возвратом в продажу нужно сверить историю сделки.";
    case "IT001":
      return "Карточка изменилась. Откройте актуальную версию и сравните данные перед сохранением.";
    case "IT002":
      return "Для отмены продажи подтвердите действие «Вернуть в продажу».";
    case "RQ005":
      return "Предмет в резерве по заявке. Завершите продажу или снимите резерв в заявке.";
    case "RQ009":
      return "Предмет продан по заявке. Отменить продажу можно только в этой заявке.";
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
  if (code === "23514" && constraint === RESERVED_FACTORY_SLUG) return RESERVED_FACTORY_SLUG_MESSAGE;
  if (code === "23514" && isSlugConstraint(constraint)) return SLUG_CHECK_MESSAGE;
  return isFieldError(code)
    ? `Не удалось ${verb}. Проверьте поля.`
    : `Не удалось ${verb}: сбой сервера. Попробуйте ещё раз.`;
}

/** Адреса strana и priznaki у фабрик заняты страницами справочника (0030). */
const RESERVED_FACTORY_SLUG = "makers_reference_slug_reserved";
const RESERVED_FACTORY_SLUG_MESSAGE = "Адреса strana и priznaki заняты справочником марок — выберите другой.";

/**
 * Ошибка сохранения в справочнике марок (марка, надпись, источник, фабрика): текст и поле формы.
 * 23505 и CHECK различаются по имени ограничения; прочие классы 22/23 — «Проверьте поля».
 */
export function referenceSaveError(error: unknown): { error: string; field?: string } {
  const code = errorCodeOf(error);
  const constraint = violatedConstraint(error);
  if (code === "23505") {
    if (constraint === "marks_maker_slug_key") return { error: "Такой адрес (slug) уже есть у этой фабрики.", field: "slug" };
    if (constraint?.endsWith("slug_key")) return { error: "Такой адрес (slug) уже занят.", field: "slug" };
    return { error: "Такая запись уже есть." };
  }
  if (code === "23514") {
    if (constraint === RESERVED_FACTORY_SLUG) return { error: RESERVED_FACTORY_SLUG_MESSAGE, field: "slug" };
    if (constraint?.endsWith("_years_order")) {
      const field = constraint.startsWith("makers") ? "active_to" : "year_to";
      return { error: "«Год до» не может быть раньше «Год от»", field };
    }
    if (isSlugConstraint(constraint)) return { error: SLUG_CHECK_MESSAGE, field: "slug" };
  }
  if (code === "23503") return { error: "Связанная запись не найдена — обновите страницу." };
  if (code === "42501") return { error: "Нет доступа" };
  return {
    error: isFieldError(code) ? "Не удалось сохранить. Проверьте поля." : "Не удалось сохранить: сбой сервера. Попробуйте ещё раз.",
  };
}

const errorCodeOf = (error: unknown): string | null => {
  const code = (error as { code?: unknown } | null | undefined)?.code;
  return typeof code === "string" ? code : null;
};

/** Ошибки RPC резерва (0025, 0036). RQ002 передаёт названия, RQ007 — номер позиции. */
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
    case "RQ005":
      return "У заявки активный резерв — нажмите «Продано» или «Снять резерв».";
    case "RQ006":
      return "Предметы проданы по этой заявке — статус остаётся «Сделка».";
    case "RQ007":
      return details && /^[1-9][0-9]{0,4}$/.test(details)
        ? `Позиция №${details} не найдена в каталоге. Состав заявки не изменён.`
        : "Предмет не найден в каталоге. Состав заявки не изменён.";
    case "RQ008":
      return "Заявка или её состав изменились. Обновите заявку и проверьте предметы.";
    case "RQ010":
      return itemSaveErrorMessage(code);
    case "RQ009":
      return "Откройте заявку, по которой продан предмет.";
    case "P0002":
      return "Заявка не найдена";
    case "42501":
      return "Нет доступа";
    default:
      return "Не удалось изменить резерв. Попробуйте ещё раз.";
  }
}
