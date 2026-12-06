-- =====================================================================
-- Админ видит объекты bucket item-images (SELECT на storage.objects).
-- 0004 сняла единственную SELECT-политику (item_images_public_read): она
-- позволяла кому угодно получить список файлов. С тех пор у админа были
-- insert / update / delete, но не select, а Storage API выполняет list()
-- как SELECT и remove() как DELETE … RETURNING — оба под RLS вызывающего.
-- Postgres удаляет только видимые строки: remove() отвечал { data: [],
-- error: null } и ничего не удалял, удалённые в админке фото оставались
-- доступны по публичной ссылке.
-- Видимость — только админам (owner, manager): аноним и вошедший не-админ
-- список bucket по-прежнему не получают. Чтение файла по публичному URL идёт
-- мимо RLS и не меняется.
-- =====================================================================
create policy item_images_admin_select on storage.objects
  for select to authenticated
  using (bucket_id = 'item-images' and (select is_admin()));
