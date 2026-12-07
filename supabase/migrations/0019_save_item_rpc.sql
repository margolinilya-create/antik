-- =====================================================================
-- Атомарное сохранение предмета из админки: поля + материалы + техники
-- одной транзакцией. Раньше это были 5 отдельных запросов — сбой посередине
-- оставлял предмет без материалов. security invoker: работает RLS (только
-- владелец/менеджер), даты статусов ставит триггер 0017.
-- =====================================================================
create or replace function save_item(
  p_id uuid,
  p_item jsonb,
  p_material_ids uuid[] default '{}',
  p_technique_ids uuid[] default '{}'
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_id is null then
    insert into items (
      title_ru, slug, subtitle_ru, description_ru, category_id, era_id, maker_id,
      condition, condition_note_ru, provenance_ru, year_made_text, year_made_from, year_made_to,
      length_mm, height_mm, width_mm, depth_mm, diameter_mm, weight_g,
      price, currency, price_on_request, status, is_featured, seo_title, seo_description, created_by
    ) values (
      p_item->>'title_ru', p_item->>'slug', p_item->>'subtitle_ru', p_item->>'description_ru',
      (p_item->>'category_id')::uuid, (p_item->>'era_id')::uuid, (p_item->>'maker_id')::uuid,
      (p_item->>'condition')::condition_grade, p_item->>'condition_note_ru', p_item->>'provenance_ru',
      p_item->>'year_made_text', (p_item->>'year_made_from')::int, (p_item->>'year_made_to')::int,
      (p_item->>'length_mm')::int, (p_item->>'height_mm')::int, (p_item->>'width_mm')::int,
      (p_item->>'depth_mm')::int, (p_item->>'diameter_mm')::int, (p_item->>'weight_g')::int,
      (p_item->>'price')::numeric, coalesce((p_item->>'currency')::currency, 'RUB'),
      coalesce((p_item->>'price_on_request')::boolean, false),
      coalesce((p_item->>'status')::item_status, 'draft'),
      coalesce((p_item->>'is_featured')::boolean, false),
      p_item->>'seo_title', p_item->>'seo_description', auth.uid()
    )
    returning id into v_id;
  else
    -- Ключ отсутствует в p_item — значение сохраняется; явный null — очищает.
    update items set
      title_ru = case when p_item ? 'title_ru' then p_item->>'title_ru' else title_ru end,
      slug = case when p_item ? 'slug' then p_item->>'slug' else slug end,
      subtitle_ru = case when p_item ? 'subtitle_ru' then p_item->>'subtitle_ru' else subtitle_ru end,
      description_ru = case when p_item ? 'description_ru' then p_item->>'description_ru' else description_ru end,
      category_id = case when p_item ? 'category_id' then (p_item->>'category_id')::uuid else category_id end,
      era_id = case when p_item ? 'era_id' then (p_item->>'era_id')::uuid else era_id end,
      maker_id = case when p_item ? 'maker_id' then (p_item->>'maker_id')::uuid else maker_id end,
      condition = case when p_item ? 'condition' then (p_item->>'condition')::condition_grade else condition end,
      condition_note_ru = case when p_item ? 'condition_note_ru' then p_item->>'condition_note_ru' else condition_note_ru end,
      provenance_ru = case when p_item ? 'provenance_ru' then p_item->>'provenance_ru' else provenance_ru end,
      year_made_text = case when p_item ? 'year_made_text' then p_item->>'year_made_text' else year_made_text end,
      year_made_from = case when p_item ? 'year_made_from' then (p_item->>'year_made_from')::int else year_made_from end,
      year_made_to = case when p_item ? 'year_made_to' then (p_item->>'year_made_to')::int else year_made_to end,
      length_mm = case when p_item ? 'length_mm' then (p_item->>'length_mm')::int else length_mm end,
      height_mm = case when p_item ? 'height_mm' then (p_item->>'height_mm')::int else height_mm end,
      width_mm = case when p_item ? 'width_mm' then (p_item->>'width_mm')::int else width_mm end,
      depth_mm = case when p_item ? 'depth_mm' then (p_item->>'depth_mm')::int else depth_mm end,
      diameter_mm = case when p_item ? 'diameter_mm' then (p_item->>'diameter_mm')::int else diameter_mm end,
      weight_g = case when p_item ? 'weight_g' then (p_item->>'weight_g')::int else weight_g end,
      price = case when p_item ? 'price' then (p_item->>'price')::numeric else price end,
      currency = case when p_item ? 'currency' then coalesce((p_item->>'currency')::currency, 'RUB') else currency end,
      price_on_request = case when p_item ? 'price_on_request' then coalesce((p_item->>'price_on_request')::boolean, false) else price_on_request end,
      status = case when p_item ? 'status' then coalesce((p_item->>'status')::item_status, 'draft') else status end,
      is_featured = case when p_item ? 'is_featured' then coalesce((p_item->>'is_featured')::boolean, false) else is_featured end,
      seo_title = case when p_item ? 'seo_title' then p_item->>'seo_title' else seo_title end,
      seo_description = case when p_item ? 'seo_description' then p_item->>'seo_description' else seo_description end
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'item % not found', p_id using errcode = 'P0002';
    end if;
  end if;

  delete from item_materials where item_id = v_id;
  insert into item_materials (item_id, material_id)
    select distinct v_id, m from unnest(coalesce(p_material_ids, '{}'::uuid[])) as m;
  delete from item_techniques where item_id = v_id;
  insert into item_techniques (item_id, technique_id)
    select distinct v_id, t from unnest(coalesce(p_technique_ids, '{}'::uuid[])) as t;

  return v_id;
end $$;
revoke execute on function save_item(uuid, jsonb, uuid[], uuid[]) from public, anon;
grant execute on function save_item(uuid, jsonb, uuid[], uuid[]) to authenticated;

-- Обложка: одним UPDATE вместо «снять у всех» + «поставить одной».
create or replace function set_primary_image(p_item_id uuid, p_image_id uuid)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  -- Чужое или несуществующее фото не должно снять обложку со всех фото предмета.
  if not exists (select 1 from item_images where id = p_image_id and item_id = p_item_id) then
    raise exception 'image % does not belong to item %', p_image_id, p_item_id
      using errcode = 'P0002';
  end if;
  update item_images set is_primary = (id = p_image_id) where item_id = p_item_id;
end $$;
revoke execute on function set_primary_image(uuid, uuid) from public, anon;
grant execute on function set_primary_image(uuid, uuid) to authenticated;
