import { assertSafeE2eTarget } from "./env-guard";

/** Тесты с заявками и загрузкой фото допускаются только на локальном стенде. */
export default function globalSetup() {
  assertSafeE2eTarget();
}
