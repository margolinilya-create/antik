begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

select has_column('testimonials', 'is_verified', 'есть признак проверки');

insert into testimonials (author_name, text_ru, rating)
values ('Тест', 'Отзыв для проверки значения по умолчанию', 5);
select is(
  (select is_verified from testimonials where author_name = 'Тест'),
  false, 'новый отзыв не проверен по умолчанию'
);

select throws_ok(
  $$insert into testimonials (author_name, text_ru, rating) values ('Т', 'текст', 6)$$,
  '23514', null, 'оценка вне 1–5 отклоняется'
);
select throws_ok(
  $$insert into testimonials (author_name, text_ru, source_url) values ('Т', 'текст', 'http://x.ru')$$,
  '23514', null, 'ссылка на источник только https'
);

set local role anon;
select is(
  (select count(*)::int from testimonials where is_published = false),
  0, 'аноним не видит снятые с публикации'
);

select * from finish();
rollback;
