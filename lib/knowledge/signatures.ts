export const SIGNATURES_PATH = "/collectors/signatures";

export const SIGNATURE_ROLES = {
  paint: "Живописец по фарфору",
  model: "Скульптор · автор модели",
  painting: "Автор картины",
} as const;

export const READING_LABELS = {
  photo: "Чтение по фотографии",
  tentative: "Предварительное чтение",
  comparison: "Надпись на другом экземпляре",
  museum: "По музейной записи",
} as const;

export type SignatureRole = keyof typeof SIGNATURE_ROLES;
export type RoleFilter = SignatureRole | "all";

export interface SignaturePhoto {
  src: string;
  alt: string;
  credit: string;
  rights: "pending" | "cleared";
}

export interface Signature {
  id: string;
  role: SignatureRole;
  reading: string;
  basis: keyof typeof READING_LABELS;
  artist: string | null;
  aliases: string[];
  object: string;
  technique: string | null;
  location: string | null;
  observation: string | null;
  source: { title: string; url: string; note: string };
  limit: string;
  overview: SignaturePhoto | null;
  detail: SignaturePhoto | null;
}

export interface SignatureCard extends Signature {
  itemHref: string | null;
  articleHref: string | null;
}

export function roleFilter(value: string | undefined): RoleFilter {
  return value && Object.hasOwn(SIGNATURE_ROLES, value) ? value as SignatureRole : "all";
}

function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function findSignatures<T extends Signature>(
  entries: readonly T[], query: string, role: RoleFilter = "all",
): T[] {
  const raw = query.trim().slice(0, 100);
  const words = normalize(raw);
  if (raw && !words) return [];
  const compact = words.replaceAll(" ", "");
  const initials = compact.length <= 2 || words.split(" ").every((word) => word.length === 1);
  const spaced = [...compact].join(" ");
  return entries.filter((entry) => {
    if (role !== "all" && entry.role !== role) return false;
    if (!words) return true;
    const readings = [entry.reading, entry.artist ?? "", ...entry.aliases].map(normalize);
    // Монограмма и инициалы должны встречаться отдельно. Не получаем их
    // из середины фамилии, на стыке полей или из комментария об аналоге.
    if (initials) {
      return readings.some((field) => field.split(" ").includes(compact)
        || ` ${field} `.includes(` ${spaced} `));
    }
    // В запросе «G. Фамилия» важна сама начальная буква, а не конец предыдущего слова.
    if (words[1] === " ") return readings.some((field) => ` ${field}`.includes(` ${words}`));
    const fields = [...readings, normalize(entry.object), normalize(SIGNATURE_ROLES[entry.role])];
    return fields.some((field) => field.replaceAll(" ", "").includes(compact));
  });
}
