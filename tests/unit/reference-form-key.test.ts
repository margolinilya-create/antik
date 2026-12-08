import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CLUE_FORM_FIELDS, FACTORY_FORM_FIELDS, MARK_FORM_FIELDS, formKey } from "@/lib/admin/form-key";

// Ревью плана 2: «Проверено и опубликовать» меняет marks.updated_at, а форма марки перемонтировалась по
// key={updated_at} — несохранённый текст молча пропадал. Ключ формы строится только из её собственных полей.

const mark = {
  id: "m1",
  name_ru: "Мечи",
  description_ru: "Текст",
  year_from: 1763,
  colors: ["cobalt"],
  status: "draft",
  verified_at: null,
  updated_at: "2026-12-08T00:00:00Z",
};

describe("formKey", () => {
  it("не меняется от статуса, проверки и updated_at", () => {
    const after = { ...mark, status: "published", verified_at: "2026-12-08T01:00:00Z", updated_at: "2026-12-08T01:00:00Z" };
    expect(formKey(after, MARK_FORM_FIELDS)).toBe(formKey(mark, MARK_FORM_FIELDS));
  });

  it("меняется, когда меняется поле формы", () => {
    expect(formKey({ ...mark, description_ru: "Другой" }, MARK_FORM_FIELDS)).not.toBe(formKey(mark, MARK_FORM_FIELDS));
    expect(formKey({ ...mark, colors: ["gold"] }, MARK_FORM_FIELDS)).not.toBe(formKey(mark, MARK_FORM_FIELDS));
  });

  it("у фабрики не зависит от reference_updated_at", () => {
    const f = { id: "f1", city: "Мейсен", reference_updated_at: "a", updated_at: "a" };
    expect(formKey({ ...f, reference_updated_at: "b" }, FACTORY_FORM_FIELDS)).toBe(formKey(f, FACTORY_FORM_FIELDS));
    expect(formKey({ ...f, city: "Берлин" }, FACTORY_FORM_FIELDS)).not.toBe(formKey(f, FACTORY_FORM_FIELDS));
  });

  it("поля форм не включают служебные даты и статус марки", () => {
    for (const fields of [MARK_FORM_FIELDS, CLUE_FORM_FIELDS, FACTORY_FORM_FIELDS]) {
      expect(fields).not.toContain("updated_at");
      expect(fields).not.toContain("reference_updated_at");
      expect(fields).not.toContain("verified_at");
    }
    expect(MARK_FORM_FIELDS).not.toContain("status");
    expect(CLUE_FORM_FIELDS).not.toContain("status");
  });
});

describe("формы справочника", () => {
  it.each([
    ["components/admin/reference/MarkForm.tsx", "MARK_FORM_FIELDS"],
    ["components/admin/reference/ClueForm.tsx", "CLUE_FORM_FIELDS"],
    ["components/admin/reference/FactoryPanels.tsx", "FACTORY_FORM_FIELDS"],
  ])("%s: ключ формы — formKey из своих полей", (file, fields) => {
    const src = readFileSync(file, "utf8");
    expect(src).toContain(fields);
    expect(src).not.toMatch(/key=\{[^}]*updated_at/);
  });
});
