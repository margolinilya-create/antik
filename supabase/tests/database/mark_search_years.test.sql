begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into makers (id, slug, name_ru, reference_status, active_from, active_to)
values ('00000000-0000-4000-8000-00000000e031', 'zz-marks-years', 'Тест граничных лет', 'published', 1802, 2010);
insert into marks (maker_id, slug, name_ru, year_from, year_to, is_approximate, motifs, status)
select '00000000-0000-4000-8000-00000000e031'::uuid, slug, slug, first_year, last_year,
       true, array[motif], 'published'
from (values
  ('until', null, 1894, 'sun'),
  ('since', 1894, null, 'star'),
  ('predecessor', 1751, 1757, 'star'),
  ('successor', 2014, 2016, 'star'),
  ('unknown', null, null, 'star')
) as data(slug, first_year, last_year, motif);

set local role anon;
select is(search_marks('{"maker":"zz-marks-years","year":1700}')->>'total', '0', 'До основания');
select is(search_marks('{"maker":"zz-marks-years","year":1801}')->>'total', '0', 'Год до основания');
select is(search_marks('{"maker":"zz-marks-years","year":1802}')->>'total', '1', 'В год основания');
select is(search_marks('{"maker":"zz-marks-years","year":1894,"limit":1}')->>'total', '2', 'Пересечение и полный счёт до пагинации');
select is(search_marks('{"maker":"zz-marks-years","year":1894,"motif":"sun"}')#>>'{marks,0,slug}', 'until', 'Солнце');
select is(search_marks('{"maker":"zz-marks-years","year":1894,"motif":"star"}')->>'total', '1', 'Звезда не включает солнце');
select is(search_marks('{"maker":"zz-marks-years","year":2010}')->>'total', '1', 'В год закрытия');
select is(search_marks('{"maker":"zz-marks-years","year":2011}')->>'total', '0', 'После закрытия');
select is(search_marks('{"maker":"zz-marks-years","year":2020}')->>'total', '0', 'Закрытый завод');
select is(search_marks('{"maker":"zz-marks-years","year":1752}')#>>'{marks,0,slug}', 'predecessor', 'Период до открытия');
select is(search_marks('{"maker":"zz-marks-years","year":2015}')#>>'{marks,0,slug}', 'successor', 'Период после закрытия');
select is(search_marks('{"maker":"zz-marks-years","year":1802}')#>'{marks,0,year_from}', 'null'::jsonb, 'Не приписываем знаку год открытия');
select is(search_marks('{"maker":"zz-marks-years","year":2010}')#>'{marks,0,year_to}', 'null'::jsonb, 'Не приписываем знаку год закрытия');
select is(search_marks('{"maker":"zz-marks-years","year":2010}')#>>'{marks,0,is_approximate}', 'true', 'Сохраняем приблизительность');
reset role;
select * from finish();
rollback;
