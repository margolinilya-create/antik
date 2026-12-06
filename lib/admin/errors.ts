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
