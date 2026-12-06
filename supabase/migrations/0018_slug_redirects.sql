-- =====================================================================
-- Редиректы старых адресов. Смена slug или уход предмета в архив не должны
-- ронять ссылки из поиска и соцсетей: старый путь отвечает 308 на новый
-- (proxy.ts читает эту таблицу). Цепочки схлопываются при записи — любой
-- старый адрес ведёт на актуальный за один прыжок.
-- =====================================================================
create table slug_redirects (
  old_path   text primary key check (old_path ~ '^/[a-z]+/[^/]+$'),
  new_path   text not null check (new_path ~ '^/' and new_path !~ '^//'),
  created_at timestamptz not null default now(),
  -- Чей это адрес (только предметы): по нему при снятии с архива возвращаем
  -- схлопнутые в раздел алиасы обратно на предмет.
  item_id    uuid references items(id) on delete cascade,
  check (old_path <> new_path)
);
create index slug_redirects_item_id_idx on slug_redirects (item_id) where item_id is not null;
create index slug_redirects_new_path_idx on slug_redirects (new_path);
alter table slug_redirects enable row level security;
create policy slug_redirects_public_read on slug_redirects for select using (true);
create policy slug_redirects_admin_all on slug_redirects
  for all using (is_admin()) with check (is_admin());

create or replace function record_slug_redirect(p_old text, p_new text, p_item_id uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_old = p_new then return; end if;
  delete from slug_redirects where old_path = p_new;                  -- новый адрес снова живой
  update slug_redirects set new_path = p_new where new_path = p_old;  -- схлопнуть цепочки
  insert into slug_redirects (old_path, new_path, item_id) values (p_old, p_new, p_item_id)
    on conflict (old_path) do update
      set new_path = excluded.new_path, item_id = excluded.item_id, created_at = now();
end $$;
revoke execute on function record_slug_redirect(text, text, uuid) from public, anon, authenticated;

create or replace function slug_redirect_on_rename()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Запись заняла этот slug: старый алиас с таким адресом больше не нужен
  -- (иначе живая страница отвечала бы 308 в другое место).
  delete from slug_redirects where old_path = tg_argv[0] || new.slug;
  -- У ни разу не публиковавшейся записи (items, journal_posts) нет адреса в мире.
  if (to_jsonb(old) ? 'published_at') and (to_jsonb(old) ->> 'published_at') is null then
    return new;
  end if;
  perform record_slug_redirect(
    tg_argv[0] || old.slug, tg_argv[0] || new.slug,
    case when tg_table_name = 'items' then (to_jsonb(new) ->> 'id')::uuid end
  );
  return new;
end $$;
revoke execute on function slug_redirect_on_rename() from public, anon, authenticated;

-- Имена с номерами: AFTER-триггеры срабатывают по алфавиту, переименование
-- должно отработать раньше архива, если оба случились одним сохранением.
create trigger items_10_slug_redirect after update of slug on items
  for each row when (old.slug is distinct from new.slug)
  execute function slug_redirect_on_rename('/item/');
create trigger categories_slug_redirect after update of slug on categories
  for each row when (old.slug is distinct from new.slug)
  execute function slug_redirect_on_rename('/category/');
create trigger eras_slug_redirect after update of slug on eras
  for each row when (old.slug is distinct from new.slug)
  execute function slug_redirect_on_rename('/era/');
create trigger makers_slug_redirect after update of slug on makers
  for each row when (old.slug is distinct from new.slug)
  execute function slug_redirect_on_rename('/maker/');
create trigger journal_posts_slug_redirect after update of slug on journal_posts
  for each row when (old.slug is distinct from new.slug)
  execute function slug_redirect_on_rename('/journal/');

-- Занятие адреса: новая запись (или уже существующая, получившая slug) снимает
-- старый алиас с этим адресом.
create or replace function slug_redirect_claim()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from slug_redirects where old_path = tg_argv[0] || new.slug;
  return new;
end $$;
revoke execute on function slug_redirect_claim() from public, anon, authenticated;

create trigger items_00_slug_claim after insert on items
  for each row execute function slug_redirect_claim('/item/');
create trigger categories_slug_claim after insert on categories
  for each row execute function slug_redirect_claim('/category/');
create trigger eras_slug_claim after insert on eras
  for each row execute function slug_redirect_claim('/era/');
create trigger makers_slug_claim after insert on makers
  for each row execute function slug_redirect_claim('/maker/');
create trigger journal_posts_slug_claim after insert on journal_posts
  for each row execute function slug_redirect_claim('/journal/');

-- Удаление раздела / эпохи / мастера / статьи: алиасы, что вели на него,
-- уводим в безопасный раздел вместо висячей ссылки.
create or replace function slug_redirect_on_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update slug_redirects set new_path = tg_argv[1] where new_path = tg_argv[0] || old.slug;
  return old;
end $$;
revoke execute on function slug_redirect_on_delete() from public, anon, authenticated;

create trigger categories_slug_delete after delete on categories
  for each row execute function slug_redirect_on_delete('/category/', '/catalog');
create trigger eras_slug_delete after delete on eras
  for each row execute function slug_redirect_on_delete('/era/', '/catalog');
create trigger makers_slug_delete after delete on makers
  for each row execute function slug_redirect_on_delete('/maker/', '/catalog');
create trigger journal_posts_slug_delete after delete on journal_posts
  for each row execute function slug_redirect_on_delete('/journal/', '/journal');

create or replace function items_archive_redirect()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_target text;
begin
  if new.status = 'archived'
     and (old.published_at is not null or old.status in ('in_stock', 'reserved', 'sold')) then
    select '/category/' || c.slug into v_target from categories c where c.id = new.category_id;
    v_target := coalesce(v_target, '/catalog');
    perform record_slug_redirect('/item/' || new.slug, v_target, new.id);
    -- Раздел мог смениться: все алиасы предмета ведут в актуальный раздел.
    update slug_redirects set new_path = v_target where item_id = new.id;
  elsif old.status = 'archived' and new.status <> 'archived' then
    -- Сначала убираем собственный адрес (иначе old_path = new_path), затем
    -- возвращаем схлопнутые алиасы с раздела на предмет.
    delete from slug_redirects where old_path = '/item/' || new.slug;
    update slug_redirects set new_path = '/item/' || new.slug where item_id = new.id;
  end if;
  return new;
end $$;
revoke execute on function items_archive_redirect() from public, anon, authenticated;

-- Срабатывает и при переименовании или переезде в другой раздел уже архивного
-- предмета: items_10 ведёт старый адрес на новый, а items_20 следом схлопывает
-- всё в актуальный раздел. Холостое `set category_id = category_id` из
-- триггера справочника не меняет значение и сюда не попадает.
create trigger items_20_archive_redirect after update of slug, status, category_id on items
  for each row when (
    old.status is distinct from new.status
    or (new.status = 'archived'
        and (old.slug is distinct from new.slug or old.category_id is distinct from new.category_id))
  )
  execute function items_archive_redirect();
