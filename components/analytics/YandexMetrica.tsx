import Script from "next/script";
import { metricaFirstUrl, VISIT_MS } from "@/lib/attribution";
import { useState } from "react";

/**
 * Yandex.Metrica — essential RU-market analytics. Рендерится только из
 * <Analytics> после согласия «Принять все» (id уже проверен как число).
 */
export function YandexMetrica({ id, entry }: {
  id: string;
  entry: { tags: string; at: number } | null;
}) {
  const [firstUrl] = useState(() => {
    if (!entry || !entry.tags || typeof window === "undefined") return;
    const elapsed = Date.now() - entry.at;
    if (elapsed < 0 || elapsed >= VISIT_MS) return;
    return metricaFirstUrl(new URL(window.location.href), entry.tags);
  });
  // Сериализуем только для отложенного согласия, исключая выход из script.
  const source = firstUrl ? JSON.stringify(firstUrl).replaceAll("<", "\\u003c") : "location.href";
  return (
    <>
      <Script id="yandex-metrica" strategy="afterInteractive">
        {`(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,"script","https://mc.yandex.ru/metrika/tag.js?id=${id}","ym");ym(${id},"init",{ssr:true,webvisor:true,clickmap:true,ecommerce:"dataLayer",referrer:document.referrer,url:${source},accurateTrackBounce:true,trackLinks:true});`}
      </Script>
      <noscript>
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://mc.yandex.ru/watch/${id}`}
            style={{ position: "absolute", left: "-9999px" }}
            alt=""
          />
        </div>
      </noscript>
    </>
  );
}
