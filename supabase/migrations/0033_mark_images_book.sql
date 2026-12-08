-- Рисунок марки из старой книги в общественном достоянии (Чаффер, Грессе, Селиванов): отдельный
-- вид источника фото марки, чтобы подпись на витрине говорила «Рисунок: книга, страница, скан»,
-- а не «Фото, Wikimedia Commons». Атрибуцию (автор с книгой и страницей, лицензия, ссылка на скан)
-- требует форма админки (lib/validation/reference.ts).
set lock_timeout = '5s';

alter type public.mark_image_source add value if not exists 'book' after 'commons';
