"use client";

import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { createPlan, deletePlan, renamePlan, switchPlan } from "@/app/(app)/workout/plan-actions";
import type { LogResult } from "@/app/(app)/workout/action-helpers";
import type { WorkoutPlan } from "@/lib/types";

/*
  Switch between plans, rename the current one, add one, delete one.

  Deleting the last plan is refused server-side; the button is also hidden here
  so the refusal is a backstop rather than the only signal. The two checks are
  deliberate duplication: the client one is the courtesy, the server one is the
  guarantee — a plan can be deleted in another tab between render and click.
*/

const INITIAL: LogResult = { ok: false, error: null };

const inputCls =
  "w-full min-w-0 rounded-lg border border-border bg-card-hover/60 px-2.5 py-2 text-sm text-fg " +
  "outline-none transition-colors hover:border-border-strong focus:border-border-strong";

type Mode = "closed" | "list" | "rename" | "create";

export function PlanSwitcher({
  plan,
  plans,
}: {
  plan: WorkoutPlan | null;
  plans: { id: string; name: string; isActive: boolean }[];
}) {
  const [mode, setMode] = useState<Mode>("closed");
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<LogResult>, success: string) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        toast.success(success);
        setMode("closed");
        setConfirmDelete(null);
      } else if (res.error) {
        toast.error(res.error);
      }
    });

  const [, createAction, creating] = useActionState(async (prev: LogResult, formData: FormData) => {
    const res = await createPlan(prev, formData);
    if (res.ok) {
      toast.success("Plan created ✓");
      setMode("closed");
    } else if (res.error) {
      toast.error(res.error);
    }
    return res;
  }, INITIAL);

  const [, renameAction, renaming] = useActionState(async (prev: LogResult, formData: FormData) => {
    const res = await renamePlan(prev, formData);
    if (res.ok) {
      toast.success("Plan renamed ✓");
      setMode("closed");
    } else if (res.error) {
      toast.error(res.error);
    }
    return res;
  }, INITIAL);

  return (
    <div className="relative shrink-0">
      <Button
        size="sm"
        onClick={() => setMode(mode === "closed" ? "list" : "closed")}
        aria-haspopup="menu"
        aria-expanded={mode !== "closed"}
        faceClassName="px-3 py-2 text-xs"
      >
        <Icon name="ArrowUpDown" size={13} />
        Plans
      </Button>

      {mode !== "closed" && (
        <div className="absolute right-0 z-20 mt-1.5 w-[min(19rem,calc(100vw-2rem))] rounded-xl border border-border bg-card-solid p-2 shadow-lg">
          {mode === "list" && (
            <>
              <ul className="space-y-1">
                {plans.map((p) => (
                  <li key={p.id} className="flex items-center gap-1">
                    <Button
                      block
                      variant={p.isActive ? "primary" : "ghost"}
                      selected={p.isActive}
                      size="sm"
                      disabled={pending || p.isActive}
                      onClick={() => run(() => switchPlan(p.id), `Switched to ${p.name} ✓`)}
                      className="[--rv-pad:2px]"
                      faceClassName="justify-start gap-2 px-2.5 py-2 text-sm font-normal"
                    >
                      {p.isActive && <Icon name="Check" size={13} />}
                      <span className="min-w-0 truncate">{p.name}</span>
                    </Button>
                    {plans.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        hue="rose"
                        aria-label={`Delete ${p.name}`}
                        disabled={pending}
                        onClick={() => setConfirmDelete({ id: p.id, name: p.name })}
                      >
                        <Icon name="Trash2" size={14} />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex gap-1.5 border-t border-border pt-2">
                <Button size="sm" block onClick={() => setMode("create")} faceClassName="px-2.5 py-2 text-xs">
                  <Icon name="Plus" size={13} />
                  New plan
                </Button>
                {plan && (
                  <Button size="sm" block onClick={() => setMode("rename")} faceClassName="px-2.5 py-2 text-xs">
                    <Icon name="Pencil" size={13} />
                    Rename
                  </Button>
                )}
              </div>
            </>
          )}

          {mode === "create" && (
            <form action={createAction} className="space-y-2">
              <label className="block">
                <span className="mb-1 block text-xs text-fg-secondary">New plan name</span>
                <input name="name" required maxLength={40} autoFocus placeholder="Upper / Lower" className={inputCls} />
              </label>
              <p className="text-[11px] text-fg-muted">It becomes your active plan, starting empty.</p>
              <div className="flex gap-2">
                <Button type="submit" variant="primary" size="sm" loading={creating} faceClassName="px-3 py-2 text-xs">
                  Create
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setMode("list")} faceClassName="px-3 py-2 text-xs">
                  Back
                </Button>
              </div>
            </form>
          )}

          {mode === "rename" && plan && (
            <form action={renameAction} className="space-y-2">
              <input type="hidden" name="plan_id" value={plan.id} />
              <label className="block">
                <span className="mb-1 block text-xs text-fg-secondary">Name</span>
                <input name="name" required maxLength={40} autoFocus defaultValue={plan.name} className={inputCls} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs text-fg-secondary">Description</span>
                <input name="description" maxLength={80} defaultValue={plan.description ?? ""} className={inputCls} />
              </label>
              <div className="flex gap-2">
                <Button type="submit" variant="primary" size="sm" loading={renaming} faceClassName="px-3 py-2 text-xs">
                  Save
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setMode("list")} faceClassName="px-3 py-2 text-xs">
                  Back
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={`Delete "${confirmDelete?.name}"?`}
        description="Its seven days and every target on them go with it. Sessions you already logged are kept — each one froze its own label when you trained."
        confirmLabel="Delete plan"
        tone="danger"
        pending={pending}
        onConfirm={() => confirmDelete && run(() => deletePlan(confirmDelete.id), "Plan deleted ✓")}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
