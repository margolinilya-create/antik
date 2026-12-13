/** Editorial links refer to existing records; public queries remove hidden/unpublished targets. */
const PORCELAIN = ["lfz", "dulevo", "gardner", "kuznetsov", "popov", "meissen", "sevres", "kpm", "gzhel", "baranovka", "batenin", "gorodnitsa", "konakovo", "kornilov", "korosten", "miklashevsky", "pesochnoe", "polonne", "riga", "safronov", "verbilki", "yusupov-arkhangelskoe"];
const SILVER = ["faberge", "ovchinnikov", "sazikov", "khlebnikov", "grachev", "bolin"];

export const ARTICLE_BRANDS: Record<string, readonly string[]> = {
  "imperatorskiy-farfor-kleyma": ["lfz"],
  "sovetskiy-farfor-lfz-dulevo": ["lfz", "dulevo"],
  "staraya-gzhel-kak-otlichit": ["gzhel"],
  "kleyma-na-russkom-serebre": SILVER,
  "modern-steklo-galle-podlinnik": ["galle"],
  "samovary-istoriya-i-vybor": ["batashev"],
};

export function brandTopicSlugs(makerSlug?: string): { terms: string[]; posts: string[] } {
  const specificPosts = Object.entries(ARTICLE_BRANDS).filter(([, brands]) => makerSlug && brands.includes(makerSlug)).map(([slug]) => slug);
  if (makerSlug && PORCELAIN.includes(makerSlug)) {
    return { terms: makerSlug === "meissen" ? ["kobalt", "biskvit", "podglazurnaya-rospis", "shinuazri"] : ["farfor", "biskvit", "podglazurnaya-rospis", "kobalt"], posts: [...specificPosts, "kak-otlichit-podlinnyy-antikvariat", "kak-uhazhivat-za-antikvariatom"] };
  }
  return { terms: [], posts: [...specificPosts, "provenans-pochemu-vazhna-istoriya", "kak-uhazhivat-za-antikvariatom"] };
}
