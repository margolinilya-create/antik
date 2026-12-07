import { HONEYPOT_FIELD } from "@/lib/honeypot";

/**
 * Ловушка для ботов (SPAM-1): текстовое поле с подписью, которое человек не видит и до которого
 * не добраться ни клавишей, ни экранным диктором. Уведено за экран, а не скрыто через
 * `display: none` / `hidden` / `type="hidden"` — такие поля простые боты пропускают. Любое
 * непустое значение на сервере (`lib/lead-guard.ts`) означает бота.
 */
export function Honeypot({ id }: { id: string }) {
  return (
    <div
      aria-hidden="true"
      style={{ position: "absolute", left: "-10000px", top: "auto", width: 1, height: 1, overflow: "hidden" }}
    >
      <label htmlFor={id}>Не заполняйте это поле</label>
      <input id={id} type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
    </div>
  );
}
