import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { TrustBar } from "@/components/layout/TrustBar";
import { CookieBanner } from "@/components/marketing/CookieBanner";
import { Analytics } from "@/components/analytics/Analytics";
import { AttributionCapture } from "@/components/analytics/AttributionCapture";
import { env } from "@/lib/env";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildOrganizationJsonLd } from "@/lib/seo/jsonld";
import { getTestimonialStats } from "@/lib/queries/content";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const rating = await getTestimonialStats();
  return (
    <>
      <JsonLd data={buildOrganizationJsonLd(rating)} />
      <TrustBar />
      <SiteHeader />
      <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-10 md:py-14">
        {children}
      </main>
      <SiteFooter />
      <CookieBanner />
      {/* Порядок важен: эффекты соседей идут по порядку — при отзыве согласия
          кука атрибуции удаляется раньше, чем Analytics перезагрузит страницу. */}
      <AttributionCapture siteHost={new URL(env.siteUrl).host} />
      <Analytics siteHost={new URL(env.siteUrl).host} />
    </>
  );
}
