import type { Metadata } from "next";
import Link from "next/link";
import { registrationLabel, site } from "@/lib/site";
import { pageMeta } from "@/lib/seo/meta";

// Редакция для согласования с владельцем и юристом.
export const metadata: Metadata = pageMeta({
  path: "/oferta",
  title: "Публичная оферта",
  description:
    "Условия приобретения антиквариата в RELIQUA. Как запросить стоимость предмета и согласовать резерв, оплату и доставку.",
});

const updated = "15 декабря 2026 г.";

export default function OfferPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="eyebrow">Юридическая информация</p>
        <h1 className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-4xl">
          Публичная оферта
        </h1>
        <p className="mt-3 text-sm text-muted">Проект документа от {updated}</p>
        <div className="gold-rule mt-6 w-16" />
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-ink/85 [&_a]:underline [&_a]:underline-offset-2 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-ink [&_h2]:tracking-tight [&_h2]:pt-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_p]:text-ink/85">
        <p>
          Продавец — {site.legal.entity}, ИНН {site.legal.inn}, {registrationLabel()}{" "}
          {site.legal.ogrn}. Документ описывает условия приобретения антикварных
          предметов на сайте {site.url}.
        </p>

        <h2>1. Предмет оферты</h2>
        <p>
          Галерея предлагает антикварные предметы из каталога. Каждый экземпляр
          представлен в единственном числе. Фотографии и описание приведены в карточке предмета.
        </p>

        <h2>2. Заявка и резерв</h2>
        <p>
          Заявка на сайте нужна для обсуждения покупки. Её отправка не означает
          согласия на покупку и не закрепляет предмет за покупателем. Возможность
          и срок резерва покупатель и галерея согласуют отдельно.
        </p>

        <h2>3. Цена и оплата</h2>
        <p>
          Для предметов с пометкой «Цена по запросу» галерея сообщает стоимость
          в ответ на обращение. Цену и порядок оплаты стороны согласуют отдельно.
          При отправке заявки оплата не требуется.
        </p>

        <h2>4. Доставка</h2>
        <p>
          Возможность, способ, сроки и стоимость доставки стороны согласуют
          отдельно для каждого предмета.
        </p>

        <h2>5. Гарантии</h2>
        <p>
          Галерея гарантирует подлинность предметов. Экспертное заключение
          предоставляется по согласованию.
          Подробнее — в разделе{" "}
          <Link href="/guarantees" className="text-accent hover:underline">
            «Гарантии»
          </Link>
          .
        </p>

        <h2>6. Персональные данные</h2>
        <p>
          При отправке заявки покупатель отдельно подтверждает согласие на обработку
          персональных данных. Порядок обработки описан в{" "}
          <Link
            href="/politika-konfidencialnosti"
            className="text-accent hover:underline"
          >
            Политике конфиденциальности
          </Link>
          .
        </p>

        <h2>7. Реквизиты продавца</h2>
        <ul>
          <li>{site.legal.entity}</li>
          <li>ИНН {site.legal.inn}</li>
          <li>{registrationLabel()} {site.legal.ogrn}</li>
          <li>Регион регистрации — {site.legal.registrationRegion}</li>
          {site.legal.legalAddress && <li>Адрес для корреспонденции — {site.legal.legalAddress}</li>}
          {site.email && site.emailHref && <li><a href={site.emailHref}>{site.email}</a></li>}
          {site.phone && site.phoneHref && <li><a href={site.phoneHref}>{site.phone}</a></li>}
        </ul>
      </div>
    </article>
  );
}
