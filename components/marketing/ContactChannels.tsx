import { Phone, Send, Mail, MessageCircle } from "lucide-react";
import { contactLinks } from "@/lib/site";
import type { Goal } from "@/lib/analytics";
import { TrackedLink } from "@/components/analytics/TrackedLink";

const ICONS = {
  phone: Phone,
  email: Mail,
  telegram: Send,
  whatsapp: MessageCircle,
} as const;

const GOALS: Record<keyof typeof ICONS, Goal> = {
  phone: "phone_click",
  email: "email_click",
  telegram: "messenger_click",
  whatsapp: "messenger_click",
};

export function ContactChannels({ className = "" }: { className?: string }) {
  const links = contactLinks();
  if (links.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {links.map(({ kind, label, href }) => {
        const Icon = ICONS[kind];
        return (
          <TrackedLink
            key={kind}
            href={href}
            goal={GOALS[kind]}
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
