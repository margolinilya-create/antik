import { describe, expect, it } from "vitest";
import {
  OFFER_MAX,
  contactSchema,
  leadIssue,
  newsletterEmail,
  newsletterSource,
  parseOfferAmount,
  stripControlChars,
} from "@/lib/validation/lead";
import { inquirySchema } from "@/lib/validation/inquiry";
import { LEAD_LIMITS } from "@/lib/lead-form";

/** Русский текст без английских слов Zod («Too big», «expected», «Invalid»); названия каналов — можно. */
const expectRussian = (message: string) =>
  expect(message.replace(/Telegram|[Ee]mail/g, ""), message).not.toMatch(/[A-Za-z]/);

const base = { customer_name: "Иван Петров", phone: "+7 999 123-45-67" };

/** Обе схемы контактов: заявки карточки и страниц (contactSchema) и корзина (inquirySchema). */
const SCHEMAS = [
  ["contactSchema", contactSchema],
  ["inquirySchema (корзина)", inquirySchema],
] as const;

describe.each(SCHEMAS)("%s: лимиты, обрезка и русские тексты (B-02, B-09, D-05, D-06)", (_n, schema) => {
  const issue = (input: Record<string, unknown>) => {
    const r = schema.safeParse(input);
    expect(r.success, JSON.stringify(input).slice(0, 80)).toBe(false);
    return r.error!.issues[0];
  };

  it.each([
    ["customer_name", "И".repeat(121), "Имя: не длиннее 120 символов"],
    ["phone", "1".repeat(41), "Телефон: не длиннее 40 символов"],
    ["telegram", "@".repeat(81), "Telegram: не длиннее 80 символов"],
    ["email", `${"a".repeat(250)}@b.ru`, "Email: не длиннее 254 символов"],
    ["message_ru", "я".repeat(3001), "Сообщение: не длиннее 3000 символов"],
  ])("%s длиннее лимита — «%s» у поля", (field, value, message) => {
    expect(issue({ ...base, [field]: value })).toMatchObject({ path: [field], message });
  });

  it("лимиты совпадают с maxLength полей формы", () => {
    expect(LEAD_LIMITS).toEqual({ customer_name: 120, phone: 40, telegram: 80, email: 254, message_ru: 3000 });
  });

  it("на ровно лимите — проходит", () => {
    const r = schema.safeParse({
      customer_name: "И".repeat(120),
      phone: `+${"7".repeat(20)}`,
      telegram: "t".repeat(80),
      email: `${"a".repeat(64)}@example.ru`,
      message_ru: "я".repeat(3000),
    });
    expect(r.success, JSON.stringify(r.error?.issues)).toBe(true);
  });

  it("имя из пробелов, пустое или отсутствующее — «Укажите имя», имя обрезается", () => {
    expect(issue({ ...base, customer_name: "   " })).toMatchObject({ path: ["customer_name"], message: "Укажите имя" });
    expect(issue({ ...base, customer_name: undefined })).toMatchObject({ message: "Укажите имя" });
    expect(issue({ ...base, customer_name: null })).toMatchObject({ message: "Укажите имя" });
    expect(schema.safeParse({ ...base, customer_name: "  Иван  " }).data?.customer_name).toBe("Иван");
  });

  it("без контакта — ошибка у телефона; контакт из пробелов не считается", () => {
    expect(issue({ customer_name: "Иван" }).path).toEqual(["phone"]);
    expect(issue({ customer_name: "Иван", phone: "  ", telegram: " ", email: " " }).path).toEqual(["phone"]);
    expect(schema.safeParse({ customer_name: "Иван", telegram: "@ivan" }).success).toBe(true);
    expect(schema.safeParse({ customer_name: "Иван", email: " ivan@example.com " }).data?.email).toBe("ivan@example.com");
  });

  it("пустые и пробельные контакты — undefined, а не пустая строка в БД", () => {
    const d = schema.parse({ ...base, telegram: "   ", email: "", message_ru: "  " });
    expect(d.telegram).toBeUndefined();
    expect(d.email).toBeUndefined();
    expect(d.message_ru).toBeUndefined();
  });

  it("почта: форма x@y.z, строже правила БД (0029)", () => {
    for (const bad of ["not-an-email", "a@b", "a b@c.ru", "@c.ru"]) {
      expect(issue({ customer_name: "Иван", email: bad })).toMatchObject({ path: ["email"], message: "Некорректный email" });
    }
  });

  it("телефон (B-07): цифры, пробелы и + - ( ); от 7 до 20 цифр", () => {
    for (const ok of ["+7 (999) 123-45-67", "89991234567", "1234567", "+1 234 567 8901 2345 6789"]) {
      expect(schema.safeParse({ ...base, phone: ok }).success, ok).toBe(true);
    }
    for (const bad of ["abc", "+7 999 abc", "8-999-123-45-67 доб. 5", "+7.999.123.45.67"]) {
      expect(issue({ ...base, phone: bad }), bad).toMatchObject({
        path: ["phone"],
        message: "Телефон: только цифры, пробелы и знаки + - ( )",
      });
    }
    for (const bad of ["1", "12-34-56", "+" + "1".repeat(21)]) {
      expect(issue({ ...base, phone: bad }), bad).toMatchObject({ path: ["phone"], message: "Телефон: от 7 до 20 цифр" });
    }
  });

  it("управляющие символы (B-11): NUL и прочие C0, кроме \\n и \\t, вырезаются из всех текстовых полей", () => {
    const d = schema.parse({
      customer_name: "Ив\u0000ан",
      phone: "+7\u0007 999 123 45 67",
      telegram: "@iv\u001Ban",
      email: "iv\u0000an@example.com",
      message_ru: "строка 1\r\nстрока\u0000 2\tконец\u001F",
    });
    expect(d).toMatchObject({
      customer_name: "Иван",
      phone: "+7 999 123 45 67",
      telegram: "@ivan",
      email: "ivan@example.com",
      message_ru: "строка 1\nстрока 2\tконец",
    });
  });

  it("имя из одних управляющих символов — «Укажите имя»", () => {
    expect(issue({ ...base, customer_name: "\u0000\u0001\u0002" })).toMatchObject({ message: "Укажите имя" });
  });

  it("все тексты ошибок — по-русски, на любом мусоре", () => {
    const junk = [
      { customer_name: 5, phone: {}, email: [], telegram: true, message_ru: 1 },
      { customer_name: "x".repeat(500), phone: "x".repeat(500), email: "x".repeat(500), telegram: "x".repeat(500), message_ru: "x".repeat(9000) },
      {},
      { customer_name: null, phone: null, email: null, telegram: null, message_ru: null },
    ];
    for (const input of junk) {
      const r = schema.safeParse(input);
      expect(r.success).toBe(false);
      for (const i of r.error!.issues) expectRussian(i.message);
    }
  });
});

describe("stripControlChars", () => {
  it("оставляет \\n и \\t, убирает остальные C0 (в т. ч. \\r)", () => {
    expect(stripControlChars("a\u0000b\u0001c\u0008d\u000Be\u000Cf\r\ng\th\u001F")).toBe("abcdef\ng\th");
  });
  it("обычный текст не трогает", () => {
    expect(stripControlChars("Ваза «Мейсен» — 1890-е")).toBe("Ваза «Мейсен» — 1890-е");
  });
});

describe("leadIssue: первая ошибка и поле для aria-describedby", () => {
  it("поле формы — из пути ошибки", () => {
    const r = contactSchema.safeParse({ ...base, phone: "abc" });
    expect(leadIssue(r.error!)).toEqual({ error: "Телефон: только цифры, пробелы и знаки + - ( )", field: "phone" });
  });
});

describe("parseOfferAmount (D-07)", () => {
  it.each([
    ["65000", 65000],
    ["65 000 ₽", 65000],
    ["1 000,50", 1000.5],
    ["1.000.000", 1000000],
    ["0,01", 0.01],
    ["9 999 999 999", 9_999_999_999],
  ])("%s → %d", (raw, amount) => {
    expect(parseOfferAmount(raw)).toEqual({ amount });
  });

  it("не больше 9 999 999 999 (numeric(12,2)) — русский текст", () => {
    expect(OFFER_MAX).toBe(9_999_999_999);
    for (const raw of ["10000000000", "99 999 999 999 ₽", "9999999999,5"]) {
      expect(parseOfferAmount(raw), raw).toEqual({ error: "Сумма: не больше 9 999 999 999" });
    }
  });

  it("пусто, ноль, мусор и меньше копейки (0.001 округлится в БД до 0) — «Укажите сумму предложения»", () => {
    for (const raw of ["", "0", "abc", "0.001", "0.004", null, undefined]) {
      expect(parseOfferAmount(raw), String(raw)).toEqual({ error: "Укажите сумму предложения" });
    }
  });

  it("сумма округляется до копеек, как в БД", () => {
    expect(parseOfferAmount("100,555")).toEqual({ amount: 100555 });
    expect(parseOfferAmount("100.005")).toEqual({ amount: 100.01 });
  });
});

describe("подписка", () => {
  it("почта: русские тексты, обрезка, лимит 254, управляющие символы вырезаются", () => {
    expect(newsletterEmail.safeParse(" a@b.ru ").data).toBe("a@b.ru");
    expect(newsletterEmail.safeParse("a\u0000@b.ru").data).toBe("a@b.ru");
    expect(newsletterEmail.safeParse("nope").error?.issues[0]?.message).toBe("Введите корректный email");
    expect(newsletterEmail.safeParse(null).error?.issues[0]?.message).toBe("Введите корректный email");
    expect(newsletterEmail.safeParse(`${"a".repeat(250)}@b.ru`).error?.issues[0]?.message).toBe(
      "Email: не длиннее 254 символов",
    );
  });

  it("источник (D-08): только значения, которые шлёт сайт, иначе — по умолчанию", () => {
    expect(newsletterSource("footer")).toBe("footer");
    expect(newsletterSource("home")).toBe("home");
    for (const raw of [null, "", "x".repeat(300), "admin", "footer ", 5]) {
      expect(newsletterSource(raw as never), String(raw).slice(0, 10)).toBe("site");
    }
  });
});
