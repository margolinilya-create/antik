import { Mail, MessageCircle, MessageSquare, Phone, Send } from "lucide-react";
import { contactLinks, type ContactLink } from "@/lib/site";
import type { Goal } from "@/lib/analytics";
import { TrackedLink } from "@/components/analytics/TrackedLink";
import { CopyContact } from "./CopyContact";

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

export function ContactIcons() {
  const links = contactLinks().filter(({ kind }) => kind === "phone" || kind === "email");
  if (!links.length) return null;
  return (
    <div className="mr-2 hidden items-center gap-1 border-r border-line pr-3 xl:flex">
      {links.map(({ kind, href, label }) => {
        const Icon = ICONS[kind];
        const action = kind === "phone" ? "Позвонить" : "Написать";
        return (
          <TrackedLink
            key={kind}
            href={href}
            goal={GOALS[kind]}
            title={label}
            className="flex size-11 items-center justify-center text-ink transition-colors hover:text-accent"
          >
            <Icon className="size-5" aria-hidden />
            <span className="sr-only">{action} {label}</span>
          </TrackedLink>
        );
      })}
    </div>
  );
}

type ContactChannelsProps = {
  variant?: "cards" | "list";
  className?: string;
  onFollow?: () => void;
};

export function ContactChannels({ variant = "cards", className = "", onFollow }: ContactChannelsProps) {
  const cards = variant === "cards";
  const links = contactLinks();
  if (links.length === 0) return null;
  return (
    <address aria-label="Контакты галереи" className={`not-italic ${cards ? "grid gap-3 sm:grid-cols-2" : ""} ${className}`}>
      {links.map(({ kind, label, href }) => {
        const Icon = ICONS[kind];
        const messenger = kind !== "phone" && kind !== "email";
        return (
          <div key={kind} className={`flex items-center ${cards ? "border border-line pr-1 transition-colors hover:border-accent" : ""}`}>
            <TrackedLink
              href={href}
              goal={GOALS[kind]}
              params={messenger ? { channel: kind, place: "contacts" } : undefined}
              onFollow={onFollow}
              className={`flex min-w-0 flex-1 items-center font-medium text-ink underline-offset-4 hover:text-accent hover:underline ${
                cards ? "gap-3 py-4 pr-1 pl-4" : "min-h-11 gap-2.5"
              }`}
            >
              <Icon className={`shrink-0 text-accent ${cards ? "size-5" : "size-4"}`} strokeWidth={1.5} aria-hidden />
              <span className="wrap-anywhere">
                {cards && <span className="eyebrow mb-1 block">{kind === "phone" ? "Позвонить" : "Написать"}</span>}
                {label}
              </span>
            </TrackedLink>
            {!messenger && (
              <CopyContact
                label={kind === "phone" ? "Скопировать номер телефона" : "Скопировать адрес электронной почты"}
                value={kind === "phone" ? href.slice("tel:".length) : label}
              />
            )}
          </div>
        );
      })}
    </address>
  );
}
