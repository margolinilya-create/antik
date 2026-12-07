-- Редиректы (0029, D-02): адреса slug_redirects — только страницы витрины со slug по общему
-- правилу; цель — такая же страница или ровно /catalog, /journal. Обходы прежнего CHECK
-- ('^/' и не '^//') — обратный слэш, таб, перевод строки — больше не проходят.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

select lives_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-old-1', '/item/pgtap-new-1')$$,
  'предмет → предмет');
select lives_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-old-2', '/category/pgtap-kat')$$,
  'архивный предмет → раздел');
select lives_ok($$insert into slug_redirects (old_path, new_path) values ('/category/pgtap-old-3', '/catalog')$$,
  'удалённый раздел → /catalog');
select lives_ok($$insert into slug_redirects (old_path, new_path) values ('/journal/pgtap-old-4', '/journal')$$,
  'удалённая статья → /journal');
select lives_ok($$insert into slug_redirects (old_path, new_path) values ('/maker/a1-b2', '/era/c3')$$,
  'мастер и эпоха — тоже страницы со slug');

-- Цель: open redirect (QA D-02) и всё, что не страница витрины.
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-x1', '/\evil.example')$$,
  '23514', null, 'цель с обратным слэшем');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-x2', E'/\t/evil.example')$$,
  '23514', null, 'цель с табом');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-x3', E'/\n/evil.example')$$,
  '23514', null, 'цель с переводом строки');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-x4', '/\/evil.example')$$,
  '23514', null, 'цель «/\/»');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-x5', '//evil.example')$$,
  '23514', null, 'цель «//»');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-x6', 'https://evil.example')$$,
  '23514', null, 'абсолютный адрес');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-x7', '/item/a/../../admin')$$,
  '23514', null, 'цель с «..»');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-x8', '/admin')$$,
  '23514', null, 'цель — не страница витрины со slug');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-x9', '/catalog/')$$,
  '23514', null, '/catalog — только ровно');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-x10', '/item/Vaza')$$,
  '23514', null, 'slug цели — по общему правилу (без заглавных)');

-- Источник.
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/a_b', '/catalog')$$,
  '23514', null, 'старый адрес — slug по общему правилу');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/foo/bar', '/catalog')$$,
  '23514', null, 'старый адрес — только страница витрины со slug');
select throws_ok(
  format($$insert into slug_redirects (old_path, new_path) values ('/item/%s', '/catalog')$$, repeat('a', 101)),
  '23514', null, 'slug старого адреса не длиннее 100 символов');
select throws_ok($$insert into slug_redirects (old_path, new_path) values ('/item/pgtap-old-1', '/catalog')$$,
  '23505', null, 'старый адрес по-прежнему первичный ключ');

select * from finish();
rollback;
