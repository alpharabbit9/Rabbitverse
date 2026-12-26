"use client";

/*
  The project's picture, wide.

  People upload screenshots, phone photos and square logos, and any fixed crop
  ruins two of the three. So the whole image is always shown, and a blurred copy
  of itself fills whatever the frame has left over.

  With no image (or one that fails to load) it draws the monogram on the
  project's accent, so a grid of projects stays even. `--pc-accent` comes from
  the parent.
*/

import { useState } from "react";
import { monogram } from "./project-logo";
import { cn } from "@/lib/utils";

export function ProjectCover({ src, name, className }: { src?: string; name: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const showImage = Boolean(src) && failed !== src;

  return (
    <div className={cn("rv-pcover relative grid place-items-center overflow-hidden", className)}>
      {showImage ? (
        <>
          {/* Plain <img>: see project-logo.tsx for why not next/image. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full scale-110 object-cover opacity-60 blur-2xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={`${name} project image`}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(src ?? null)}
            className="absolute inset-0 size-full object-contain"
          />
        </>
      ) : (
        <span
          aria-hidden
          className="heading-display bg-gradient-to-br from-fg to-[var(--pc-accent)] bg-clip-text text-5xl font-bold text-transparent"
        >
          {monogram(name)}
        </span>
      )}
    </div>
  );
}
