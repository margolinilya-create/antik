import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/lib/indexnow", () => ({ pingIndexNow: vi.fn() }));
vi.mock("@/lib/admin/revalidate", () => ({ revalidateItem: vi.fn(), revalidateItems: vi.fn() }));
vi.mock("@/lib/supabase/auth", () => {
  const admin = { id: "u1", email: null, role: "owner", full_name: null };
  return { getAdminUser: async () => admin, ensureAdmin: async () => admin, ensureOwner: async () => admin };
});

const calls = vi.hoisted(() => [] as [string, unknown[]][]);
const db = vi.hoisted(() => ({ result: { data: null as unknown, error: null as unknown } }));
vi.mock("@/lib/supabase/server", () => {
  const query = (): unknown =>
    new Proxy(
      {},
      {
        get: (_t, p) =>
          p === "then"
            ? (ok: (v: unknown) => unknown) => Promise.resolve(db.result).then(ok)
            : (...args: unknown[]) => {
                calls.push([String(p), args]);
                return query();
              },
      },
    );
  return {
    createClient: async () => ({
      from: () => query(),
      rpc: (...args: unknown[]) => (calls.push(["rpc", args]), query()),
      storage: { from: () => ({ remove: async () => ({ error: null }) }) },
    }),
  };
});

import { addItemImage, moveItemImage } from "@/app/(admin)/admin/actions";

const IMAGES = [
  { id: "a", sort_order: 0, is_primary: false },
  { id: "b", sort_order: 1, is_primary: true },
  { id: "c", sort_order: 2, is_primary: false },
];
const rpcCalls = () => calls.filter(([n]) => n === "rpc").map(([, a]) => a);

beforeEach(() => {
  calls.length = 0;
  db.result = { data: IMAGES, error: null };
});

describe("moveItemImage — порядок как на витрине, одним RPC", () => {
  it("«c» влево: порядок витрины b, a, c → b, c, a", async () => {
    expect(await moveItemImage("i1", "c", "up")).toEqual({ ok: true });
    expect(rpcCalls()).toEqual([["reorder_item_images", { p_item_id: "i1", p_image_ids: ["b", "c", "a"] }]]);
  });

  it("«a» влево становится обложкой (первое фото)", async () => {
    await moveItemImage("i1", "a", "up");
    expect(rpcCalls()[0]?.[1]).toEqual({ p_item_id: "i1", p_image_ids: ["a", "b", "c"] });
  });

  it("обложку левее некуда — запросов нет", async () => {
    await moveItemImage("i1", "b", "up");
    expect(rpcCalls()).toEqual([]);
  });
});

describe("addItemImage — blur_data_url", () => {
  const insertArg = () => calls.find(([n]) => n === "insert")?.[1][0] as Record<string, unknown>;

  it("валидный data URL сохраняется", async () => {
    db.result = { data: null, error: null };
    await addItemImage({ item_id: "i1", storage_path: "items/i1/a.webp", blur_data_url: "data:image/webp;base64,UklGRg==" });
    expect(insertArg().blur_data_url).toBe("data:image/webp;base64,UklGRg==");
  });

  it("мусор вместо data URL → null", async () => {
    db.result = { data: null, error: null };
    await addItemImage({ item_id: "i1", storage_path: "items/i1/a.webp", blur_data_url: "javascript:alert(1)" });
    expect(insertArg().blur_data_url).toBeNull();
  });
});
