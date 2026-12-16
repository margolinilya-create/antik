import { describe, it, expect } from "vitest";
import {
  itemMetaDescription,
  itemMetaTitle,
  truncateMeta,
  type ItemMetaInput,
} from "@/lib/seo/item-meta";
import { seedPublishedItems } from "./seed-items";

const BANNED = /магазин|доставк|₽|(^|[^а-яё])руб(л|\.|\s|$)/i;
const DANGLING_END = /[,;:—–]\s*…?$/;

function item(over: Partial<ItemMetaInput> = {}): ItemMetaInput {
  return {
    title_ru: "Предмет",
    subtitle_ru: null,
    description_ru: null,
    seo_title: null,
    seo_description: null,
    status: "in_stock",
    price: null,
    price_on_request: true,
    condition: null,
    year_made_text: null,
    length_mm: null,
    height_mm: null,
    width_mm: null,
    depth_mm: null,
    diameter_mm: null,
    category: null,
    era: null,
    maker: null,
    materials: [],
    techniques: [],
    ...over,
  };
}

const porcelain = { slug: "farfor", name_ru: "Фарфор" };
const seed = seedPublishedItems();
const pantera = seed.find((i) => i.slug === "pantera-meissen");

/**
 * Фикстуры §2.1 аудита SEO (qa-e-report). Длинные описания подстаканника и «Головы лошади» в снимке
 * нет — восстановлены по началу текста из аудита (обрезка зависит только от первых 160 символов).
 */
const FIXTURES: { name: string; input: ItemMetaInput; expected: string }[] = [
  {
    name: "geisha (in_stock): подзаголовок «Фарфор» не заменяет описание, добор правдой",
    input: item({ title_ru: "Гейша", subtitle_ru: "Фарфор", category: porcelain }),
    expected:
      "Гейша — фарфор. В наличии в галерее RELIQUA, цена по запросу. Фото, видео и отчёт о состоянии — по запросу. Подбор антиквариата под запрос.",
  },
  {
    name: "zhar-ptitsa-kover (in_stock): вместо «Антикварный предмет в наличии.»",
    input: item({
      title_ru: '"Жар-птица" ковер',
      category: { slug: "kovry", name_ru: "Ковры и гобелены" },
    }),
    expected:
      '"Жар-птица" ковер — ковры и гобелены. В наличии в галерее RELIQUA, цена по запросу. Фото, видео и отчёт о состоянии — по запросу.',
  },
  {
    name: "ikona-1859 (in_stock): раздел «Иконы» уже в названии",
    input: item({ title_ru: "Икона 1859", category: { slug: "ikony", name_ru: "Иконы" } }),
    expected:
      "Икона 1859. В наличии в галерее RELIQUA, цена по запросу. Фото, видео и отчёт о состоянии — по запросу. Подбор антиквариата под запрос.",
  },
  {
    name: "pantera-meissen (in_stock): описание раньше подзаголовка, обрезка по слову",
    input: item({
      title_ru: "«Пантера» Meissen",
      subtitle_ru: "Фарфор",
      description_ru: pantera?.description_ru ?? null,
      category: porcelain,
    }),
    expected:
      "Фарфоровая скульптура «Пантера», созданная выдающимся немецким скульптором Эрихом Эме (1889–1970) для мануфактуры Meissen, является одним из наиболее…",
  },
  {
    name: "serebryanii-podstakannik (in_stock): без висящего тире",
    input: item({
      title_ru: "Серебряный подстаканник",
      description_ru:
        "Антикварный серебряный подстаканник работы московского серебряных дел мастера Карла Францевича Фендта — яркий образец русского ювелирного искусства конца XIX — начала XX века.",
    }),
    expected:
      "Антикварный серебряный подстаканник работы московского серебряных дел мастера Карла Францевича Фендта — яркий образец русского ювелирного искусства конца XIX…",
  },
  {
    name: "golova-loshadi-daum-france (in_stock): не посреди слова",
    input: item({
      title_ru: "«Голова лошади» Daum France",
      description_ru:
        "Хрустальная скульптура «Голова лошади» (Tête de Cheval), созданная знаменитой французской мануфактурой Daum France в 1990-х годах, является ярким примером современного французского стекла.",
    }),
    expected:
      "Хрустальная скульптура «Голова лошади» (Tête de Cheval), созданная знаменитой французской мануфактурой Daum France в 1990-х годах, является ярким примером…",
  },
  {
    name: "pantera-meissen, если продана: начинается с «Продано»",
    input: item({
      title_ru: "«Пантера» Meissen",
      subtitle_ru: "Фарфор",
      description_ru: pantera?.description_ru ?? null,
      category: porcelain,
      status: "sold",
    }),
    expected:
      "Продано. Фарфоровая скульптура «Пантера», созданная выдающимся немецким скульптором Эрихом Эме (1889–1970) для мануфактуры Meissen, является одним из наиболее…",
  },
  {
    name: "geisha, если в резерве: «В резерве.» первым, как «Продано.», и лист ожидания",
    input: item({ title_ru: "Гейша", subtitle_ru: "Фарфор", category: porcelain, status: "reserved" }),
    expected:
      "В резерве. Гейша — фарфор. Можно оставить заявку в лист ожидания. Фото, видео и отчёт о состоянии — по запросу. Подбор антиквариата под запрос.",
  },
];

describe("itemMetaDescription — фикстуры аудита", () => {
  it("в снимке есть pantera-meissen с длинным описанием", () => {
    expect(pantera?.description_ru?.length ?? 0).toBeGreaterThan(160);
  });

  for (const f of FIXTURES) {
    it(f.name, () => {
      const d = itemMetaDescription(f.input);
      expect(d).toBe(f.expected);
      expect(d.length).toBeGreaterThanOrEqual(120);
      expect(d.length).toBeLessThanOrEqual(160);
      expect(d).not.toMatch(BANNED);
      expect(d).not.toMatch(DANGLING_END);
    });
  }
});

describe("itemMetaDescription — правила", () => {
  it.each([
    { price: 76543, price_on_request: false, onRequest: false },
    { price: 76543, price_on_request: true, onRequest: true },
    { price: null, price_on_request: false, onRequest: true },
    { price: null, price_on_request: true, onRequest: true },
  ])("режим цены совпадает с кнопкой без вывода суммы: %j", ({ price, price_on_request, onRequest }) => {
    const d = itemMetaDescription(item({ price, price_on_request }));
    expect(d.includes("цена по запросу")).toBe(onRequest);
    expect(d).toContain("В наличии в галерее RELIQUA");
    expect(d.replace(/\s/g, "")).not.toContain("76543");
    expect(d).not.toMatch(BANNED);
  });

  it("seo_description владельца важнее описания; пробелы нормализуются", () => {
    const d = itemMetaDescription(
      item({ seo_description: "  Своё   описание\nвладельца.  ", description_ru: "x".repeat(300) }),
    );
    expect(d).toBe("Своё описание владельца.");
  });

  it("проданный предмет начинается с «Продано» в каждой ветке и без «в наличии»", () => {
    const variants = [
      item({ status: "sold", seo_description: "Текст владельца о вазе." }),
      item({ status: "sold", description_ru: pantera?.description_ru ?? null }),
      item({ status: "sold", title_ru: "Ваза", description_ru: "Короткое описание." }),
      item({ status: "sold", title_ru: "Ваза" }),
    ];
    for (const v of variants) {
      const d = itemMetaDescription(v);
      expect(d.startsWith("Продано")).toBe(true);
      expect(d).not.toMatch(/в наличии/i);
      expect(d).not.toContain("Антикварный предмет в наличии");
    }
  });

  const maker = { slug: "batashev", name_ru: "Баташёвъ", name_en: "Batashev", show_in_store: true, reference_status: "draft" } as const;

  it("в описании не дублирует русское имя мастера, уже указанного латиницей", () => {
    const d = itemMetaDescription(item({ title_ru: "Ваза BATASHEV", maker }));
    expect(d).toContain("Ваза BATASHEV");
    expect(d).not.toContain("Баташёвъ");
  });

  it("факты: мастер, датировка, материал (кроме совпадающего с разделом), техника, размеры, состояние, короткое описание", () => {
    const d = itemMetaDescription(
      item({
        title_ru: "Самовар",
        category: { slug: "samovary", name_ru: "Самовары" },
        maker,
        year_made_text: "около 1890",
        materials: [{ slug: "latun", name_ru: "Латунь" }],
        techniques: [{ slug: "chekanka", name_ru: "Чеканка" }],
        height_mm: 450,
        condition: "excellent",
      }),
    );
    expect(d).toBe(
      "Самовар, Баташёвъ, около 1890. Материал: латунь. Техника: чеканка. Размеры: 45 см. Состояние: отличное. В наличии в галерее RELIQUA, цена по запросу.",
    );
    expect(d.length).toBeLessThanOrEqual(160);
  });

  it("короткое описание идёт после фактов; длинный итог режется по концу предложения", () => {
    const d = itemMetaDescription(
      item({
        title_ru: "Самовар",
        category: { slug: "samovary", name_ru: "Самовары" },
        maker,
        year_made_text: "около 1890",
        materials: [{ slug: "latun", name_ru: "Латунь" }],
        techniques: [{ slug: "chekanka", name_ru: "Чеканка" }],
        height_mm: 450,
        condition: "excellent",
        description_ru: "Клеймо на крышке",
      }),
    );
    expect(d).toBe(
      "Самовар, Баташёвъ, около 1890. Материал: латунь. Техника: чеканка. Размеры: 45 см. Состояние: отличное. Клеймо на крышке.",
    );
  });

  it("в сгенерированном тексте нет слова «антикварный»", () => {
    const d = itemMetaDescription(item({ title_ru: "Ваза", category: porcelain }));
    expect(d).not.toMatch(/антикварн/i);
  });
});

describe("truncateMeta", () => {
  it("до 160 символов — как есть", () => {
    expect(truncateMeta("Короткий текст.")).toBe("Короткий текст.");
  });

  it("режет по концу предложения в диапазоне 120–160", () => {
    const first = "А".repeat(10) + " " + "б".repeat(120) + ".";
    const s = `${first} Второе предложение, которое уже не помещается в предел длины описания.`;
    expect(truncateMeta(s)).toBe(first);
  });

  it("иначе — по слову с «…», без висящих предлогов и знаков", () => {
    const s = `${"слово ".repeat(25)}для, — и продолжение текста`;
    const out = truncateMeta(s);
    expect(out.endsWith("слово…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(160);
  });
});

describe("снимок витрины seed.test.sql", () => {
  it("в снимке есть опубликованные предметы", () => {
    expect(seed.length).toBeGreaterThan(10);
  });

  for (const status of ["in_stock", "reserved", "sold"] as const) {
    it(`описания (${status}): 120–160 или весь текст, без запретных слов и обрывков, уникальны`, () => {
      const descriptions = seed.map((s) => {
        const it = { ...s, status };
        const d = itemMetaDescription(it);
        expect(d, s.slug).not.toMatch(BANNED);
        expect(d, s.slug).not.toMatch(DANGLING_END);
        expect(d.length, s.slug).toBeLessThanOrEqual(160);
        if (d.length < 120) {
          // Короче 120 — только если весь текст источника короче.
          expect(d.endsWith("…"), s.slug).toBe(false);
        }
        if (d.endsWith("…")) {
          // Обрезка по границе слова: в источнике за этим словом пробел или знак.
          const body = d.slice(0, -1).replace(/^(Продано|В резерве)\. /, "");
          const source = (s.seo_description ?? s.description_ru ?? "").replace(/\s+/g, " ").trim();
          expect(source.startsWith(body), s.slug).toBe(true);
          expect(source[body.length], s.slug).toMatch(/[\s,.;:!?»)—–-]/);
        }
        if (status === "sold") expect(d.startsWith("Продано"), s.slug).toBe(true);
        // Пометка резерва — в начале, как «Продано.»: обрезка по 160 её не съест (W2-P).
        if (status === "reserved") expect(d.startsWith("В резерве"), s.slug).toBe(true);
        return d;
      });
      expect(new Set(descriptions).size).toBe(seed.length);
    });
  }

  it("заголовки: с брендом шаблона не длиннее 65, уникальны, бренда нет внутри", () => {
    const titles = seed.map((s) => {
      const t = itemMetaTitle(s);
      expect(`${t} — RELIQUA`.length, s.slug).toBeLessThanOrEqual(65);
      expect(t, s.slug).not.toMatch(/RELIQUA/i);
      return t;
    });
    expect(new Set(titles).size).toBe(seed.length);
  });
});

describe("itemMetaTitle", () => {
  it("раздел строчными, если его нет в названии", () => {
    expect(itemMetaTitle({ title_ru: "Гейша", seo_title: null, category: porcelain })).toBe("Гейша, фарфор");
  });

  it("раздел уже в названии — без изменений", () => {
    expect(
      itemMetaTitle({ title_ru: "Икона 1859", seo_title: null, category: { slug: "ikony", name_ru: "Иконы" } }),
    ).toBe("Икона 1859");
    expect(
      itemMetaTitle({ title_ru: "Фарфоровая ваза Rosenthal", seo_title: null, category: porcelain }),
    ).toBe("Фарфоровая ваза Rosenthal");
  });

  it("раздел не добавляется, если итог длиннее 55", () => {
    const title = "«Императорский пингвин с пингвинёнком» Hutschenreuther";
    expect(itemMetaTitle({ title_ru: title, seo_title: null, category: porcelain })).toBe(title);
  });

  it("название длиннее 55 укорачивается: сначала без скобок, затем по слову", () => {
    expect(
      itemMetaTitle({
        title_ru: "Тафельауфзатц с фигурками детей Carl Thieme (Potschappel)",
        seo_title: null,
        category: porcelain,
      }),
    ).toBe("Тафельауфзатц с фигурками детей Carl Thieme, фарфор");
    const long = itemMetaTitle({ title_ru: `${"Слово ".repeat(12)}конец`, seo_title: null, category: null });
    expect(long.length).toBeLessThanOrEqual(55);
    expect(long.endsWith("Слово…")).toBe(true);
  });

  it("seo_title владельца — как есть, но без бренда в конце", () => {
    expect(itemMetaTitle({ title_ru: "x", seo_title: "Ваза Галле | RELIQUA", category: porcelain })).toBe("Ваза Галле");
    expect(itemMetaTitle({ title_ru: "x", seo_title: "Ваза Галле", category: porcelain })).toBe("Ваза Галле");
  });

  it("seo_title из одного бренда — название предмета", () => {
    expect(itemMetaTitle({ title_ru: "Гейша", seo_title: " | RELIQUA", category: null })).toBe("Гейша");
  });
});
