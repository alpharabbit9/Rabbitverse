"use client";

/*
  Structure an EXISTING project with AI.

  /projects/new was the only place that produced a summary, features and
  problems, so a goal added from Quick-Add — or any project made before the
  blueprint existed — kept its raw notes and nothing ever summarised them. This
  is the same generator pointed at a saved project: brief in, reviewable draft
  out, one Save.

  Nothing is written until Save, and saving never removes a milestone.
*/

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { GenerateButton } from "@/components/ui/generate-button";
import { DESCRIPTION_MAX, DESCRIPTION_MIN, type Blueprint } from "@/lib/ai/project-blueprint";
import type { Project } from "@/lib/types";
import { applyBlueprintToProject, generateProjectBlueprint } from "./blueprint-actions";

const inputCls =
  "w-full rounded-xl border border-border bg-card-hover/60 px-3 py-2.5 text-sm leading-relaxed outline-none transition-colors focus:border-accent-purple";

interface Draft {
  blueprint: Blueprint;
  offline: boolean;
  idea: string;
  /** One per line — the quickest way to edit a short list on a phone. */
  features: string;
  problems: string;
  /** Which suggested milestones to add, by index. */
  picked: Set<number>;
}

const lines = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean);

export function ProjectStructurer({ project }: { project: Project }) {
  const structured = Boolean(project.idea && (project.keyFeatures?.length || project.problems?.length));
  const [open, setOpen] = useState(!structured);
  const [brief, setBrief] = useState(project.goals ?? project.description ?? "");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [generating, startGenerate] = useTransition();
  const [saving, startSave] = useTransition();
  const id = useId();

  const existing = project.tasks?.length ?? 0;
  const tooShort = brief.trim().length < DESCRIPTION_MIN;

  const generate = (offline = false) => {
    setError(null);
    startGenerate(async () => {
      try {
        const res = await generateProjectBlueprint({ description: brief, projectName: project.name, offline });
        if (!res.ok || !res.blueprint) {
          setError(res.error ?? "Something went wrong — try again.");
          return;
        }
        const b = res.blueprint;
        setDraft({
          blueprint: b,
          offline: res.offline,
          idea: b.idea,
          features: b.keyFeatures.join("\n"),
          problems: b.problems.join("\n"),
          // A project that already has a checklist probably doesn't want a second.
          picked: new Set(existing ? [] : b.milestones.map((_, i) => i)),
        });
      } catch {
        setError("Lost the connection — check your internet and try again.");
      }
    });
  };

  const save = () => {
    if (!draft) return;
    startSave(async () => {
      try {
        const res = await applyBlueprintToProject(project.id, {
          brief,
          idea: draft.idea,
          keyFeatures: lines(draft.features),
          problems: lines(draft.problems),
          milestones: draft.blueprint.milestones.filter((_, i) => draft.picked.has(i)),
          category: draft.blueprint.category,
          type: draft.blueprint.type,
          tags: draft.blueprint.tags,
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        toast.success("Project details saved ✓");
        setDraft(null);
        setOpen(false);
      } catch {
        setError("Lost the connection — your draft is still here, try again.");
      }
    });
  };

  const toggle = (i: number) =>
    setDraft((d) => {
      if (!d) return d;
      const picked = new Set(d.picked);
      if (!picked.delete(i)) picked.add(i);
      return { ...d, picked };
    });

  if (!open) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-w-0 flex-1 text-sm text-fg-secondary">
          Has the idea changed? Rebuild the summary, features and problems from an updated brief.
        </p>
        <Button size="sm" onClick={() => setOpen(true)} faceClassName="gap-1.5 px-3 py-2">
          <Icon name="Sparkles" size={13} />
          Update with AI
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!draft ? (
        <>
          <div>
            <label htmlFor={`${id}-brief`} className="mb-1.5 block text-xs font-medium text-fg-secondary">
              Your idea
            </label>
            <textarea
              id={`${id}-brief`}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              rows={5}
              maxLength={DESCRIPTION_MAX}
              disabled={generating}
              placeholder="What are you making, who is it for, and what problem does it solve?"
              className={`${inputCls} resize-y`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <GenerateButton
              label="Summarize and structure"
              activeLabel="Reading your idea…"
              generating={generating}
              onClick={() => generate()}
              disabled={tooShort}
            />
            {structured && (
              <Button variant="ghost" onClick={() => setOpen(false)} disabled={generating}>
                Cancel
              </Button>
            )}
            <span className="text-xs text-fg-muted">
              {tooShort ? "Write one sentence to start." : "You review everything before it is saved."}
            </span>
          </div>
        </>
      ) : (
        <>
          {draft.offline && (
            <p className="rounded-xl border border-accent-gold/35 bg-accent-gold/10 px-3.5 py-2.5 text-xs text-fg-secondary">
              This is a quick draft made from your own words, without the AI. Edit it closely.
            </p>
          )}
          <div>
            <label htmlFor={`${id}-idea`} className="mb-1.5 block text-xs font-medium text-fg-secondary">
              Summary
            </label>
            <textarea
              id={`${id}-idea`}
              value={draft.idea}
              onChange={(e) => setDraft({ ...draft, idea: e.target.value })}
              rows={4}
              maxLength={1000}
              className={`${inputCls} resize-y`}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {(
              [
                { key: "features", label: "Key features" },
                { key: "problems", label: "Problems it solves" },
              ] as const
            ).map((f) => (
              <div key={f.key}>
                <label htmlFor={`${id}-${f.key}`} className="mb-1.5 block text-xs font-medium text-fg-secondary">
                  {f.label} <span className="text-fg-muted">(one per line)</span>
                </label>
                <textarea
                  id={`${id}-${f.key}`}
                  value={draft[f.key]}
                  onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })}
                  rows={6}
                  className={`${inputCls} resize-y`}
                />
              </div>
            ))}
          </div>
          <fieldset>
            <legend className="text-xs font-medium text-fg-secondary">Milestones to add</legend>
            <p className="mb-2 mt-0.5 text-xs text-fg-muted">
              {existing
                ? `Your ${existing} existing ${existing === 1 ? "milestone stays" : "milestones stay"}. Tick any you want on top.`
                : "These become your checklist. Untick any you don't need."}
            </p>
            <ul className="space-y-1.5">
              {draft.blueprint.milestones.map((m, i) => (
                <li key={i}>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-border px-3 py-2.5 transition-colors hover:border-border-strong">
                    <input
                      type="checkbox"
                      checked={draft.picked.has(i)}
                      onChange={() => toggle(i)}
                      className="mt-0.5 size-4 shrink-0 accent-accent-purple"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-fg">{m.title}</span>
                      {m.description && <span className="mt-0.5 block text-xs text-fg-muted">{m.description}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" hue="mint" onClick={save} loading={saving} disabled={!draft.idea.trim()}>
              {!saving && <Icon name="Check" size={15} />}
              {saving ? "Saving…" : "Save to project"}
            </Button>
            <Button onClick={() => setDraft(null)} disabled={saving}>
              Back to my idea
            </Button>
          </div>
        </>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-accent-rose/40 bg-accent-rose/10 px-3.5 py-3 text-sm">
          <p className="text-fg">{error}</p>
          {!draft && (
            <Button size="sm" onClick={() => generate(true)} loading={generating} className="mt-2">
              Use a quick draft instead
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
