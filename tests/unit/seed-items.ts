import { readFileSync } from "node:fs";
import path from "node:path";
import type { ItemDetail } from "@/types/database";

/**
 * Опубликованные предметы публичного снимка витрины `supabase/seed.test.sql` — без БД:
 * файл разбирается как есть (его пишет scripts/dump-fixtures.mjs: `insert into t (cols) values (...);`,
 * литералы — `null`, `true`/`false`, числа и строки в одинарных кавычках с удвоением `''`).
 */

type Row = Record<string, string | number | boolean | null>;

function parseValues(src: string, start: number): Row[keyof Row][] {
  const values: Row[keyof Row][] = [];
  let i = start;
  for (;;) {
    while (src[i] === " " || src[i] === "," || src[i] === "\n") i++;
    if (src[i] === ")") return values;
    if (src[i] === "'") {
      let j = i + 1;
      let buf = "";
      for (;;) {
        if (src[j] === "'" && src[j + 1] === "'") {
          buf += "'";
          j += 2;
        } else if (src[j] === "'") {
          break;
        } else {
          buf += src[j];
          j++;
        }
      }
      values.push(buf);
      i = j + 1;
    } else {
      const m = /^[^,)]+/.exec(src.slice(i, i + 64));
      if (!m) throw new Error(`seed.test.sql: не разобрать значение на позиции ${i}`);
      const token = m[0].trim();
      values.push(
        token === "null" ? null : token === "true" ? true : token === "false" ? false : Number(token),
      );
      i += m[0].length;
    }
  }
}

function parseSeed(): Record<string, Row[]> {
  const src = readFileSync(path.resolve(__dirname, "../../supabase/seed.test.sql"), "utf8");
  const tables: Record<string, Row[]> = {};
  for (const m of src.matchAll(/^insert into (\w+) \(([^)]*)\) values \(/gm)) {
    const cols = m[2].split(",").map((c) => c.trim());
    const values = parseValues(src, m.index + m[0].length);
    if (values.length !== cols.length) {
      throw new Error(`seed.test.sql: ${m[1]} — ${values.length} значений на ${cols.length} колонок`);
    }
    (tables[m[1]] ??= []).push(Object.fromEntries(cols.map((c, k) => [c, values[k]])));
  }
  return tables;
}

const PUBLISHED = new Set(["in_stock", "reserved", "sold"]);

/** Опубликованные предметы снимка в форме ItemDetail (без фото: метаданным они не нужны). */
export function seedPublishedItems(): ItemDetail[] {
  const t = parseSeed();
  const byId = (table: string) =>
    new Map((t[table] ?? []).map((r) => [r.id as string, r]));
  const categories = byId("categories");
  const eras = byId("eras");
  const makers = byId("makers");
  const materials = byId("materials");
  const techniques = byId("techniques");
  const ref = (map: Map<string, Row>, id: unknown) => {
    const r = typeof id === "string" ? map.get(id) : undefined;
    return r ? { slug: r.slug as string, name_ru: r.name_ru as string } : null;
  };
  const makerRef = (id: unknown): ItemDetail["maker"] => {
    const maker = ref(makers, id);
    if (!maker || typeof id !== "string") return null;
    const data = makers.get(id);
    return {
      ...maker,
      name_en: typeof data?.name_en === "string" ? data.name_en : null,
      show_in_store: data?.show_in_store !== false,
      reference_status: data?.reference_status === "published" ? "published" : "draft",
    };
  };

  return (t.items ?? [])
    .filter((r) => PUBLISHED.has(r.status as string))
    .map((r) => ({
      ...(r as unknown as ItemDetail),
      category: ref(categories, r.category_id),
      era: ref(eras, r.era_id),
      maker: makerRef(r.maker_id),
      materials: (t.item_materials ?? [])
        .filter((l) => l.item_id === r.id)
        .map((l) => ref(materials, l.material_id))
        .filter((x): x is { slug: string; name_ru: string } => x !== null),
      techniques: (t.item_techniques ?? [])
        .filter((l) => l.item_id === r.id)
        .map((l) => ref(techniques, l.technique_id))
        .filter((x): x is { slug: string; name_ru: string } => x !== null),
      images: [],
    }));
}
