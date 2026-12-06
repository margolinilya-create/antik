-- =====================================================================
-- Цена «по запросу» не должна утекать. REST и search_items отдают колонку
-- price как есть, поэтому у таких предметов цены нет на уровне данных, а не
-- только в интерфейсе. Решение владельца (2026-12-06): все цены — «по запросу».
-- После этого search_items сам исключает их из price-фасета и сортировки
-- (там уже стоит `price is not null` / `nulls last`).
-- =====================================================================
update items set price = null where price_on_request and price is not null;

alter table items add constraint items_price_on_request_hides_price
  check (not price_on_request or price is null);
