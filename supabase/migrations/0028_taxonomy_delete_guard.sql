-- =====================================================================
-- Справочник, который используют предметы, нельзя удалить.
-- Раньше: items.category_id / era_id / maker_id — on delete set null, а
-- item_materials / item_techniques — on delete cascade. Удаление «Фарфора»
-- проходило молча и оставляло все фарфоровые предметы без категории
-- (лендинг уходил в 308 на /catalog), удаление материала снимало его со всех
-- предметов. Админка при этом обещала «БД вернёт ошибку» (CLAUDE.md §10).
-- Теперь before delete-триггер на каждом из пяти справочников отказывает с
-- 23503 (foreign_key_violation), detail — число ссылающихся строк (только цифры).
-- Считаются все предметы, любого статуса, независимо от RLS вызывающего:
-- функции security definer. Внешние ключи не менялись (parent_id у категорий
-- не затронут). Свободный термин удаляется как раньше, after delete-триггеры
-- редиректов (0018) работают.
-- =====================================================================

-- Функция лежит в схеме internal, которой нет в API (config: schemas) и на которую у anon /
-- authenticated нет USAGE: вызвать её как RPC нельзя, срабатывает только как триггер (так
-- советники не получают предупреждения о security definer в public без отдельного отзыва прав).
create schema if not exists internal;

-- Один триггер на все таблицы: tg_argv[0] — таблица ссылок, tg_argv[1] — колонка.
create or replace function internal.taxonomy_delete_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_count bigint;
begin
  execute format('select count(*) from public.%I where %I = $1', tg_argv[0], tg_argv[1])
    into v_count using old.id;
  if v_count > 0 then
    raise exception 'Справочник используется предметами'
      using errcode = '23503', detail = v_count::text;
  end if;
  return old;
end $$;

create trigger categories_00_delete_guard before delete on categories
  for each row execute function internal.taxonomy_delete_guard('items', 'category_id');
create trigger eras_00_delete_guard before delete on eras
  for each row execute function internal.taxonomy_delete_guard('items', 'era_id');
create trigger makers_00_delete_guard before delete on makers
  for each row execute function internal.taxonomy_delete_guard('items', 'maker_id');
create trigger materials_00_delete_guard before delete on materials
  for each row execute function internal.taxonomy_delete_guard('item_materials', 'material_id');
create trigger techniques_00_delete_guard before delete on techniques
  for each row execute function internal.taxonomy_delete_guard('item_techniques', 'technique_id');
