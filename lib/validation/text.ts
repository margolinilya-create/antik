import { z } from "zod";

/** Необязательный текст из формы: обрезка пробелов, лимит с подписью поля, пусто / нет → null. */
export const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label}: не длиннее ${max} символов`)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);
