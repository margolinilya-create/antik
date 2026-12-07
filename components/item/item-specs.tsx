import Link from "next/link";
import { conditionLabel, formatDating, formatDimensions, formatWeight } from "@/lib/format";
import type { ItemDetail } from "@/types/database";

export interface ItemSpec {
  label: string;
  value: React.ReactNode;
}

const LINK = "text-accent transition-colors hover:text-accent-soft";

/**
 * Строки блока характеристик карточки предмета. Мастер ведёт на `/maker/<slug>`, «Датировка» —
 * на лендинг эпохи `/era/<slug>`, если у предмета есть эпоха (внутренние ссылки на лендинги, §8).
 */
export function itemSpecs(item: ItemDetail): ItemSpec[] {
  const dimensions = formatDimensions(item);
  const dating = formatDating(item);
  const weight = formatWeight(item.weight_g);
  return [
    item.maker && {
      label: "Мастер / автор",
      value: <Link href={`/maker/${item.maker.slug}`} className={LINK}>{item.maker.name_ru}</Link>,
    },
    dating && {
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
