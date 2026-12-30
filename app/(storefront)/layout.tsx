import "./collection.css";
import "./knowledge.css";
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
import { listFooterCategories } from "@/lib/queries/taxonomy";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [rating, categories] = await Promise.all([getTestimonialStats(), listFooterCategories()]);
  return (
    <>
      <JsonLd data={buildOrganizationJsonLd(rating)} />
      <a href="#main-content" className="skip-link">Перейти к содержимому</a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1280px] scroll-mt-24 flex-1 px-5 py-10 md:py-14">
        {children}
      </main>
      <TrustBar />
      <SiteFooter categories={categories} />
      <CookieBanner />
      <Analytics siteHost={new URL(env.siteUrl).host} />
      <AttributionCapture siteHost={new URL(env.siteUrl).host} />
    </>
  );
}

