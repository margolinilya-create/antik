import { z } from "zod";
import { hasContact, leadContactFields } from "@/lib/validation/lead";

/**
 * Заявка из корзины: те же лимиты, обрезка, проверка телефона и очистка, что у остальных форм
 * заявок (`lib/validation/lead.ts`, B-09 / D-05); имя из пробелов — «Укажите имя».
 */
export const inquirySchema = z
  .object({
    item_slug: z.string().optional(),
    type: z.enum(["reserve", "buy", "question"]).default("reserve"),
    ...leadContactFields,
  })
  .refine(hasContact, {
    message: "Укажите хотя бы один контакт: телефон, email или Telegram",
    path: ["phone"],
  });

export type InquiryInput = z.infer<typeof inquirySchema>;
