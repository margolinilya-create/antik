// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://reliqua.ru/"}
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, createElement, Fragment } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { runInNewContext } from 'node:vm';
import { writeConsent } from '@/lib/consent';
import { describeAttribution } from '@/lib/attribution';
import { parseAttributionCookie } from '@/lib/attribution-schema';
import { redirectLocation } from '@/lib/redirects';
(globalThis as {
  IS_REACT_ACT_ENVIRONMENT?: boolean;
}).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('@/lib/reload', () => ({ reloadPage: vi.fn() }));
const capture = vi.hoisted(() => ({ inline: '' }));
vi.mock('next/script', () => ({ default: (p: {
    id: string;
    children: string;
  }) => {
    if (p.id === 'yandex-metrica')
      capture.inline = p.children;
    return null;
  } }));
let root: Root;
const page = '/item/probe?utm_source=yandex&utm_medium=cpc&utm_campaign=search_items&yclid=12345678901234567890';
const stored = () => parseAttributionCookie(document.cookie.split('; ').find(x => x.startsWith('reliqua_ft='))?.slice(11));
const initialUrl = () => {
  const calls = vi.fn();
  const doc = { referrer: 'https://yandex.ru/', scripts: [{ src: 'https://mc.yandex.ru/metrika/tag.js?id=123456' }] };
  const location = { href: window.location.href };
  const browser = { ym: calls, location, document: doc };
  runInNewContext(capture.inline, { window: browser, document: doc, ym: calls, location, URL, URLSearchParams });
  expect(calls).toHaveBeenCalledTimes(1);
  return new URL(calls.mock.calls[0][2].url);
};
const mount = async () => {
  const { Analytics } = await import('@/components/analytics/Analytics');
  const { AttributionCapture } = await import('@/components/analytics/AttributionCapture');
  root = createRoot(document.createElement('div'));
  act(() => root.render(createElement(Fragment, null, createElement(Analytics, { siteHost: 'reliqua.ru' }), createElement(AttributionCapture, { siteHost: 'reliqua.ru' }))));
};
beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_YANDEX_METRICA_ID', '123456');
  localStorage.clear();
  capture.inline = '';
  document.cookie = 'reliqua_ft=;Path=/;Max-Age=0';
  history.replaceState(null, '', page);
});
afterEach(() => { if (root)
  act(() => root.unmount()); vi.unstubAllEnvs(); vi.useRealTimers(); });

it('совпадение меток при согласии на посадочной', async () => {
  await mount();
  act(() => writeConsent('all'));
  expect(stored()?.yclid).toBe('12345678901234567890');
  expect(initialUrl().searchParams.get('yclid')).toBe(stored()?.yclid);
});

it('позднее согласие в том же документе сохраняет yclid и в первом просмотре Метрики', async () => {
  await mount();
  expect(stored()).toBeNull();
  expect(capture.inline).toBe('');
  history.pushState(null, '', '/cart');
  act(() => writeConsent('all'));
  expect(stored()?.yclid).toBe('12345678901234567890');
  expect(initialUrl().searchParams.get('yclid')).toBe(stored()?.yclid);
});

it('повторный визит без меток не получает старый yclid в Метрике', async () => {
  await mount();
  act(() => writeConsent('all'));
  act(() => root.unmount());
  history.replaceState(null, '', '/item/second');
  capture.inline = '';
  await mount();
  expect(stored()?.yclid).toBe('12345678901234567890');
  expect(initialUrl().searchParams.has('yclid')).toBe(false);
});

it('без согласия нет сохранения и вызова счётчика', async () => {
  await mount();
  act(() => writeConsent('necessary'));
  expect(stored()).toBeNull();
  expect(capture.inline).toBe('');
});

it('ссылка только с yclid не называется прямым заходом', () => {
  expect(describeAttribution({ yclid: '12345678901234567890', landing: '/item/probe' })).not.toContain('прямой заход');
});

it('редирект при смене адреса предмета сохраняет параметры', () => {
  const u = new URL(page, location.origin);
  expect(redirectLocation('/item/new', u)?.search).toBe(u.search);
});

it('позднее согласие не меняет адрес страницы, не отправляет произвольные поля или второй просмотр', async () => {
  history.replaceState(null, '', page + '&extra=private&gclid=other#test');
  await mount();
  history.pushState(null, '', '/cart');
  act(() => writeConsent('all'));
  const sent = initialUrl();
  expect(sent.pathname).toBe('/cart');
  expect(sent.searchParams.get('utm_campaign')).toBe('search_items');
  expect(sent.searchParams.get('yclid')).toBe('12345678901234567890');
  expect(sent.searchParams.has('extra')).toBe(false);
  expect(sent.searchParams.has('gclid')).toBe(false);
  expect(sent.hash).toBe('');
  expect(location.search).toBe('');
});

it('после первоначального отказа не переносит метки в другой URL', async () => {
  await mount();
  act(() => writeConsent('necessary'));
  history.pushState(null, '', '/cart');
  act(() => writeConsent('all'));
  expect(initialUrl().searchParams.has('yclid')).toBe(false);
});

it('если на новой странице есть свой источник, не объединяет каналы', async () => {
  await mount();
  history.pushState(null, '', '/item/second?utm_source=other');
  act(() => writeConsent('all'));
  expect(initialUrl().search).toBe('?utm_source=other');
});

it('не возвращает старые метки после перерыва в полчаса', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  await mount();
  history.pushState(null, '', '/cart');
  vi.setSystemTime(Date.now() + 31 * 60000);
  act(() => writeConsent('all'));
  expect(initialUrl().searchParams.has('yclid')).toBe(false);
});

it('не создаёт HTML из входящей метки', async () => {
  history.replaceState(null, '', page + '&utm_content=%3C%2Fscript%3E%3Cscript%3E');
  await mount();
  history.pushState(null, '', '/cart');
  act(() => writeConsent('all'));
  expect(capture.inline).not.toContain('</script>');
  expect(initialUrl().origin).toBe(location.origin);
});

it("текущий клик доступен форме только с согласия и не переживает новый документ", async () => {
  const { attachCurrentVisit } = await import("@/lib/current-visit");
  const click = () => {
    const form = new FormData();
    attachCurrentVisit(form);
    return form.get("visit_yclid");
  };
  await mount();
  expect(click()).toBeNull();
  history.pushState(null, "", "/cart");
  act(() => writeConsent("all"));
  expect(click()).toBe("12345678901234567890");
  act(() => root.unmount());
  await mount();
  expect(click()).toBeNull();
  act(() => writeConsent("necessary"));
  expect(stored()).toBeNull();
});
