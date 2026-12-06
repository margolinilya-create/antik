/** Длинная сторона размытого превью, px. */
export const BLUR_EDGE = 24;
/** Потолок data URL превью — тот же CHECK в БД (0024). */
export const MAX_BLUR_BYTES = 4096;

const BLUR_DATA_URL = /^data:image\/(?:webp|jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/;

export function isBlurDataUrl(v: unknown): v is string {
  return typeof v === "string" && v.length <= MAX_BLUR_BYTES && BLUR_DATA_URL.test(v);
}

/**
 * Пропсы next/image для размытого плейсхолдера. `objectFit` в style обязателен:
 * next/image берёт background-size из style.objectFit, а без него — cover, и предмет
 * на мгновение показывается обрезанным (CLAUDE.md §2.3).
 */
export function blurPlaceholder(v: string | null | undefined): {
  placeholder?: "blur";
  blurDataURL?: string;
  style?: { objectFit: "contain" };
} {
  return isBlurDataUrl(v) ? { placeholder: "blur", blurDataURL: v, style: { objectFit: "contain" } } : {};
}
