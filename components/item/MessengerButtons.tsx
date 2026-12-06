import { MessageCircle, MessageSquare, Send } from "lucide-react";
import { itemMessage, messengerLinks, type MessengerKind } from "@/lib/messengers";
import { site } from "@/lib/site";
import { TrackedLink } from "@/components/analytics/TrackedLink";

const ICONS: Record<MessengerKind, typeof Send> = { telegram: Send, whatsapp: MessageCircle, max: MessageSquare };

/** «Спросить о предмете» в мессенджере: чат открывается с названием и адресом предмета. */
export function MessengerButtons({ title, path }: { title: string; path: string }) {
  const links = messengerLinks(site.channels, itemMessage(title, new URL(path, site.url).href));
  if (links.length === 0) return null;
  return (
    <div className="space-y-3">
      <p className="eyebrow">Спросить о предмете</p>
      <div className="flex flex-wrap gap-2">
        {links.map((l) => {
          const Icon = ICONS[l.kind];
          return (
            <TrackedLink
              key={l.kind}
              href={l.href}
              goal="messenger_click"
              params={{ channel: l.kind, place: "item" }}
              className="inline-flex items-center gap-2 border border-line px-4 py-2.5 text-sm text-ink transition-colors hover:border-accent hover:text-accent"
            >
              <Icon className="size-4" strokeWidth={1.5} aria-hidden />
              {l.label}
            </TrackedLink>
          );
        })}
      </div>
    </div>
  );
}
