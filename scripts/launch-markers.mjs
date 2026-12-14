/**
 * Маркеры заглушек в lib/site.ts: пока хоть один остался, сайт не готов к
 * запуску. Общие для pnpm check:launch и юнит-теста контактов.
 */
export const PLACEHOLDER_MARKERS = [
  "Фамилия Имя Отчество",
  "000000000000",
  "reliqua.gallery",
  "120-00-00",
  "Кутузовский проспект, 12",
];

const blank = (v) => typeof v !== "string" || v.trim() === "";

/**
 * Юридические реквизиты — заглушка? Один признак для подвала (строка «ИП … · ИНН … · ОГРН …»
 * выводится только с настоящими реквизитами, §2.4) и для pnpm check:launch.
 * Заглушка — пустое название, ИНН или ОГРН, маркер из PLACEHOLDER_MARKERS в любом поле,
 * ИНН не из 10 / 12 цифр, ОГРН не из 13 / 15 цифр (ОГРНИП) или номер из одних нулей.
 *
 * @param {{ entity?: string; inn?: string; ogrn?: string; legalAddress?: string | null } | null | undefined} legal
 * @returns {boolean}
 */
export function isLegalStub(legal) {
  if (!legal || blank(legal.entity) || blank(legal.inn) || blank(legal.ogrn)) return true;
  const fields = [legal.entity, legal.inn, legal.ogrn, legal.legalAddress].filter((v) => typeof v === "string");
  if (fields.some((v) => PLACEHOLDER_MARKERS.some((m) => v.includes(m)))) return true;
  const inn = legal.inn.trim();
  const ogrn = legal.ogrn.trim();
  if (!/^(\d{10}|\d{12})$/.test(inn) || !/^(\d{13}|\d{15})$/.test(ogrn)) return true;
  return /^0+$/.test(inn) || /^0+$/.test(ogrn);
}
