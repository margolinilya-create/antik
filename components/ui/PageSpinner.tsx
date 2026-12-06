export function PageSpinner() {
  return (
    <div className="flex min-h-[60vh] flex-1 items-center justify-center" role="status">
      <span className="size-7 animate-spin rounded-full border-2 border-line border-t-accent" />
      <span className="sr-only">Загрузка…</span>
    </div>
  );
}
