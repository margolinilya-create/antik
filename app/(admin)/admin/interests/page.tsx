import { notFound } from "next/navigation";
import { adminPageGuard } from "@/lib/supabase/auth";
import { isUuid } from "@/lib/admin/ids";
import { interestItem, interestSeed, listInterests } from "@/lib/queries/interests";
import { moscowDay } from "@/lib/admin/interests";
import { InterestDesk } from "@/components/admin/InterestDesk";
import "./interests.css";

export const metadata = { title: "Интересанты" };
export const dynamic = "force-dynamic";

export default async function InterestsPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await adminPageGuard();
  if (!admin) return null;
  const { item, inquiry, view, add } = await searchParams;
  if ((item && !isUuid(item)) || (inquiry && !isUuid(inquiry))) notFound();
  const itemId = isUuid(item) ? item : undefined;
  const inquiryId = isUuid(inquiry) ? inquiry : undefined;
  const mode = view === "due" || view === "closed" ? view : "active";
  const [initial, subject, seed] = await Promise.all([
    listInterests({ view: mode, item: itemId, term: "", page: 1 }),
    itemId ? interestItem(itemId) : null,
    inquiryId ? interestSeed(inquiryId) : null,
  ]);
  if ((itemId && !subject) || (inquiryId && !seed)) notFound();
  return (
    <InterestDesk key={[itemId, mode].join(":")} initial={initial} subject={subject}
      seed={seed} openOnStart={add === "1"} mode={mode} today={moscowDay()} owner={admin.role === "owner"} />
  );
}
