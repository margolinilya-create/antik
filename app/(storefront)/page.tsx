import type { Metadata } from "next";
import { pageMeta, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/seo/meta";
import Link from "next/link";
import Image from "next/image";
import { Sparkles, Landmark, KeyRound, ArrowUpRight } from "lucide-react";
import { Gallery } from "@/components/item/Gallery";
import { collectionSections, CollectionSections } from "@/components/catalog/CollectionSections";
import { displayImages, displayTitle } from "@/lib/format/collection";
import { getItemBySlug, searchItems } from "@/lib/queries/items";
import { formatDating } from "@/lib/format";
import { showcaseCovers } from "@/lib/queries/showcase";
import { bestEffort } from "@/lib/queries/result";
import { listTestimonials, listFeaturedJournalPosts } from "@/lib/queries/content";
import { listVisibleCategories } from "@/lib/queries/taxonomy";
import { listBrands } from "@/lib/queries/makers";
import { ItemCard } from "@/components/catalog/ItemCard";
import { JournalCard } from "@/components/journal/JournalCard";
import { MakerSpotlight } from "@/components/marketing/MakerSpotlight";
import { GuaranteesStrip } from "@/components/marketing/GuaranteesStrip";
import { Testimonials } from "@/components/marketing/Testimonials";
import { Newsletter } from "@/components/marketing/Newsletter";

export const revalidate = 3600;

export const metadata: Metadata = pageMeta({
  path: "/",
  title: SITE_TITLE,
  absoluteTitle: true,
  description: SITE_DESCRIPTION,
});

const MARKERS = [
  { Icon: Sparkles, title: "Кураторский отбор" },
  { Icon: Landmark, title: "Европейское наследие" },
  { Icon: KeyRound, title: "Предметы с\u00a0историей" },
];

export default async function HomePage() {
  const [result, testimonials, posts, categories, makers, covers] =
    await Promise.all([
      searchItems({ limit: 8, sort: "newest" }),
      listTestimonials(3),
      listFeaturedJournalPosts(3),
      listVisibleCategories(),
      listBrands(),
      showcaseCovers(),
    ]);
  const focus = covers.find((cover) => cover.category_slug === null);
  const featuredCandidate = focus ? await bestEffort(() => getItemBySlug(focus.item_slug), null) : null;
  const spotlightMakers = makers.filter((m) => m.tagline_ru).slice(0, 3);
  const featured = featuredCandidate?.status === "in_stock" && featuredCandidate.images.length > 0
    ? featuredCandidate : null;
  const arrivals = result.items.filter((item) => item.slug !== featured?.slug).slice(0, 6);
  const sections = await collectionSections(categories, result);

  return (
    <div className="home-page">
      {featured ? (
        <section aria-labelledby="featured-title" className="featured">
          <Gallery images={displayImages(featured, focus?.image_id)} title={featured.title_ru} feature />
          <div className="min-w-0">
            <p className="object-credit">
              {featured.maker?.name_ru && <span>{featured.maker.name_ru}</span>}
              {formatDating(featured) && <span>{formatDating(featured)}</span>}
            </p>
            <h1 id="featured-title" className="font-display text-accent">{displayTitle(featured)}</h1>
            {focus?.caption_ru && (
              <p className="featured-caption text-muted">
                <span className="hidden sm:inline">{focus.caption_ru}</span>
                <span className="sm:hidden">{focus.mobile_caption_ru || focus.caption_ru}</span>
              </p>
            )}
            <div className="featured-actions flex flex-wrap items-center gap-x-5 gap-y-1 lg:gap-x-8">
              <Link href={`/item/${featured.slug}`} className="gallery-primary">Рассмотреть предмет <ArrowUpRight size={17} aria-hidden /></Link>
              <Link href="/catalog" className="gallery-text-link">Весь каталог</Link>
            </div>
          </div>
        </section>
      ) : (
        <section className="relative ml-[calc(50%-50vw)] flex min-h-[clamp(21rem,48svh,28rem)] sm:min-h-[clamp(28rem,58svh,38rem)] w-screen items-end overflow-hidden">
          <Image
            src="/hero-gallery.jpg"
            alt=""
            fill
            // LCP главной: eager + fetchPriority="high" вместо устаревшего priority (Next 16); preload-ссылку
            // с fetchPriority="high" React 19 поднимает в <head> сам.
            loading="eager"
            fetchPriority="high"
            sizes="100vw"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
          <div className="relative z-10 mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-12 text-[#f6f2ea]">
            <p className="text-xs uppercase tracking-[0.34em] text-[#e7dcc6]">
              Антикварная галерея
            </p>
            <h1 className="mt-3 font-display max-w-3xl text-4xl font-medium leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              Предметы с{"\u00a0"}историей
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#f6f2ea] sm:text-base">
              Антиквариат, искусство и редкие предметы. Каждый — в единственном экземпляре.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/catalog"
                className="inline-flex min-h-12 items-center gap-6 bg-[#f6f2ea] px-6 py-3 text-sm font-medium text-ink transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                Смотреть коллекцию <ArrowUpRight size={17} aria-hidden />
              </Link>
              <Link href="/concierge" className="inline-flex min-h-12 items-center text-sm underline underline-offset-4 text-[#f6f2ea] focus-visible:outline-white">
                Подбор под запрос
              </Link>
            </div>
          </div>
        </section>

      )}
      {sections.length > 0 && <CollectionSections sections={sections} total={result.total} compact />}

      {(!featured || arrivals.length > 0) && <section className="catalog-arrivals">
        {/* Заголовок сжимается до самого длинного слова; не хватает и этого (320 px) — ссылка уходит строкой ниже. */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-min grow basis-0">
            <p className="eyebrow text-accent">Коллекция</p>
            <h2 className="mt-2 font-display text-2xl font-medium tracking-tight sm:text-3xl">
              Новые поступления
            </h2>
          </div>
          <Link
            href="/catalog"
            className="gallery-text-link"
          >
            Все предметы <ArrowUpRight size={15} aria-hidden />
          </Link>
        </div>
        {arrivals.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12">
            {arrivals.map((item) => (
              <ItemCard key={item.id} item={item} grid="arrivals" />
            ))}
          </div>
        ) : (
          <p className="border border-dashed border-line px-4 py-16 text-center text-sm text-muted">
            Каталог пока пуст.
          </p>
        )}
      </section>}

      <section className="grid gap-px border border-line bg-line sm:grid-cols-2">
        <div className="bg-surface p-7 sm:p-10">
          <p className="eyebrow">Для коллекционеров</p>
          <h2 className="mt-3 font-display text-2xl sm:text-3xl">Ищете особенный предмет?</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">Назовите модель, мануфактуру или эпоху. При покупке через галерею подбор бесплатный.</p>
          <Link href="/concierge" className="gallery-text-link mt-5">Заказать подбор <ArrowUpRight size={15} aria-hidden /></Link>
        </div>
        <div className="bg-surface p-7 sm:p-10">
          <p className="eyebrow">Для владельцев</p>
          <h2 className="mt-3 font-display text-2xl sm:text-3xl">Предложить антиквариат</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">Для бесплатной оценки опишите предмет и добавьте ссылку на фотографии.</p>
          <Link href="/sell" className="gallery-text-link mt-5">Оставить заявку <ArrowUpRight size={15} aria-hidden /></Link>
        </div>
      </section>

      {/* Intro — gallery statement + line-icon trust markers */}
      <section className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <div>
          <p className="text-base leading-relaxed text-muted sm:text-lg">
            В галерее RELIQUA можно выбрать фарфор, художественное стекло, серебро
            и живопись. Мы гарантируем подлинность предметов. Экспертное заключение
            предоставляем по согласованию.
          </p>
          <Link
            href="/about"
            className="link-underline mt-6 inline-block pb-1 text-xs font-medium uppercase tracking-[0.2em] text-ink"
          >
            О RELIQUA
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-6">
          {MARKERS.map(({ Icon, title }) => (
            <div key={title} className="flex flex-col items-center text-center">
              <Icon className="size-7 text-ink" strokeWidth={1} aria-hidden />
              <p className="mt-4 text-xs leading-relaxed text-muted">
                {title}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust */}
      <GuaranteesStrip />

      {/* Social proof */}
      <Testimonials items={testimonials} />

      {/* Maker spotlight */}
      <MakerSpotlight makers={spotlightMakers} />

      {/* Топ журнала */}
      {posts.length > 0 && (
        <section>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="min-w-min grow basis-0">
              <p className="eyebrow text-accent">Топ журнала</p>
              <h2 className="mt-2 font-display text-2xl font-medium tracking-tight sm:text-3xl">
                Гиды коллекционеру
              </h2>
            </div>
            <Link
              href="/journal"
              className="link-underline shrink-0 whitespace-nowrap pb-1 text-xs font-medium uppercase tracking-[0.18em] text-muted hover:text-ink"
            >
              Все статьи →
            </Link>
          </div>
          <div className="grid gap-px border border-line bg-line md:grid-cols-3">
            {posts.map((p) => (
              <JournalCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-wrap items-center justify-between gap-5 border-y border-line py-7 sm:py-10">
        <div className="max-w-2xl">
          <p className="eyebrow">Справочник коллекционера</p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl">Клейма фарфоровых мануфактур</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">Изучайте марки, фабрики и признаки датировки фарфора.</p>
        </div>
        <Link href="/marki" className="gallery-text-link">Открыть справочник <ArrowUpRight size={15} aria-hidden /></Link>
      </section>

      {/* Newsletter */}
      <section id="newsletter" className="scroll-mt-24 border border-line bg-surface p-6 sm:p-12">
        <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight sm:text-3xl">
              Новые поступления — первыми
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Подпишитесь, и мы сообщим о новых предметах в коллекции раньше
              остальных. Без спама — только стоящее.
            </p>
          </div>
          <Newsletter source="home" />
        </div>
      </section>
    </div>
  );
}

