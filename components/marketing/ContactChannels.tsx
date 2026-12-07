import { Mail, MessageCircle, MessageSquare, Phone, Send } from "lucide-react";
import { contactLinks, type ContactLink } from "@/lib/site";
import type { Goal } from "@/lib/analytics";
import { TrackedLink } from "@/components/analytics/TrackedLink";

const ICONS: Record<ContactLink["kind"], typeof Send> = {
  phone: Phone,
  email: Mail,
  telegram: Send,
  whatsapp: MessageCircle,
  max: MessageSquare,
};

const GOALS: Record<ContactLink["kind"], Goal> = {
  phone: "phone_click",
  email: "email_click",
  telegram: "messenger_click",
  whatsapp: "messenger_click",
  max: "messenger_click",
};

export function ContactChannels({ className = "" }: { className?: string }) {
  const links = contactLinks();
  if (links.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {links.map(({ kind, label, href }) => {
        const Icon = ICONS[kind];
        const messenger = kind !== "phone" && kind !== "email";
        return (
          <TrackedLink
            key={kind}
            href={href}
            goal={GOALS[kind]}
            params={messenger ? { channel: kind, place: "contacts" } : undefined}
            className="inline-flex items-center gap-2 border border-line px-4 py-2.5 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <Icon className="size-4" strokeWidth={1.5} aria-hidden />
            {label}
          </TrackedLink>
        );
      })}
    </div>
  );
}
