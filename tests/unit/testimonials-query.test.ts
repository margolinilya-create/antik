import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ isSupabaseConfigured: true, env: {} }));

/** Запоминает цепочку запроса к Supabase; await → пустой ответ. */
const calls = vi.hoisted(() => [] as unknown[][]);
vi.mock("@/lib/supabase/static", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(ok)
            : (...args: unknown[]) => {
                calls.push([p, ...args]);
                return query();
              },
      },
    );
  return {
    createStaticClient: () => ({
      from: (t: string) => {
        calls.push(["from", t]);
        return query();
      },
    }),
  };
});

beforeEach(() => {
  calls.length = 0;
});

describe("listTestimonials — отзывы на витрине (§2.7)", () => {
  it("только опубликованные и только с источником: без null, пустой и пробельной строки", async () => {
    const { listTestimonials } = await import("@/lib/queries/content");
    await listTestimonials(3);
    expect(calls).toContainEqual(["from", "testimonials"]);
    expect(calls).toContainEqual(["eq", "is_published", true]);
    expect(calls).toContainEqual(["filter", "source", "match", "\\S"]);
  });
});
