-- =====================================================================
-- Разделы коллекции: новый состав витрины.
--
-- `is_visible` разделяет «раздел существует» и «раздел показан на витрине».
-- Самовары и Монеты уезжают с главной и из меню, но остаются в БД — их
-- предметы, лендинги /category/<slug> и внешние ссылки продолжают работать.
-- =====================================================================
alter table categories
  add column if not exists is_visible boolean not null default true;

comment on column categories.is_visible is
  'Показывать раздел в витринных списках (главная, меню). Лендинг категории работает независимо.';

insert into categories (slug, name_ru, name_en, sort_order) values
  ('skulptura',              'Скульптура',             'Sculpture',          3),
  ('steklo',                 'Стекло',                 'Glass',              5),
  ('serebro-i-metally',      'Серебро и металлы',      'Silver & Metalwork', 6),
  ('kovry-i-gobeleny',       'Ковры и гобелены',       'Rugs & Tapestries',  8),
  ('kollekcionnye-predmety', 'Коллекционные предметы', 'Collectibles',       9)
on conflict (slug) do nothing;

-- Порядок разделов на витрине.
update categories set sort_order = v.sort_order
from (values
  ('zhivopis',               1),
  ('ikony',                  2),
  ('skulptura',              3),
  ('farfor',                 4),
  ('steklo',                 5),
  ('serebro-i-metally',      6),
  ('mebel',                  7),
  ('kovry-i-gobeleny',       8),
  ('kollekcionnye-predmety', 9)
) as v(slug, sort_order)
where categories.slug = v.slug;

-- В архив: с витрины сняты, из БД не удалены.
update categories
set is_visible = false, sort_order = 90
where slug in ('samovary', 'monety');
