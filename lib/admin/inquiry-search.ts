import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import type { InboxParams } from "./inquiry-filters";

const NAME = "reliqua_inbox";
const TTL_SECONDS = 15 * 60;
const entries = z.array(z.object({
  user: z.string(), key: z.string(), text: z.string().min(1).max(160), expires: z.number(),
})).max(3);

async function searches(user: string) {
  const value = (await cookies()).get(NAME)?.value;
  if (!value) return [];
  try {
    return entries.parse(JSON.parse(Buffer.from(value, "base64url").toString("utf8")))
      .filter((entry) => entry.user === user && entry.expires > Date.now());
  } catch {
    return [];
  }
}

/** До трёх независимых вкладок. Без истории поиска в URL и localStorage. */
export async function saveInquirySearch(user: string, value: string) {
  const text = value.replaceAll("\0", "").trim().slice(0, 160);
  if (!text) return undefined;
  const key = crypto.randomUUID();
  const recent = await searches(user);
  const stored = [{ user, key, text, expires: Date.now() + TTL_SECONDS * 1000 }, ...recent.slice(0, 2)];
  (await cookies()).set(NAME, Buffer.from(JSON.stringify(stored)).toString("base64url"), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict",
    maxAge: TTL_SECONDS, path: "/admin/inquiries",
  });
  return key;
}

/** При потере cookie нельзя выгрузить сводку без фильтра вместо результатов поиска. */
export async function inquiryQuery(user: string, { search, ...params }: InboxParams) {
  if (!search) return params;
  const entry = (await searches(user)).find((v) => v.key === search);
  return entry ? { ...params, query: entry.text } : null;
}
