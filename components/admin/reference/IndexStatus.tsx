import { indexReasons } from "@/lib/admin/reference";

export function IndexStatus({ textLength, sourceCount }: { textLength: number; sourceCount: number }) {
  const reasons = indexReasons({ textLength, sourceCount });
  if (!reasons.length) return "Текст и источники готовы";
  return (
    <details>
      <summary className="py-1">Причины закрытия ({reasons.length})</summary>
      <ul className="list-disc space-y-1 py-1 pl-4 text-xs">
        {reasons.map((reason) => <li key={reason}>{reason}</li>)}
      </ul>
    </details>
  );
}
