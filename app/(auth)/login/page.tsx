import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { AdminWordmark } from "@/components/admin/AdminWordmark";
import { LoginForm } from "./LoginForm";
import styles from "./login.module.css";

export const metadata: Metadata = {
  title: "Вход в админ-панель",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className={`ym-hide-content ${styles.page}`}>
      <header className={styles.header}>
        <span className={styles.brand}>
          <AdminWordmark />
        </span>
        {/* Витрина со счётчиками открывается в новом документе, как в админке. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium hover:underline">
          <ArrowLeft size={17} strokeWidth={1.6} aria-hidden />
          На сайт
        </a>
      </header>
      <figure className={styles.art}>
        <div className={styles.painting}>
          <Image
            src="/hero-gallery.jpg"
            alt=""
            fill
            loading="eager"
            sizes="(min-width: 900px) max(54vw, 125vh), 100vw"
            className="object-cover"
          />
        </div>
        <figcaption className={styles.caption}>
          <span>Давид Тенирс Младший</span>
          <span>Галерея эрцгерцога Леопольда Вильгельма, ок. 1651</span>
        </figcaption>
      </figure>
      <section className={styles.panel}>
        <h1 className="text-balance font-display font-medium">Вход для команды</h1>
        <Suspense fallback={<div className="min-h-72" role="status" aria-label="Загрузка формы" />}>
          <LoginForm />
        </Suspense>
      </section>
    </main>
  );
}
