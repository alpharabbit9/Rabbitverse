"use client";

/*
  Add, change or remove the picture of a project that already exists.
  The upload goes browser → storage; the action then points the project at it
  and deletes the file it replaced.
*/

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { LOGO_ACCEPT, removeProjectLogo, uploadProjectLogo } from "@/lib/project-logo";
import { setProjectImage } from "./actions";

export function ProjectImageControl({ projectId, hasImage }: { projectId: string; hasImage: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const run = async (work: () => Promise<string>) => {
    if (busy) return;
    setBusy(true);
    try {
      toast.success(await work());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong — try again.");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  };

  const upload = (file: File) =>
    run(async () => {
      const stored = await uploadProjectLogo(file);
      if (!stored.ok) throw new Error(stored.error);
      const res = await setProjectImage(projectId, stored.url);
      if (!res.ok) {
        void removeProjectLogo(stored.path);
        throw new Error(res.error ?? "Couldn't save the image.");
      }
      return "Image saved ✓";
    });

  const remove = () =>
    run(async () => {
      const res = await setProjectImage(projectId, null);
      if (!res.ok) throw new Error(res.error ?? "Couldn't remove the image.");
      return "Image removed";
    });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        ref={inputRef}
        type="file"
        accept={LOGO_ACCEPT}
        aria-label="Project image"
        tabIndex={-1}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
          e.target.value = "";
        }}
      />
      <Button size="sm" onClick={() => inputRef.current?.click()} loading={busy} faceClassName="gap-1.5 px-3 py-2">
        {!busy && <Icon name="ImagePlus" size={14} />}
        {busy ? "Saving…" : hasImage ? "Change image" : "Add an image"}
      </Button>
      {hasImage && !busy && (
        <Button
          size="sm"
          variant="ghost"
          hue="rose"
          onClick={() => (confirming ? void remove() : setConfirming(true))}
          onBlur={() => setConfirming(false)}
          faceClassName="gap-1.5 px-3 py-2"
        >
          <Icon name="Trash2" size={14} />
          {confirming ? "Tap again to remove" : "Remove"}
        </Button>
      )}
    </div>
  );
}
