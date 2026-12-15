import { z } from "zod";
import { isUuid } from "@/lib/admin/ids";
import { contactKind } from "@/lib/admin/interests";

export const interestInput = z.object({
  item_id: z.string().refine(isUuid, "Выберите предмет."),
  inquiry_id: z.string().refine(isUuid).nullable(),
  customer_name: z.string().trim().min(1, "Укажите имя.").max(120),
  contact: z.string().trim().max(254).refine((value) => !!contactKind(value), "Укажите телефон, email или @имя в Telegram."),
  state: z.enum(["interested", "contacted", "closed"]),
  follow_up_on: z.iso.date("Проверьте дату следующего контакта.").nullable(),
  note: z.string().trim().max(2000, "Сократите заметку до 2 000 знаков."),
}).transform((row) => ({ ...row, follow_up_on: row.state === "closed" ? null : row.follow_up_on }));

export const versionedInterest = z.object({
  id: z.string().refine(isUuid),
  updated_at: z.iso.datetime({ offset: true }),
});
export type InterestInput = z.input<typeof interestInput>;
export type InterestVersion = z.infer<typeof versionedInterest>;
