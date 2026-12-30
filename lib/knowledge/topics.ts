import { articleMarks } from "./connections";

const SILVER = ["faberge", "ovchinnikov", "sazikov", "khlebnikov", "grachev", "bolin"];

export const ARTICLE_BRANDS: Record<string, readonly string[]> = {
  "imperatorskiy-farfor-kleyma": ["lfz"],
  "sovetskiy-farfor-lfz-dulevo": ["lfz", "dulevo"],
  "staraya-gzhel-kak-otlichit": ["gzhel"],
  "kleyma-na-russkom-serebre": SILVER,
  "modern-steklo-galle-podlinnik": ["galle"],
  "samovary-istoriya-i-vybor": ["batashev"],
  "farfor-rosenthal-podpis-fritz": ["rosenthal"],
};

export function brandTopicSlugs(makerSlug?: string): { terms: string[]; posts: string[] } {
  const posts = Object.entries(ARTICLE_BRANDS)
    .filter(([, brands]) => makerSlug && brands.includes(makerSlug)).map(([slug]) => slug);
  // В самих статьях уже есть ссылки на эти фабрики.
  for (const [article, path] of articleMarks) {
    if (path.split("/")[0] === makerSlug) posts.push(article);
  }
  const terms = makerSlug === "meissen" ? ["kobalt", "biskvit", "podglazurnaya-rospis", "shinuazri"] : [];
  return { terms, posts };
}
