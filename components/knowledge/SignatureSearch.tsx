"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  findSignatures, READING_LABELS, roleFilter, SIGNATURE_ROLES, SIGNATURES_PATH,
  type RoleFilter, type SignatureCard,
} from "@/lib/knowledge/signatures";

function Reading({ entry, open }: { entry: SignatureCard; open: boolean }) {
  const { source } = entry;
  return (
    <details id={`signature-${entry.id}`} open={open} className="group scroll-mt-24 border-t border-line [overflow-wrap:anywhere]">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-xs font-medium uppercase tracking-wider text-accent">{SIGNATURE_ROLES[entry.role]}</span>
          <span className="mt-1 block font-display text-2xl leading-snug sm:text-3xl">{entry.reading}</span>
          <span className="mt-1 block text-sm text-muted">{entry.object}</span>
          <span className="mt-1 block text-sm font-medium text-accent">{READING_LABELS[entry.basis]}</span>
        </span>
        <span aria-hidden="true" className="text-2xl text-accent before:content-['+'] group-open:before:content-['−']" />
      </summary>

      <div className="mb-6 space-y-4 border-l-2 border-accent pl-4 leading-relaxed sm:pl-6">
        {entry.artist && <p className="font-medium">{entry.artist}</p>}
        {(entry.overview || entry.detail) && (
          <div className="grid gap-4 sm:grid-cols-2">
            {[entry.overview, entry.detail].map((photo, i) => photo?.rights === "cleared" && (
              <figure key={photo.src}>
                <Image src={photo.src} alt={photo.alt} width={440} height={300}
                  sizes="(min-width: 640px) 420px, 90vw" className="h-56 w-full bg-white object-contain" />
                <figcaption className="mt-2 text-xs text-muted">{i ? "Деталь" : "Общий вид"} · {photo.credit}</figcaption>
              </figure>
            ))}
          </div>
        )}
        {entry.observation && (
          <div>
            <p className="font-medium text-accent">Что видно на фотографии</p>
            <p>{entry.observation}</p>
          </div>
        )}
        <div>
          <p className="font-medium text-accent">{source.title}</p>
          <p>{source.note}</p>
        </div>
        {(entry.location || entry.technique) && (
          <p className="text-sm text-muted">{[entry.location, entry.technique].filter(Boolean).join(" · ")}</p>
        )}
        <p>{entry.limit}</p>
        <div className="flex flex-wrap gap-x-6 text-sm font-medium text-accent [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:underline [&_a]:underline-offset-4">
          {entry.itemHref && <a href={entry.itemHref}>Предмет в галерее</a>}
          {entry.articleHref && <a href={entry.articleHref}>Разбор в журнале</a>}
          <a href={source.url} target="_blank" rel="noopener noreferrer">Источник<span aria-hidden="true">&nbsp;↗</span></a>
        </div>
      </div>
    </details>
  );
}

interface Props {
  entries: SignatureCard[];
  initialQuery?: string;
  initialRole?: RoleFilter;
  initialEntry?: string;
}

export function SignatureSearch({ entries, initialQuery = "", initialRole = "all", initialEntry }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [role, setRole] = useState(initialRole);
  const [selected, setSelected] = useState(initialEntry);
  const matches = findSignatures(entries, query, role);
  const first = matches.find((entry) => entry.id === selected) ?? matches[0];

  function filter(q: string, nextRole: RoleFilter) {
    setQuery(q);
    setRole(nextRole);
    setSelected(undefined);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (nextRole !== "all") params.set("role", nextRole);
    window.history.replaceState(null, "", window.location.pathname + (params.size ? `?${params}` : ""));
  }

  return (
    <div>
      <form role="search" aria-label="Поиск по подписям" action={SIGNATURES_PATH} method="get"
        onSubmit={(event) => event.preventDefault()} className="grid gap-4 sm:grid-cols-[3fr_2fr]">
        <label className="min-w-0 text-sm text-muted">
          Имя или часть надписи
          <input ref={input} name="q" value={query} type="search" autoComplete="off" maxLength={100}
            placeholder="Фамилия, инициалы, фрагмент"
            onChange={(event) => filter(event.target.value, role)}
            className="mt-2 min-h-12 w-full border border-line bg-surface px-3 text-base text-ink focus:border-accent" />
        </label>
        <label className="min-w-0 text-sm text-muted">
          Роль автора
          <select name="role" value={role} onChange={(event) => filter(query, roleFilter(event.target.value))}
            className="mt-2 min-h-12 w-full border border-line bg-surface px-3 text-base text-ink focus:border-accent">
            <option value="all">Все роли</option>
            {Object.entries(SIGNATURE_ROLES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <noscript><button type="submit">Найти</button></noscript>
      </form>
      <div className="my-2 flex items-center justify-between gap-3 text-sm text-muted">
        <span role="status">Показано {matches.length} из {entries.length}</span>
        <button type="button" className="min-h-11 text-accent underline underline-offset-4 disabled:text-muted disabled:no-underline"
          disabled={!query && role === "all" && !selected}
          onClick={() => { filter("", "all"); input.current?.focus(); }}>Сбросить</button>
      </div>
      {matches.length === 0 ? (
        <p className="border-y border-line py-8">Совпадений нет. Попробуйте часть фамилии или выберите все роли.</p>
      ) : (
        <div key={JSON.stringify([query, role, selected])} className="border-b border-line">
          {matches.map((entry) => <Reading key={entry.id} entry={entry} open={entry === first} />)}
        </div>
      )}
    </div>
  );
}
