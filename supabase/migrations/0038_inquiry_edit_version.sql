-- Старая вкладка не может заменить заметку или статус без версии.
-- Смена статуса по-прежнему проверяется триггером 0036 под блокировкой строки.
revoke update (status, admin_note) on public.inquiries from public, anon, authenticated;

create or replace function public.edit_inquiry(
  p_id uuid, p_expected_updated_at timestamptz,
  p_status public.inquiry_status default null, p_note text default null
) returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_status is null then
    update public.inquiries set admin_note = nullif(btrim(p_note), '')
      where id = p_id and updated_at = p_expected_updated_at;
  else
    update public.inquiries set status = p_status
      where id = p_id and updated_at = p_expected_updated_at;
  end if;
  return found;
end;
$$;
revoke all on function public.edit_inquiry(uuid,timestamptz,public.inquiry_status,text) from public, anon;
grant execute on function public.edit_inquiry(uuid,timestamptz,public.inquiry_status,text) to authenticated;
