-- =====================================================================
-- Жизненный цикл предмета на уровне БД (CLAUDE.md §2.2).
--  * published_at / sold_at / archived_at ставит триггер — один источник
--    правды вместо дублей в server actions;
--  * опубликованный предмет удалить нельзя: у него есть адрес в поиске.
--    Его переводят в архив, а 0018 ведёт старый адрес в раздел.
-- =====================================================================
alter table items add column if not exists archived_at timestamptz;

create or replace function items_lifecycle_stamps()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.status in ('in_stock', 'reserved', 'sold') and new.published_at is null then
    new.published_at := now();
  end if;
  if new.status = 'sold' and new.sold_at is null then
    new.sold_at := now();
  end if;
  if new.status = 'archived' then
    new.archived_at := coalesce(new.archived_at, now());
  else
    new.archived_at := null;
  end if;
  return new;
end $$;

create trigger items_lifecycle_stamps before insert or update on items
  for each row execute function items_lifecycle_stamps();

create or replace function items_forbid_published_delete()
returns trigger language plpgsql set search_path = public as $$
begin
  if old.published_at is not null or old.status in ('in_stock', 'reserved', 'sold') then
    raise exception 'Опубликованный предмет нельзя удалить: переведите его в архив'
      using errcode = 'P0001';
  end if;
  return old;
end $$;

create trigger items_forbid_published_delete before delete on items
  for each row execute function items_forbid_published_delete();

-- Бэкфилл для строк, созданных до триггера (идемпотентно; триггер на этих
-- UPDATE даёт тот же результат).
update items set published_at = now()
  where status in ('in_stock', 'reserved', 'sold') and published_at is null;
update items set sold_at = now() where status = 'sold' and sold_at is null;
update items set archived_at = now() where status = 'archived' and archived_at is null;
