"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { checkQualificationAccess } from "@/app/(admin)/admin/inquiries/qualify";
import { beginMetricaConnection, finishMetricaConnection } from "@/app/(admin)/admin/inquiries/metrica-connect";

function yandexUrl(value: string, clientId: string) {
  const url = new URL(value);
  return url.origin === "https://oauth.yandex.ru" && url.pathname === "/authorize" && !url.username && !url.password
    && url.searchParams.get("response_type") === "code" && url.searchParams.get("client_id") === clientId
    && url.searchParams.getAll("scope").join(" ") === "metrika:offline_data";
}

function ConnectMetrica({ auto, onSuccess }: { auto: boolean; onSuccess: () => void }) {
  const router = useRouter();
  const field = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  function reset(message = "") {
    if (field.current) field.current.value = "";
    setUrl("");
    setError(message);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || lock.current || !field.current) return;
    const value = field.current.value.trim();
    // Одноразовый код никогда не помещаем в состояние React, URL или хранилище браузера.
    if (url) field.current.value = "";
    if (url ? !/^[a-zA-Z0-9_-]{6,128}$/.test(value) : !/^[0-9a-f]{32}$/i.test(value)) {
      setError(url ? "Введите от 6 до 128 символов. Допустимы латинские буквы, цифры, дефис и подчёркивание."
        : "В ClientID должно быть 32 символа от 0 до 9 и от A до F.");
      return;
    }
    lock.current = true;
    setError("");
    start(async () => {
      try {
        if (!url) {
          const reply = await beginMetricaConnection(value);
          if (!reply.error && reply.url && yandexUrl(reply.url, value)) setUrl(reply.url);
          else reset(reply.error || "Не удалось получить ссылку Яндекса. Начните подключение заново.");
          return;
        }
        const reply = await finishMetricaConnection(value);
        if (!reply.ok || reply.error) {
          reset(reply.error || "Подключение не завершено. Начните заново.");
          return;
        }
        reset();
        setDone(true);
        onSuccess();
        router.refresh();
      } catch {
        reset("Не удалось подтвердить подключение. Проверьте текущий режим и начните заново.");
      } finally {
        lock.current = false;
      }
    });
  }

  return (
    <details className="iq-connect" onToggle={(e) => {
      if (!e.currentTarget.open && field.current) field.current.value = "";
    }}>
      <summary>{auto ? "Подключить Метрику заново" : "Подключить Метрику"}</summary>
      {done ? <p role="status">Метрика подключена.</p> : (
        <form className="ym-hide-content" onSubmit={submit} autoComplete="off" noValidate>
          <p>Потребуется только доступ к офлайн-конверсиям (metrika:offline_data). При подключении заявки не отправляются.</p>
          {url ? (
            <>
              <a href={url} target="_blank" rel="noopener noreferrer">Получить одноразовый код в Яндексе ↗</a>
              <label>
                Одноразовый код с экрана Яндекса
                <input key="code" ref={field} type="password" autoComplete="off" autoCapitalize="none" spellCheck={false}
                  required minLength={6} maxLength={128} disabled={pending} className="ym-disable-keys" />
              </label>
            </>
          ) : (
            <label>
              Публичный ClientID приложения Яндекса
              <input key="client" ref={field} type="text" autoComplete="off" spellCheck={false} autoCapitalize="none"
                pattern="[0-9a-fA-F]{32}" maxLength={32} required disabled={pending} />
            </label>
          )}
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <button type="submit" className="admin-primary" disabled={pending}>
            {pending ? "Проверяем…" : url ? "Завершить подключение" : "Начать подключение"}
          </button>
          {url && <button type="button" disabled={pending} onClick={() => reset()}>Начать сначала</button>}
        </form>
      )}
    </details>
  );
}

export function MetricaAccess({ auto, canConnect = false }: { auto: boolean; canConnect?: boolean }) {
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  function check() {
    start(async () => {
      try {
        setMessage(await checkQualificationAccess());
      } catch {
        setMessage("Не удалось связаться с сервером. Повторите проверку позже.");
      }
    });
  }

  return (
    <>
      {auto ? (
        <details>
          <summary className="cursor-pointer">Передача через API после подтверждения</summary>
          <p>Проверка только читает историю загрузок. Сведения о заявке не передаются.</p>
          <button type="button" className="underline underline-offset-4" onClick={check} disabled={pending}>
            Проверить доступ к Метрике
          </button>
          <p role="status">{pending ? "Проверяем доступ…" : message}</p>
        </details>
      ) : <p>Передача через CSV вручную. Токен API Метрики на сервере не настроен.</p>}
      {canConnect === true && <ConnectMetrica key={String(auto)} auto={auto} onSuccess={() => setMessage("")} />}
    </>
  );
}
