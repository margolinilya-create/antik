"use client";

import { useActionState } from "react";
import { subscribeNewsletter, type LeadState } from "@/app/(storefront)/leads";
import { ConsentCheckbox } from "./ConsentCheckbox";
import { Honeypot } from "./Honeypot";
import { useGoalOnSuccess } from "@/lib/analytics";

export function Newsletter({
  source = "footer",
  compact = false,
}: {
  source?: string;
  compact?: boolean;
}) {
  const [state, action, pending] = useActionState<LeadState, FormData>(
    subscribeNewsletter,
    {},
  );
  useGoalOnSuccess(state.ok, "subscribe");

  if (state.ok) {
    return (
      <p className="text-sm text-accent">
        Спасибо! Вы подписаны на новые поступления.
      </p>
    );
  }

  return (
    <form
      action={action}
      className={`ym-hide-content ${compact ? "space-y-2" : "space-y-3"}`}
    >
      <input type="hidden" name="source" value={source} />
      <Honeypot id={`hp-news-${source}`} />
      <div className="flex gap-2">
        {/* ym-disable-keys: Метрика не записывает нажатия в поле с почтой. */}
        <input
          name="email"
          autoComplete="email"
          type="email"
          required
          placeholder="Ваш email"
          aria-label="Email для подписки"
          className="ym-disable-keys min-w-0 flex-1 border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-faint outline-none transition-colors focus:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        />
        <button
          type="submit"
          disabled={pending}
          className="shrink-0 border border-ink/25 px-4 py-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink hover:text-bg disabled:opacity-60"
        >
          {pending ? "…" : "Подписаться"}
        </button>
      </div>
      <ConsentCheckbox id={`consent-news-${source}`} />
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}
