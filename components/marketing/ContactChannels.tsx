import { Phone, Send, Mail, MessageCircle } from "lucide-react";
import { contactLinks } from "@/lib/site";

const ICONS = {
  phone: Phone,
  email: Mail,
  telegram: Send,
  whatsapp: MessageCircle,
} as const;

export function ContactChannels({ className = "" }: { className?: string }) {
  const links = contactLinks();
  if (links.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {links.map(({ kind, label, href }) => {
        const Icon = ICONS[kind];
        return (
          <a
            key={kind}
            href={href}
            className="inline-flex items-center gap-2 border border-line px-4 py-2.5 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
          >
            <Icon className="size-4" strokeWidth={1.5} aria-hidden />
            {label}
          </a>
        );
      })}
    </div>
  );
}
