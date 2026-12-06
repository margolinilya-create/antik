/** Текст ошибки сохранения предмета по SQLSTATE от Postgres/PostgREST. */
export function itemSaveErrorMessage(code?: string | null): string {
  switch (code) {
    case "23505":
      return "Такой slug уже занят — измените название или укажите свой slug.";
    case "23514":
      return "Цена «по запросу»: оставьте поле «Цена» пустым.";
    case "42501":
      return "Нет доступа";
    default:
      return "Ошибка сохранения. Проверьте поля.";
  }
}

/** Ошибка сохранения статьи журнала по SQLSTATE. */
export function journalSaveErrorMessage(code?: string | null): string {
  switch (code) {
    case "23505":
      return "Статья с таким адресом уже есть — измените адрес (slug).";
    case "42501":
      return "Нет доступа";
    default:
      return "Не удалось сохранить статью. Проверьте поля.";
  }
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
