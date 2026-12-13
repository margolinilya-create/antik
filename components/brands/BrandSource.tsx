import Link from "next/link";

/** Source links may point to a published reference page or an external institution. */
export function BrandSource({
  href,
  label,
  className = "",
}: {
  href: string;
  label: string;
  className?: string;
}) {
  const classes =
    "inline-flex min-h-11 items-center text-xs leading-5 text-muted underline decoration-line underline-offset-4 hover:text-ink " +
    className;
  return href.startsWith("/") ? (
    <Link href={href} className={classes}>{label}</Link>
  ) : (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>{label}</a>
  );
}
