"use client";

import { Check, Copy, Mail, Phone, Send } from "lucide-react";
import { useState } from "react";
import type { AdminInquiry } from "@/lib/queries/admin";

export function InquiryContacts({ phone, email, telegram }: Pick<AdminInquiry, "phone" | "email" | "telegram">) {
  const [copied, setCopied] = useState<string>();
  const [error, setError] = useState(false);
  const handle = telegram?.trim().match(/^@?([A-Za-z0-9_]{5,32})$/)?.[1];
  const contacts = [
    { value: phone, icon: Phone, label: "Позвонить", href: phone && "tel:" + phone.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "") },
    { value: email, icon: Mail, label: "Почта", href: email && "mailto:" + email.replace(/[?#%]/g, encodeURIComponent) },
    { value: telegram, icon: Send, label: "Telegram", href: handle && "https://t.me/" + handle },
  ].filter((c) => c.value);

  return (
    <>
      <div className="iq-contacts">
        {contacts.map(({ value, label }) => value && (
          <div key={label}>
            <span>{value}</span>
            <button type="button" aria-label={copied === value ? "Скопировано" : "Скопировать " + value}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(value);
                  setCopied(value);
                  setError(false);
                } catch { setError(true); }
              }}>
              {copied === value ? <Check size={15} /> : <Copy size={15} />}
            </button>
          </div>
        ))}
        {error && <span role="alert">Скопируйте контакт вручную.</span>}
      </div>
      <div className="iq-contact-links">
        {contacts.map(({ label, href, icon: Icon }) => href && (
          <a key={label} href={href} target={href.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">
            <Icon size={17} />{label}
          </a>
        ))}
      </div>
    </>
  );
}
