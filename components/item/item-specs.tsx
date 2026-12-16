import Link from "next/link";
import { conditionLabel, formatDating, formatDimensions, formatWeight } from "@/lib/format";
import type { ItemDetail } from "@/types/database";

export interface ItemSpec {
  credit?: boolean;
  label: string;
  value: React.ReactNode;
}

const LINK = "text-accent transition-colors hover:text-accent-soft";

/**
 * Мастер ведёт на витрину или прямо в опубликованный справочник. «Датировка» —
 * на лендинг эпохи `/era/<slug>`, если у предмета есть эпоха (внутренние ссылки на лендинги, §8).
 */
export function itemSpecs(item: ItemDetail): ItemSpec[] {
  const dimensions = formatDimensions(item);
  const dating = formatDating(item);
  const weight = formatWeight(item.weight_g);
  const maker = item.maker;
  const makerHref = maker?.show_in_store
    ? `/maker/${maker.slug}`
    : maker?.reference_status === "published" ? `/marki/${maker.slug}` : null;
  return [
    maker && {
      credit: true,
      label: "Мастер / автор",
      value: makerHref ? <Link href={makerHref} className={LINK}>{maker.name_ru}</Link> : maker.name_ru,
    },
    dating && {
      credit: true,
      label: "Датировка",
      value: item.era ? <Link href={`/era/${item.era.slug}`} className={LINK}>{dating}</Link> : dating,
    },
    item.materials.length > 0 && {
      label: "Материал",
      value: item.materials.map((m) => m.name_ru).join(", "),
    },
    item.techniques.length > 0 && {
      label: "Техника",
      value: item.techniques.map((t) => t.name_ru).join(", "),
    },
    item.condition && { label: "Состояние", value: conditionLabel[item.condition] },
    dimensions && { label: "Размеры", value: dimensions },
    weight && { label: "Вес", value: weight },
  ].filter(Boolean) as ItemSpec[];
}
