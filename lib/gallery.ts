/** Минимальный горизонтальный сдвиг пальца, чтобы жест считался свайпом. */
export const SWIPE_MIN_PX = 50;

/** Индекс по кругу: после последнего фото — первое. */
export function wrapIndex(i: number, n: number): number {
  return n > 0 ? ((i % n) + n) % n : 0;
}

/** 1 — следующее фото (палец влево), -1 — предыдущее, 0 — не свайп (коротко или вертикально). */
export function swipeDirection(dx: number, dy: number): -1 | 0 | 1 {
  if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.2) return 0;
  return dx < 0 ? 1 : -1;
}
