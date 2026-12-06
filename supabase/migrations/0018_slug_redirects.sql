-- =====================================================================
-- Редиректы старых адресов. Смена slug или уход предмета в архив не должны
-- ронять ссылки из поиска и соцсетей: старый путь отвечает 308 на новый
-- (proxy.ts читает эту таблицу). Цепочки схлопываются при записи — любой
-- старый адрес ведёт на актуальный за один прыжок.
-- =====================================================================
create table slug_redirects (
  old_path   text primary key check (old_path ~ '^/[a-z]+/[^/]+$'),
  new_path   text not null check (new_path ~ '^/'),
  created_at timestamptz not null default now(),
  check (old_path <> new_path)
);
alter table slug_redirects enable row level security;
create policy slug_redirects_public_read on slug_redirects for select using (true);
create policy slug_redirects_admin_all on slug_redirects
  for all using (is_admin()) with check (is_admin());

create or replace function record_slug_redirect(p_old text, p_new text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_old = p_new then return; end if;
  delete from slug_redirects where old_path = p_new;                  -- новый адрес снова живой
  update slug_redirects set new_path = p_new where new_path = p_old;  -- схлопнуть цепочки
  insert into slug_redirects (old_path, new_path) values (p_old, p_new)
    on conflict (old_path) do update set new_path = excluded.new_path, created_at = now();
end $$;
revoke execute on function record_slug_redirect(text, text) from public, anon, authenticated;

create or replace function slug_redirect_on_rename()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- У ни разу не публиковавшейся записи (items, journal_posts) нет адреса в мире.
  if (to_jsonb(old) ? 'published_at') and (to_jsonb(old) ->> 'published_at') is null then
    return new;
  end if;
  perform record_slug_redirect(tg_argv[0] || old.slug, tg_argv[0] || new.slug);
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

create or replace function items_archive_redirect()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_target text;
begin
  if new.status = 'archived'
     and (old.published_at is not null or old.status in ('in_stock', 'reserved', 'sold')) then
    select '/category/' || c.slug into v_target from categories c where c.id = new.category_id;
    perform record_slug_redirect('/item/' || new.slug, coalesce(v_target, '/catalog'));
  elsif old.status = 'archived' then
    delete from slug_redirects where old_path = '/item/' || new.slug;
  end if;
  return new;
end $$;
revoke execute on function items_archive_redirect() from public, anon, authenticated;

create trigger items_20_archive_redirect after update of status on items
  for each row when (old.status is distinct from new.status)
  execute function items_archive_redirect();
