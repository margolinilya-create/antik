# RELIQUA · вход для Codex

Антикварная галерея. Покупатель выбирает уникальный предмет и оставляет заявку. Язык интерфейса и общения с владельцем — русский.

## С чего начать

1. Сверь ветку и состояние работы: `git fetch origin && git status -sb`.
2. Выбери маршрут ниже. Прочитай нужный раздел справочника и найди ближайший тест через `rg --files tests`. Для Next.js 16 сверяй используемый API с `node_modules/next/dist/docs/`.
3. Историю версий открывай для вопросов о прошлых решениях. Когда меняется код, применяй раздел «Регламент работы с этим файлом» в `CLAUDE.md`.

## Карта задач

| Задача | С чего начать | Раздел CLAUDE.md | Что запустить из tests/unit |
| --- | --- | --- | --- |
| Главная, карточки, фотографии | `app/(storefront)/page.tsx`, `components/catalog/ItemCard.tsx`, `components/item/` | 2, 4 | `gallery.test.ts` |
| Каталог, фильтры, поиск | `app/(storefront)/catalog/`, `lib/queries/items.ts` | 5, 7 | `catalog-meta.test.ts` |
| Справочник марок | `app/(storefront)/marki/`, `lib/queries/marks.ts` | 5, 8 | `marks-actions.test.ts` |
| Корзина, запрос цены, уведомление | `app/(storefront)/cart/actions.ts`, `lib/cart/`, `lib/notify.ts` | 9 | `cart-inquiry.test.ts` `notify.test.ts` |
| Админка и права | `app/(admin)/`, `lib/admin/`, `supabase/migrations/` | 5, 6, 10 | `admin-auth.test.ts` |
| Поисковая разметка и индексация | `lib/seo/`, `app/sitemap.ts` | 8 | `sitemap.test.ts` |
| Окружение и локальная база | `lib/env.ts`, `.env.example`, `supabase/` | 11–13 | `e2e-guard.test.ts` |

## Точечное чтение и проверки

```sh
rg -n '^## ' CLAUDE.md
# Пример: только раздел 9 о заявках
awk '/^## / { show = ($0 ~ /^## 9[.] /) } show' CLAUDE.md
pnpm exec vitest run tests/unit/cart-inquiry.test.ts
```

Команды полного прогона и сборки — `pnpm test` и `pnpm build`. Проверки CI смотри в `.github/workflows/ci.yml`. При поиске ограничивай область каталогом задачи: например, `rg -n 'notifyNewInquiry' app lib tests`.

## Правила витрины

- Количество каждого предмета — один. Доступность хранится в `items.status`. Страницы проданных предметов сохраняем.
- Фотографии предметов показываем целиком, через `object-contain`. Атмосферная обложка главной — отдельное исключение.
- Контакты, регалии и обещания галереи требуют подтверждения владельца. Отзывы показываем с источником. Для публичных текстов, отзывов и аналитики читай §2 целиком.
- Предпросмотр — `reliqua-staging`, сайт reliqua.ru — `main`. Учитывай различия окружений при переносе изменений. Для проверки заявок используй тестовые данные.
