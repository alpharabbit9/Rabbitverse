"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { DEMO_ACCOUNT } from "@/lib/demo-account";

/*
  The "Recruiter demo" panel on /login: the shared demo credentials printed in
  the open, a copy button for each, and a one-tap sign-in that posts them
  through the very same `signInWithPassword` action the real form uses — so a
  failure surfaces in the same error banner, and there is no second auth path.
*/

export function DemoCredentials({
  formAction,
  pending,
}: {
  formAction: (fd: FormData) => void;
  pending: boolean;
}) {
  return (
    <section
      aria-labelledby="demo-account-heading"
      className="rounded-2xl border border-dashed border-accent-mint/35 bg-accent-mint/[0.06] p-4"
    >
      <div className="flex items-center gap-2">
        <Icon name="KeyRound" size={14} className="text-accent-mint" />
        <h2 id="demo-account-heading" className="text-xs font-semibold uppercase tracking-wide text-accent-mint">
          Recruiter demo
        </h2>
      </div>
      <p className="mt-1 text-xs text-fg-secondary">
        A ready-made account full of sample data. Click around, log things, break things.
      </p>

      <dl className="mt-3 space-y-1.5">
        <CredentialRow label="Email" value={DEMO_ACCOUNT.email} />
        <CredentialRow label="Password" value={DEMO_ACCOUNT.password} />
      </dl>

      <form action={formAction} className="mt-3">
        <input type="hidden" name="email" value={DEMO_ACCOUNT.email} />
        <input type="hidden" name="password" value={DEMO_ACCOUNT.password} />
        <Button type="submit" hue="mint" block loading={pending} disabled={pending} faceClassName="gap-2 py-2.5">
          <Icon name="Sparkles" size={14} />
          {pending ? "Signing in…" : "Sign in as demo"}
        </Button>
      </form>
    </section>
  );
}

function CredentialRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  // Revert the tick after a beat; cleared if the row unmounts first.
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Clipboard blocked (insecure context, permissions) — the value is still
      // selectable text right beside the button, so there is nothing to recover.
    }
  }

  return (
    <div className="flex items-center gap-2 rounded-lg bg-card-hover/60 py-1 pl-3 pr-1">
      <dt className="w-16 shrink-0 text-[11px] font-medium text-fg-muted">{label}</dt>
      <dd className="flex min-w-0 flex-1 items-center gap-1">
        <span className="min-w-0 flex-1 truncate select-all font-mono text-xs text-fg">{value}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={copy}
          aria-label={`Copy demo ${label.toLowerCase()}`}
          title={copied ? "Copied" : `Copy ${label.toLowerCase()}`}
        >
          <Icon name={copied ? "Check" : "Copy"} size={13} className={copied ? "text-accent-mint" : undefined} />
        </Button>
        <span className="sr-only" aria-live="polite">
          {copied ? `${label} copied` : ""}
        </span>
      </dd>
    </div>
  );
}
