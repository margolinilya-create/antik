import type { StateStorage } from "zustand/middleware";
import { isLiveStatus } from "@/lib/item-status";
import type { ItemListRow } from "@/types/database";

/**
 * localStorage витрины (корзина, избранное, «Вы недавно смотрели») без падений (D6, D7): хранилище
 * бывает запрещено (приватный режим, политика браузера) или переполнено, а в ключе — что угодно
 * (старая версия сайта, ручная правка). Ошибки чтения и записи глушим: витрина работает в памяти.
 */
function getRaw(name: string): string | null {
  try {
    return localStorage.getItem(name);
  } catch {
    return null;
  }
}

function setRaw(name: string, value: string): void {
  try {
    localStorage.setItem(name, value);
  } catch {
    /* квота или запрет — состояние остаётся в памяти */
  }
}

/** Хранилище для `persist` zustand (корзина, избранное). */
export const safeLocalStorage: StateStorage = {
  getItem: getRaw,
  setItem: setRaw,
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      /* то же */
    }
  },
};

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Список из ключа хранилища: не JSON, не массив, запрет чтения — пустой список. */
export function readStoredArray(key: string): unknown[] {
  try {
    const parsed: unknown = JSON.parse(getRaw(key) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeStored(key: string, value: unknown): void {
  setRaw(key, JSON.stringify(value));
}

/** Запись карточки предмета (избранное, «недавно смотрели»), которую `ItemCard` нарисует без ошибки. */
export function isItemListRow(v: unknown): v is ItemListRow {
  if (!isRecord(v)) return false;
  const image = v.image;
  return (
    typeof v.slug === "string" &&
    v.slug !== "" &&
    typeof v.title_ru === "string" &&
    isLiveStatus(v.status) &&
    (v.price === null || typeof v.price === "number") &&
    (image === null || image === undefined || (isRecord(image) && typeof image.storage_path === "string"))
  );
}
