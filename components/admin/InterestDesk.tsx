"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, Plus, Search, X } from "lucide-react";
import { ItemThumbnail } from "./ItemThumbnail";
import { formatDateMsk, statusLabel } from "@/lib/format";
import {
  contactLink, interestStates, INTEREST_PAGE, type Interest, type InterestItem, type InterestPage,
  type InterestSeed, type InterestView, type InterestState,
} from "@/lib/admin/interests";
import {
  deleteInterest, saveInterest, searchInterestItems, searchInterests,
} from "@/app/(admin)/admin/interests/actions";

const modes = { active: "Активные", due: "Связаться", closed: "Закрытые" };
const networkMessage = "Нет ответа от сервера. Проверьте соединение и повторите попытку.";
type Draft = { item: InterestItem | null; seed?: InterestSeed | null; row?: Interest };

function Product({ item }: { item: InterestItem }) {
  return (
    <span className="crm-product">
      <ItemThumbnail file={item.image} sizes="48px" />
      <span><strong>{item.title_ru}</strong><small>{statusLabel[item.status]} · /{item.slug}</small></span>
    </span>
  );
}

function ItemPicker({ onChoose }: { onChoose: (item: InterestItem) => void }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<InterestItem[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      searchInterestItems(query).then((rows) => { if (active) setResult(rows); })
        .catch(() => { if (active) setFailed(true); });
    }, query ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [query, retry]);
  return (
    <div className="crm-picker">
      <label>Предмет
        <input type="search" maxLength={120} placeholder="Поиск по названию" value={query} onChange={(e) => {
          setResult(null); setFailed(false); setQuery(e.target.value);
        }} />
      </label>
      {failed ? (
        <button type="button" className="crm-link" onClick={() => { setFailed(false); setRetry(retry + 1); }}>
          Не удалось загрузить предметы. Повторить
        </button>
      ) : result === null ? <p role="status">Ищем предметы…</p> : (
        <div className="crm-options">
          {!result.length && <p role="status">Проверьте название предмета.</p>}
          {result.map((item) => (
            <button type="button" key={item.id} onClick={() => onChoose(item)}>
              <Product item={item} /><ChevronRight aria-hidden size={16} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function InterestForm({ draft, owner, onDismiss, onSaved }: {
  draft: Draft; owner: boolean; onDismiss: () => void;
  onSaved: (message: string, view?: InterestView, item?: InterestItem) => void;
}) {
  const { row, seed } = draft;
  const dialog = useRef<HTMLDialogElement>(null);
  const [item, setItem] = useState(draft.item);
  const [state, setState] = useState<InterestState>(row?.state ?? "interested");
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [pending, start] = useTransition();
  const version = row && { id: row.id, updated_at: row.updated_at };
  const inquiry = row?.inquiry_id ?? seed?.inquiry_id ?? null;

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const guard = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  function dismiss() {
    if (!pending && (!dirty || confirm("Закрыть без сохранения изменений?"))) onDismiss();
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!item || pending) return;
    const data = new FormData(event.currentTarget);
    setError("");
    start(async () => {
      try {
        const response = await saveInterest({
          item_id: item.id, inquiry_id: inquiry, state,
          customer_name: String(data.get("name") ?? ""), contact: String(data.get("contact") ?? ""),
          note: String(data.get("note") ?? ""), follow_up_on: String(data.get("follow_up") ?? "") || null,
        }, version);
        if (response.error) setError(response.error);
        else onSaved(row ? "Изменения сохранены" : "Интерес записан", state === "closed" ? "closed" : "active", item);
      } catch { setError(networkMessage); }
    });
  }
  function remove() {
    if (!version || !row || !confirm("Удалить запись о клиенте «" + row.customer_name + "» для этого предмета?")) return;
    setError("");
    start(async () => {
      try {
        const result = await deleteInterest(version);
        if (result.error) setError(result.error);
        else onSaved("Запись удалена");
      } catch { setError(networkMessage); }
    });
  }

  return (
    <dialog ref={dialog} aria-labelledby="crm-form-title" className="crm-dialog" onCancel={(event) => {
      event.preventDefault(); dismiss();
    }}>
      <div className="crm-dialog-title">
        <h2 id="crm-form-title">{row ? "Карточка интереса" : "Добавить интересанта"}</h2>
        <button type="button" aria-label="Закрыть" onClick={dismiss} disabled={pending}><X size={20} /></button>
      </div>
      <form onSubmit={submit} autoComplete="off" onChange={() => setDirty(true)}>
        <fieldset disabled={pending}>
          {item ? (
            <div className="crm-choice">
              <Product item={item} />
              {!row && <button type="button" className="crm-link" onClick={() => setItem(null)}>Сменить</button>}
            </div>
          ) : <ItemPicker onChoose={(next) => { setItem(next); setDirty(true); }} />}
          <label>Имя клиента<input name="name" required maxLength={120} defaultValue={row?.customer_name ?? seed?.customer_name} /></label>
          <label>Телефон, email или Telegram
            <input name="contact" required maxLength={254} autoCapitalize="none" spellCheck={false}
              placeholder="+7 …, email или @имя" defaultValue={row?.contact ?? seed?.contact} />
          </label>
          <div className="crm-dates">
            <label>Статус
              <select value={state} onChange={(e) => setState(e.target.value as InterestState)}>
                {Object.entries(interestStates).map(([v, label]) => <option value={v} key={v}>{label}</option>)}
              </select>
            </label>
            <label>Связаться
              <input name="follow_up" type="date" disabled={state === "closed"} defaultValue={row?.follow_up_on ?? ""} />
            </label>
          </div>
          <label>Заметка<textarea name="note" rows={3} maxLength={2000}
            placeholder="Что обсудили, что показать клиенту" defaultValue={row?.note} /></label>
          <p className="crm-hint">{state === "closed" ? "Закрытая запись останется в истории без даты следующего контакта." :
            "Видно только сотрудникам. Никаких сообщений и автоматического резерва."}</p>
          {error && <p role="alert">{error}</p>}
          <div className="crm-controls">
            {owner && row && <button type="button" className="crm-delete" onClick={remove}>Удалить</button>}
            <button type="button" onClick={dismiss}>Отмена</button>
            <button className="admin-primary" type="submit" disabled={!item || pending}>
              {pending ? "Сохраняем…" : row ? "Сохранить" : "Добавить"}
            </button>
          </div>
        </fieldset>
      </form>
    </dialog>
  );
}

export function InterestDesk({ initial, subject, seed, openOnStart, mode, today, owner }: {
  initial: InterestPage; subject: InterestItem | null; seed: InterestSeed | null;
  openOnStart: boolean; mode: InterestView; today: string; owner: boolean;
}) {
  const router = useRouter();
  const [results, setResults] = useState(initial);
  const [view, setView] = useState(mode);
  const [draft, setDraft] = useState<Draft | null>(openOnStart ? { item: subject, seed } : null);
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const scope = "/admin/interests" + (subject ? "?item=" + subject.id : "");

  function refresh(nextView: InterestView, text: string, nextPage = 1, saved = "") {
    setError("");
    setMessage(saved);
    start(async () => {
      try {
        const response = await searchInterests({ view: nextView, term: text, page: nextPage, item: subject?.id });
        setResults(response);
        setTerm(text);
        setQuery(text);
        setView(nextView);
        setPage(nextPage);
      } catch {
        setError("Список не обновился. Повторите поиск.");
      }
    });
  }

  function dismiss() {
    setDraft(null);
    if (openOnStart) window.history.replaceState(null, "", scope);
  }

  return (
    <div className="crm">
      <div className="admin-heading">
        <h1>Интересанты</h1>
        <button type="button" className="admin-primary" onClick={() => setDraft({ item: subject })} disabled={pending}>
          <Plus aria-hidden size={17} />Добавить интересанта
        </button>
      </div>
      {subject && (
        <div className="crm-subject">
          <Link href={"/admin/items/" + subject.id + "/edit"}><Product item={subject} /></Link>
          <Link className="crm-link" href="/admin/interests">Все предметы</Link>
        </div>
      )}
      <div className="crm-tools">
        <div role="group" aria-label="Показать интересантов">
          {(Object.keys(modes) as InterestView[]).map((value) => (
            <button type="button" key={value} aria-pressed={value === view} disabled={pending}
              onClick={() => refresh(value, query)}>{modes[value]}</button>
          ))}
        </div>
        <form role="search" autoComplete="off" onSubmit={(event) => {
          event.preventDefault(); refresh(view, query);
        }}>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
            aria-label="Найти интересанта" maxLength={160} placeholder="Имя, контакт или предмет" />
          {(query || term) && <button aria-label="Очистить поиск" type="button" onClick={() => refresh(view, "")} disabled={pending}>
            <X size={15} /></button>}
          <button type="submit" disabled={pending} aria-label="Искать"><Search size={18} /></button>
        </form>
      </div>
      <div className="crm-count" role="status">
        {pending ? "Обновляем…" : message || (view === "due" ? "На сегодня и раньше" : "Записей в списке") + " · " + results.total}
      </div>
      {error && <p role="alert">{error}</p>}
      <ul className="crm-list" aria-busy={pending}>
        {results.rows.map((row) => {
          const due = row.follow_up_on;
          return (
            <li key={row.id} data-interest={row.id}>
              <div className="crm-client">
                <strong>{row.customer_name}</strong>
                <a className="crm-link" href={contactLink(row.contact)}>{row.contact}</a>
              </div>
              <Link className="crm-item" href={"/admin/items/" + row.item.id + "/edit?from=" + encodeURIComponent(scope)}>
                <Product item={row.item} />
              </Link>
              <div className="crm-state">
                <strong>{interestStates[row.state]}</strong>
                {due && <small data-due={due <= today}>
                  {due === today ? "Связаться сегодня" : (due < today ? "Просрочено · " : "Связаться · ") + formatDateMsk(due)}
                </small>}
              </div>
              {row.note && <p className="crm-note">{row.note}</p>}
              <div className="crm-actions">
                <button className="crm-link" disabled={pending} onClick={() => setDraft({ item: row.item, row })}>Изменить</button>
                <button disabled={pending} onClick={() => setDraft({ item: null, seed: {
                  customer_name: row.customer_name, contact: row.contact, inquiry_id: null,
                } })}>Ещё предмет</button>
                {row.inquiry_id && <Link href={"/admin/inquiries?id=" + row.inquiry_id}>К заявке</Link>}
              </div>
            </li>
          );
        })}
      </ul>
      {!results.rows.length && !error && !pending && (
        <div className="crm-empty">
          <h2>{term ? "Ничего не найдено" : view === "due" ? "На сегодня контактов нет" :
            view === "closed" ? "Закрытых записей пока нет" : "Кому интересен предмет?"}</h2>
          <p>{term ? "Попробуйте другое имя или контакт." : view === "due" ? "Здесь появятся записи с датой на сегодня и пропущенные контакты." :
            view === "closed" ? "Здесь сохранится история разговоров." :
              "Добавьте имя и контакт клиента, выберите предмет и укажите, когда с ним связаться."}</p>
          {!term && view === "active" && !subject && <Link href="/admin/items" className="crm-link">Открыть предметы</Link>}
        </div>
      )}
      {results.total > INTEREST_PAGE && <nav aria-label="Страницы интересантов" className="crm-pages">
        <button disabled={pending || page === 1} onClick={() => refresh(view, term, page - 1)}><ArrowLeft size={16} />Назад</button>
        <span>{page} из {Math.ceil(results.total / INTEREST_PAGE)}</span>
        <button disabled={pending || page * INTEREST_PAGE >= results.total} onClick={() => refresh(view, term, page + 1)}>Далее</button>
      </nav>}
      {draft && <InterestForm draft={draft} owner={owner} onDismiss={dismiss} onSaved={(text, next, nextItem) => {
        dismiss();
        if (subject && nextItem && subject.id !== nextItem.id) {
          router.push("/admin/interests?item=" + nextItem.id + (next === "closed" ? "&view=closed" : ""));
        } else {
          refresh(next ?? view, "", 1, text);
        }
      }} />}
    </div>
  );
}
