-- Определитель. Годы фабрики ограничивают подбор до подсчёта и пагинации.
-- В ответе сохраняем исходную датировку клейма. См. selectionYears в lib/reference/years.ts.
create or replace function search_marks(filters jsonb default '{}')
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_q       text := left(nullif(trim(filters->>'q'), ''), 100);
  v_like    text;
  v_country text := filters->>'country';
  v_maker   text := filters->>'maker';
  v_color   text := filters->>'color';
  v_motif   text := filters->>'motif';
  v_type    text := filters->>'type';
  v_year    int  := case when filters->>'year' ~ '^\d{1,4}$' then (filters->>'year')::int end;
  v_limit   int  := least(greatest(coalesce(
                      case when filters->>'limit' ~ '^\d{1,3}$' then (filters->>'limit')::int end, 24), 1), 60);
  v_offset  int  := coalesce(
                      case when filters->>'offset' ~ '^\d{1,6}$' then (filters->>'offset')::int end, 0);
begin
  if v_q is not null then
    v_like := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  return (
    with matched as materialized (
      select m.id, m.slug, m.name_ru, m.inscription_text, m.year_from, m.year_to, m.period_text, m.is_approximate,
             m.colors, m.mark_type, m.confidence, m.sort_order,
             mk.slug as maker_slug, mk.name_ru as maker_name_ru, mk.country_code,
             case when v_q is null then 0 else greatest(
               word_similarity(v_q, coalesce(m.name_ru, '')),
               word_similarity(v_q, coalesce(m.inscription_text, '')),
               word_similarity(v_q, coalesce(m.inscription_translit, '')),
               word_similarity(v_q, coalesce(mk.name_ru, '')),
               word_similarity(v_q, coalesce(mk.name_original, ''))) end as score
      from marks m
      join makers mk on mk.id = m.maker_id
      where m.status = 'published'
        and mk.reference_status = 'published'
        and (v_country is null or mk.country_code = v_country)
        and (v_maker is null or mk.slug = v_maker)
        and (v_color is null or v_color = any (m.colors))
        and (v_motif is null or v_motif = any (m.motifs))
        and (v_type is null or m.mark_type::text = v_type)
        and (v_year is null
             or ((m.year_from is not null or m.year_to is not null)
                 -- Дополняем лишь открытый край. Даты предшественников остаются в поиске.
                 and coalesce(m.year_from,
                       case when mk.active_from is not null then least(mk.active_from, m.year_to) end,
                       v_year) <= v_year
                 and coalesce(m.year_to,
                       case when mk.active_to is not null then greatest(mk.active_to, m.year_from) end,
                       v_year) >= v_year))
        and (v_q is null
             or m.name_ru ilike v_like
             or m.inscription_text ilike v_like
             or m.inscription_translit ilike v_like
             or mk.name_ru ilike v_like
             or mk.name_original ilike v_like
             or word_similarity(v_q, coalesce(m.name_ru, '')) > 0.5
             or word_similarity(v_q, coalesce(m.inscription_text, '')) > 0.5
             or word_similarity(v_q, coalesce(m.inscription_translit, '')) > 0.5
             or word_similarity(v_q, coalesce(mk.name_ru, '')) > 0.5
             or word_similarity(v_q, coalesce(mk.name_original, '')) > 0.5)
    ),
    page as (
      select * from matched
      order by score desc, country_code nulls last, maker_name_ru, year_from nulls last,
               sort_order, slug
      limit v_limit offset v_offset
    )
    select jsonb_build_object(
      'total', (select count(*) from matched),
      'marks', coalesce((
        select jsonb_agg(jsonb_build_object(
          'slug', p.slug,
          'maker_slug', p.maker_slug,
          'maker_name_ru', p.maker_name_ru,
          'country_code', p.country_code,
          'name_ru', p.name_ru,
          'inscription_text', p.inscription_text,
          'year_from', p.year_from,
          'year_to', p.year_to,
          'period_text', p.period_text,
          'is_approximate', p.is_approximate,
          'colors', to_jsonb(p.colors),
          'mark_type', p.mark_type,
          'confidence', p.confidence,
          'image_path', coalesce(
            (select mi.storage_path from mark_images mi
             where mi.mark_id = p.id order by mi.sort_order, mi.created_at limit 1),
            (select ii.storage_path from item_marks im
             join items i on i.id = im.item_id and i.status in ('in_stock', 'reserved', 'sold')
             join item_images ii on ii.item_id = i.id and ii.shows_mark
             where im.mark_id = p.id order by ii.sort_order, ii.created_at limit 1))
        ) order by p.score desc, p.country_code nulls last, p.maker_name_ru,
                   p.year_from nulls last, p.sort_order, p.slug)
        from page p), '[]'::jsonb)
    )
  );
end;
$$;

revoke execute on function search_marks(jsonb) from public;
grant execute on function search_marks(jsonb) to anon, authenticated;
