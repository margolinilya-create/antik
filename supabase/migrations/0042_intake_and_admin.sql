-- Одно подтверждение от серверных форм. Ключ остаётся в окружении Next.js.
-- Хеш устанавливается отдельно для каждой среды в той же транзакции при выпуске.
set lock_timeout = '5s';
create table internal.intake_config (
  singleton boolean primary key default true check (singleton),
  key_hash bytea not null check (octet_length(key_hash) = 32)
);
revoke all on internal.intake_config from public, anon, authenticated, service_role;
alter table internal.intake_config enable row level security;

create function internal.trusted_intake()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select from internal.intake_config
    where key_hash = sha256(convert_to(
      nullif(current_setting('request.headers', true), '')::jsonb ->> 'x-reliqua-intake', 'UTF8'))
  );
$$;
revoke all on function internal.trusted_intake() from public;
grant execute on function internal.trusted_intake() to anon, authenticated;

-- Исторические записи и служебный импорт не получают фиктивного согласия.
-- Для новых заявок время фиксирует БД. Впоследствии отметка неизменна.
create function internal.capture_consent()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    new.consent_at := old.consent_at;
  elsif current_user in ('anon', 'authenticated') then
    new.consent_at := statement_timestamp();
  else
    new.consent_at := null;
  end if;
  return new;
end $$;
revoke all on function internal.capture_consent() from public;
alter table public.inquiries add column consent_at timestamptz;
alter table public.subscribers add column consent_at timestamptz;
create trigger inquiries_consent before insert or update on public.inquiries
  for each row execute function internal.capture_consent();
create trigger subscribers_consent before insert or update on public.subscribers
  for each row execute function internal.capture_consent();
-- Действуют дополнительно к проверке набора полей, типа, статуса и предмета.
create policy inquiries_trusted_intake on public.inquiries as restrictive
  for insert to anon, authenticated with check ((select internal.trusted_intake()) and consent_at is not null);
create policy subscribers_trusted_intake on public.subscribers as restrictive
  for insert to anon, authenticated with check ((select internal.trusted_intake()) and consent_at is not null);

-- После подтверждения фактора требуем AAL2 также от уже открытых сессий.
-- Права владельца проверяются в т.ч. через видимость его собственной строки profiles.
create function internal.admin_session_ok()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal' = 'aal2', false) or not exists (
    select from auth.mfa_factors where user_id = auth.uid() and status = 'verified'
  );
$$;
revoke all on function internal.admin_session_ok() from public;
grant execute on function internal.admin_session_ok() to authenticated, anon;
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select from public.profiles
    where id = auth.uid() and role in ('owner', 'manager') and internal.admin_session_ok()
  );
$$;
alter policy profiles_self_read on public.profiles
  using ((id = auth.uid() and internal.admin_session_ok()) or public.is_admin());
