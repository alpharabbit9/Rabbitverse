"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { NAV, SETTINGS_NAV } from "@/lib/nav";
import { Icon } from "@/components/icon";
import { ButtonLink } from "@/components/ui/button";

/**
 * Desktop-only top chrome: a section jump box, a link to reminders, and the
 * primary "Log Activity" action. Hidden on mobile (the MobileHeader covers it).
 */
export function DesktopTopbar() {
  const router = useRouter();
  const [q, setQ] = useState("");

  const go = () => {
    const term = q.trim().toLowerCase();
    if (!term) return;
    const match = [...NAV, SETTINGS_NAV].find((n) => n.label.toLowerCase().includes(term));
    if (match) {
      router.push(match.href);
      setQ("");
    } else {
      toast(`No section matches “${q.trim()}”`, { description: "Try projects, workout, expenses, mental or settings." });
    }
  };

  return (
    <div className="mb-6 hidden items-center justify-end gap-3 lg:flex">
      <div className="relative">
        <Icon name="Search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && go()}
          placeholder="Go to a section…"
          aria-label="Go to a section"
          className="glass w-52 rounded-full py-2 pl-9 pr-3 text-sm outline-none transition-[width,border-color] focus:w-64 focus:border-border-strong"
        />
      </div>
      <ButtonLink href="/settings#reminders" size="icon" hue="orange" aria-label="Reminder settings" title="Reminder settings">
        <Icon name="Bell" size={18} />
      </ButtonLink>
      <ButtonLink href="/quick-add" variant="primary" size="lg">
        <Icon name="Plus" size={16} />
        Log Activity
      </ButtonLink>
    </div>
  );
}
