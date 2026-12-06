/**
 * Невидимое поле касания вокруг мелкой текстовой ссылки: ≥ 24 px в высоту
 * (WCAG 2.5.8) без изменения вида. Соседи по вертикали — не ближе 12 px.
 */
export const touchArea = "relative after:absolute after:-inset-x-1 after:-inset-y-1.5";

/** Второстепенное действие под «Приобрести» — тихая ссылка, а не вторая кнопка. */
export const secondaryLink = `${touchArea} link-underline pb-0.5 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink`;

/** Видимая подпись поля в формах карточки — как в «Продать / оценка» и «Подборе». */
export const fieldLabel = "mb-1.5 block text-[0.7rem] uppercase tracking-[0.14em] text-faint";
