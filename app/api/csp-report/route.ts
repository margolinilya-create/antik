// Браузер может прислать адрес с параметрами и referrer. Не читаем и не сохраняем тело.
// Одно уведомление за минуту на процесс. Отчёт не служит доказательством инцидента.
let nextNotice = 0;

export async function POST(request: Request) {
  const type = request.headers.get("content-type")?.split(";")[0].trim();
  if (type !== "application/csp-report" && type !== "application/reports+json") {
    return new Response(null, { status: 415 });
  }
  const now = Date.now();
  if (now >= nextNotice) {
    nextNotice = now + 60_000;
    console.warn("CSP: получен отчёт браузера");
  }
  return new Response(null, { status: 204 });
}
