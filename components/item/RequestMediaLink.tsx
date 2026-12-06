"use client";

import type { ReactNode } from "react";
import { REQUEST_MEDIA_EVENT, REQUEST_MEDIA_ID } from "./anchors";
import { secondaryLink } from "./styles";

/** Ссылка на форму «Запросить фото / видео»: открывает её, браузер прокручивает к якорю. */
export function RequestMediaLink({ children }: { children: ReactNode }) {
  return (
    <a
      href={`#${REQUEST_MEDIA_ID}`}
      className={secondaryLink}
      onClick={() => window.dispatchEvent(new Event(REQUEST_MEDIA_EVENT))}
    >
      {children}
    </a>
  );
}
