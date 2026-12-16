begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

delete from storefront_slots;
insert into auth.users(id, email) values
 ('13000000-0000-4000-8000-000000000041','storefront-manager@reliqua.test'),
 ('14000000-0000-4000-8000-000000000041','storefront-viewer@reliqua.test');
insert into profiles(id,role) values
 ('13000000-0000-4000-8000-000000000041','manager'),
 ('14000000-0000-4000-8000-000000000041','viewer')
 on conflict (id) do update set role=excluded.role;
insert into categories(id,slug,name_ru,is_visible) values
 ('41000000-0000-4000-8000-000000000041','display-test','Раздел проверки',true);
insert into items(id,slug,title_ru,status,category_id,price_on_request) values
 ('71000000-0000-4000-8000-000000000041','cover-cup','Чаша','in_stock','41000000-0000-4000-8000-000000000041',true),
 ('71000000-0000-4000-8000-000000000042','cover-vase','Ваза','in_stock',null,true);
insert into item_images (id,item_id,storage_path,is_primary) values
 ('81000000-0000-4000-8000-000000000041','71000000-0000-4000-8000-000000000041','test/side.webp',true),
 ('81000000-0000-4000-8000-000000000042','71000000-0000-4000-8000-000000000041','test/top.webp',false),
 ('81000000-0000-4000-8000-000000000043','71000000-0000-4000-8000-000000000042','test/vase.webp',true);

set local role anon;
select ok(not has_column_privilege('storefront_slots','item_id','update'),'гость не пишет');
select is((select item_slug from storefront_covers() where category_slug='display-test'),'cover-cup','автоматическая обложка');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"14000000-0000-4000-8000-000000000041","role":"authenticated"}';
select throws_ok($$insert into storefront_slots(slot) values ('home')$$,'42501',null,'viewer не выбирает');
set local request.jwt.claims to '{"sub":"13000000-0000-4000-8000-000000000041","role":"authenticated"}';
select throws_ok($$insert into storefront_slots(slot,item_id,image_id) values
 ('home','71000000-0000-4000-8000-000000000041','81000000-0000-4000-8000-000000000043')$$,
 '42501',null,'чужой кадр не проходит');
select throws_ok($$insert into storefront_slots(slot,category_id,item_id,image_id) values
 ('41000000-0000-4000-8000-000000000041','41000000-0000-4000-8000-000000000041',
 '71000000-0000-4000-8000-000000000042','81000000-0000-4000-8000-000000000043')$$,
 '42501',null,'чужой раздел не проходит');
select lives_ok($$insert into storefront_slots(slot,item_id,image_id,caption_ru) values
 ('home','71000000-0000-4000-8000-000000000041','81000000-0000-4000-8000-000000000042','Чаша')$$,'менеджер выбирает');
select lives_ok($$insert into storefront_slots(slot,category_id,item_id,image_id) values
 ('41000000-0000-4000-8000-000000000041','41000000-0000-4000-8000-000000000041',
 '71000000-0000-4000-8000-000000000041','81000000-0000-4000-8000-000000000042')$$,'обложка раздела');
create temporary table first_choice as select updated_at from storefront_slots where slot='home';
update storefront_slots set caption_ru='Вид сверху' where slot='home';
select ok((select updated_at from storefront_slots where slot='home') > (select updated_at from first_choice),'версия изменилась');
reset role;
set local role anon;
select is((select storage_path from storefront_covers() where category_slug is null),'test/top.webp','первый ракурс');
select is((select storage_path from storefront_covers() where category_slug='display-test'),'test/top.webp','выбранная обложка');
reset role;
delete from item_images where id='81000000-0000-4000-8000-000000000042';
set local role anon;
select is((select storage_path from storefront_covers() where category_slug is null),'test/side.webp','удаление фото возвращает основной кадр');
reset role;
update items set status='sold' where slug='cover-cup';
set local role anon;
select is((select count(*) from storefront_slots),0::bigint,'гость не получает подпись проданного');
select is((select count(*) from storefront_covers() where category_slug is null),0::bigint,'проданного нет на главной');
select is((select count(*) from storefront_covers() where category_slug='display-test'),0::bigint,'не используем чужой раздел');
select * from finish();
rollback;
