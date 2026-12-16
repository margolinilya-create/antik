"use client";

import { useEffect } from "react";

/** Переходы Next обходят beforeunload. Проверяем ссылки и выход до их обработки React.
 * Навигация по истории внутри того же документа — Navigation API, где он доступен.
 */
export function useUnsavedItem(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    function leave(event: Event) {
      if (!confirm("Есть несохранённые изменения. Уйти со страницы и потерять их?")) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }
    function click(event: MouseEvent) {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download") || link.getAttribute("href")?.startsWith("#")) return;
      // Обычная ссылка на витрину выгружает документ, там вопрос задаст браузер.
      if (link.origin === location.origin && link.pathname.startsWith("/admin") && link.href !== location.href) leave(event);
    }
    function submit(event: Event) {
      if (event.target instanceof HTMLFormElement && event.target.getAttribute("id") !== "item-editor-form" &&
        !event.target.matches("[data-showcase-form]") &&
        (event.target.role !== "search" || event.target.closest(".iq-search"))) leave(event);
    }
    function unload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function navigate(event: Event) {
      if (event.cancelable && "navigationType" in event && event.navigationType === "traverse") leave(event);
    }
    const navigation = (window as Window & { navigation?: EventTarget }).navigation;
    document.addEventListener("click", click, true);
    document.addEventListener("submit", submit, true);
    window.addEventListener("beforeunload", unload);
    navigation?.addEventListener("navigate", navigate);
    return () => {
      document.removeEventListener("click", click, true);
      document.removeEventListener("submit", submit, true);
      window.removeEventListener("beforeunload", unload);
      navigation?.removeEventListener("navigate", navigate);
    };
  }, [unsaved]);
}
