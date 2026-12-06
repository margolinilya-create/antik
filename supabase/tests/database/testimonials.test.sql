begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

select has_column('testimonials', 'is_verified', 'есть признак проверки');

insert into testimonials (author_name, text_ru, rating, source)
values ('Тест', 'Отзыв для проверки значения по умолчанию', 5, 'Тестовый источник');
select is(
  (select is_verified from testimonials where author_name = 'Тест'),
  false, 'новый отзыв не проверен по умолчанию'
);

select throws_ok(
  $$insert into testimonials (author_name, text_ru, rating, is_published) values ('Т', 'текст', 6, false)$$,
  '23514', 'new row for relation "testimonials" violates check constraint "testimonials_rating_range"',
  'оценка вне 1–5 отклоняется'
);
select throws_ok(
  $$insert into testimonials (author_name, text_ru, source_url, is_published)
    values ('Т', 'текст', 'http://x.ru', false)$$,
  '23514', 'new row for relation "testimonials" violates check constraint "testimonials_source_url_check"',
  'ссылка на источник только https'
);

-- §2.7: отзыв без источника на витрине не показываем и в рейтинг не берём.
select throws_ok(
  $$insert into testimonials (author_name, text_ru) values ('Т', 'опубликованный без источника')$$,
  '23514', 'new row for relation "testimonials" violates check constraint "testimonials_published_has_source"',
  'опубликованный отзыв без источника отклоняется'
);
select throws_ok(
  $$insert into testimonials (author_name, text_ru, source) values ('Т', 'пробельный источник', E' \t\n ')$$,
  '23514', 'new row for relation "testimonials" violates check constraint "testimonials_published_has_source"',
  'пустая или пробельная строка — не источник'
);
select throws_ok(
  $$insert into testimonials (author_name, text_ru, is_published, is_verified)
    values ('Т', 'проверенный без источника', false, true)$$,
  '23514', 'new row for relation "testimonials" violates check constraint "testimonials_verified_has_source"',
  'проверенный отзыв без источника отклоняется'
);
select throws_ok(
  $$update testimonials set source = null where author_name = 'Тест'$$,
  '23514', 'new row for relation "testimonials" violates check constraint "testimonials_published_has_source"',
  'у опубликованного отзыва источник не снять'
);
select lives_ok(
  $$insert into testimonials (author_name, text_ru, is_published) values ('Черновик', 'без источника, не опубликован', false)$$,
  'неопубликованный и непроверенный отзыв без источника сохраняется'
);
select lives_ok(
  $$insert into testimonials (author_name, text_ru, source, is_verified)
    values ('Проверенный', 'опубликован и проверен', 'Тестовый источник', true)$$,
  'опубликованный проверенный отзыв с источником сохраняется'
);

insert into testimonials (author_name, text_ru, rating, is_published)
values ('Скрытый', 'Скрытый отзыв для проверки RLS', 5, false);

set local role anon;
select is(
  (select count(*)::int from testimonials where is_published = false),
  0, 'аноним не видит снятые с публикации'
);
select is(
  (select count(*)::int from testimonials where author_name = 'Тест'),
  1, 'аноним видит опубликованный отзыв'
);

select * from finish();
rollback;
