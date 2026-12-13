/** Stable editorial keys for verified public records. Keys name content; current slugs still build URLs. */
export const BRAND_CONTENT_KEYS: Readonly<Record<string, string>> = Object.freeze({
  "29aa22a3-efcf-42e3-9dd1-862650a1250c": "baccarat",
  "5ac2772a-e8bc-42ee-b047-81381d615c0b": "baranovka",
  "09319cab-4d03-4ef6-ac02-3f8c293c1258": "batashev",
  "7117c4a5-87c1-4e31-b158-0ec14cc10989": "batenin",
  "6358bd20-9a64-4eee-8273-094fd1dda80d": "bolin",
  "78f2de16-1aa8-4e5f-97be-83d4905ed3b4": "bure",
  "0db2b780-8fe1-4838-a7ca-537f515f3222": "dulevo",
  "ca369587-f228-4929-a644-351a5fbea7fb": "faberge",
  "af418619-41c5-4692-9be0-855d6c56c558": "galle",
  "0554ca0e-ae9e-4aef-9aeb-478218c0fcba": "gardner",
  "f7bb0165-26cb-4f20-97ec-a1f627e8c976": "gorodnitsa",
  "7d45c88e-20ec-45f5-8e5e-0fd79edfc7d4": "grachev",
  "a6957cb7-ab4b-4645-aa87-f6a604e57a30": "gusev",
  "7d07a184-1c5d-4fa9-9bee-7f773f7dad89": "gzhel",
  "25755dc2-39f6-4231-b73e-c264917fddac": "khlebnikov",
  "d3c6eed2-a04b-4e83-9fc2-1aa8f4399e5c": "konakovo",
  "2e4bbfe8-2f52-46ca-bf75-1218b9d93d82": "kornilov",
  "b63621cb-1e87-43fb-9a6c-aedafb82dece": "korosten",
  "cb4b1420-7d5f-4184-aa0d-727dd7231890": "kpm",
  "dbe5f52c-d44e-4015-bdd2-d7dac55be4f1": "kuznetsov",
  "056d2e34-a028-4f09-950f-75747b6eaec3": "lfz",
  "e717ac5e-059e-469e-ac19-3353c3b5d682": "meissen",
  "0956e56d-181d-4a39-bdd9-8079ec1373a9": "miklashevsky",
  "839a1d00-bdb7-4dd4-95c1-ea2b7ebc33d6": "moser",
  "cf7871d2-5a6f-43c7-8cc5-97044dd0e450": "ovchinnikov",
  "8500d7fe-8d2b-4ee7-baa6-c1c0de53354f": "pesochnoe",
  "fa9cd0d7-2729-4903-8e1e-6298aebac187": "polonne",
  "b798490e-5203-4b5c-b102-deb9fa73ebf8": "popov",
  "92415ed3-8e88-4c3f-9c0c-172c7b4acf2d": "riga",
  "1d1b4192-5e20-4145-930c-f3e3085aba62": "safronov",
  "4c576598-802b-4c2c-8532-5337beccda3c": "sazikov",
  "b679f88a-e4e1-4ada-b68d-a3117837f303": "sevres",
  "c94fdedc-986d-4175-8f71-fc2931873c28": "verbilki",
  "4318275c-1806-4c7e-a21a-a3ee8afd1b1d": "yusupov-arkhangelskoe",
});

export const ARTICLE_CONTENT_KEYS: Readonly<Record<string, string>> = Object.freeze({
  "633d01fd-68cc-4315-bc1d-36d7b4aa2f07": "imperatorskiy-farfor-kleyma",
  "81a24559-33c8-42e6-b089-73917e5b7580": "kak-opredelit-shkolu-ikony",
  "19ae0e08-54b4-49f4-ae77-3cebb726a041": "kak-otlichit-podlinnyy-antikvariat",
  "6527d81b-da34-4368-bf66-c8e921e294c5": "kak-uhazhivat-za-antikvariatom",
  "3ddc257f-8048-456b-b233-3c3c3b4c4de0": "kleyma-na-russkom-serebre",
  "78518631-1422-42e0-a965-b76118b9d71b": "modern-steklo-galle-podlinnik",
  "5f2e837f-f058-4b4b-9b74-242ea791c6e2": "provenans-pochemu-vazhna-istoriya",
  "e322697f-74e6-43bd-966d-40e27d60804f": "samovary-istoriya-i-vybor",
  "6443cda4-c489-4deb-ac8d-e416f0979bf3": "sovetskiy-farfor-lfz-dulevo",
  "30da7089-a550-40ce-8239-b5d605d840c0": "staraya-gzhel-kak-otlichit",
});

interface ContentRecord {
  id?: string;
  slug: string;
}

function contentKey(record: ContentRecord, keys: Readonly<Record<string, string>>): string {
  return record.id && Object.hasOwn(keys, record.id) ? keys[record.id] : record.slug;
}

/** An unmapped/new record keeps its slug until editorial content is explicitly assigned. */
export function brandContentKey(record: ContentRecord): string {
  return contentKey(record, BRAND_CONTENT_KEYS);
}

export function articleContentKey(record: ContentRecord): string {
  return contentKey(record, ARTICLE_CONTENT_KEYS);
}
