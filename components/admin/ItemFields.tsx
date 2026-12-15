import type { AdminItemEdit, getTaxonomyOptions, TaxonomyOption } from "@/lib/queries/admin";

const CONDITIONS = [
  ["mint", "Идеальное"],
  ["excellent", "Отличное"],
  ["good", "Хорошее"],
  ["fair", "Удовлетворительное"],
  ["restored", "Реставрировано"],
  ["as_is", "Как есть"],
] as const;

const dimensions = [
  ["length_mm", "Длина, мм"],
  ["width_mm", "Ширина, мм"],
  ["height_mm", "Высота, мм"],
  ["depth_mm", "Глубина, мм"],
  ["diameter_mm", "Диаметр, мм"],
  ["weight_g", "Вес, г"],
] as const;

export type ItemOptions = Awaited<ReturnType<typeof getTaxonomyOptions>>;
type Errors = Record<string, string>;

export function ItemField({
  label,
  name,
  errors,
  children,
}: {
  label: string;
  name: string;
  errors: Errors;
  children: React.ReactNode;
}) {
  return (
    <div className="editor-field">
      <label htmlFor={name}>{label}</label>
      {children}
      {errors[name] && <p id={`${name}-error`} className="editor-error">{errors[name]}</p>}
    </div>
  );
}

export function fieldProps(name: string, errors: Errors) {
  return {
    id: name,
    name,
    className: "editor-input",
    ...(errors[name] ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {}),
  };
}

function CheckGroup({
  label,
  name,
  options,
  selected,
}: {
  label: string;
  name: string;
  options: TaxonomyOption[];
  selected?: string[];
}) {
  return (
    <fieldset className="editor-checks">
      <legend>{label}</legend>
      <div>
        {options.map((o) => (
          <label key={o.id}>
            <input type="checkbox" name={name} value={o.id} defaultChecked={selected?.includes(o.id)} />
            {o.name_ru}
          </label>
        ))}
        {!options.length && <span className="editor-note">Нет значений</span>}
      </div>
    </fieldset>
  );
}

export function ItemFields({
  item,
  options,
  errors,
  active,
}: {
  item?: AdminItemEdit;
  options: ItemOptions;
  errors: Errors;
  active: string;
}) {
  function text(name: keyof AdminItemEdit, label: string, rows?: number) {
    const props = { ...fieldProps(name, errors), defaultValue: String(item?.[name] ?? "") };
    return (
      <ItemField name={name} label={label} errors={errors}>
        {rows ? <textarea {...props} rows={rows} /> : <input {...props} required={name === "title_ru"} />}
      </ItemField>
    );
  }
  function number(name: keyof AdminItemEdit, label: string) {
    return (
      <ItemField key={name} name={name} label={label} errors={errors}>
        <input {...fieldProps(name, errors)} type="number" inputMode="numeric" defaultValue={String(item?.[name] ?? "")} />
      </ItemField>
    );
  }
  function select(name: "category_id" | "maker_id" | "era_id", label: string, list: TaxonomyOption[]) {
    return (
      <ItemField name={name} label={label} errors={errors}>
        <select {...fieldProps(name, errors)} defaultValue={item?.[name] ?? ""}>
          <option value="">—</option>
          {list.map((o) => <option key={o.id} value={o.id}>{o.name_ru}</option>)}
        </select>
      </ItemField>
    );
  }
  return (
    <>
      <div role="tabpanel" id="panel-basic" aria-labelledby="tab-basic" hidden={active !== "basic"}>
        {text("title_ru", "Название *")}
        <div className="editor-pair">
          {select("category_id", "Категория", options.categories)}
          {select("maker_id", "Мастер / автор", options.makers)}
        </div>
        {text("description_ru", "Описание", 3)}
        {text("subtitle_ru", "Подзаголовок")}
        {text("provenance_ru", "Провенанс", 3)}
        {text("slug", "Адрес страницы (slug)")}
        <p className="editor-note">Если оставить пустым, адрес получится из названия. «Ваза Мейсен» станет vaza-meisen.</p>
      </div>
      <div role="tabpanel" id="panel-specs" aria-labelledby="tab-specs" hidden={active !== "specs"}>
        <div className="editor-pair">
          {select("era_id", "Эпоха", options.eras)}
          {text("year_made_text", "Датировка словами")}
          {number("year_made_from", "Год от")}
          {number("year_made_to", "Год до")}
        </div>
        <ItemField name="condition" label="Состояние" errors={errors}>
          <select {...fieldProps("condition", errors)} defaultValue={item?.condition ?? ""}>
            <option value="">—</option>
            {CONDITIONS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </ItemField>
        {text("condition_note_ru", "Описание состояния на витрине", 3)}
        <div className="editor-dimensions">
          {dimensions.map(([name, label]) => number(name, label))}
        </div>
        <CheckGroup label="Материалы" name="material_ids" selected={item?.material_ids} options={options.materials} />
        <CheckGroup label="Техники" name="technique_ids" selected={item?.technique_ids} options={options.techniques} />
      </div>
      <div role="tabpanel" id="panel-seo" aria-labelledby="tab-seo" hidden={active !== "seo"}>
        {text("seo_title", "Заголовок для поиска (SEO Title)")}
        {text("seo_description", "Описание для поиска (SEO Description)", 4)}
      </div>
    </>
  );
}
