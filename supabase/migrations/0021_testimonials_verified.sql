-- =====================================================================
-- Честные отзывы: источник и признак проверки. В рейтинг (aggregateRating)
-- идут только опубликованные и проверенные; сами звёзды — от 5 таких отзывов.
-- =====================================================================
alter table testimonials
  add column source text check (source is null or char_length(source) <= 80),
  add column source_url text check (source_url is null or source_url ~ '^https://'),
  add column is_verified boolean not null default false,
  add constraint testimonials_rating_range check (rating between 1 and 5);

comment on column testimonials.is_verified is
  'Отзыв сверен с источником (Яндекс Карты, Авито, переписка). Только такие идут в рейтинг.';
