/*
  Project logo upload.

  BROWSER-SIDE ON PURPOSE. The obvious alternative — post the file to a Server
  Action — runs into Next's Server Action body limit (1 MB by default), which a
  perfectly ordinary 1200px PNG clears without trying. Uploading straight from
  the browser to Supabase Storage skips the app server entirely, so the only
  ceiling is the bucket's own 2 MB one (see migration 0009), and that ceiling is
  enforced by Postgres rather than by the checks below.

  Photos are shrunk here first (a phone photo is 3–8 MB, the bucket takes 2), so
  the user never has to know there is a limit.

  The checks below are therefore courtesy, not security: they exist so the user
  gets "that file is 60 MB" instantly instead of after a slow failed upload. The
  bucket's `file_size_limit` / `allowed_mime_types` and its owner-folder RLS
  policies are what actually hold.
*/

import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { PROJECT_IMAGE_BUCKET, PROJECT_IMAGE_MAX_SIDE, fitWithin } from "@/lib/project-image";

export const LOGO_BUCKET = PROJECT_IMAGE_BUCKET;
/** What the bucket accepts. */
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

/** What we accept from the user; anything over the bucket limit is shrunk. */
export const LOGO_SOURCE_MAX_BYTES = 25 * 1024 * 1024;
/** Small enough to store untouched. */
const KEEP_AS_IS_BYTES = 400 * 1024;

export const LOGO_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"] as const;
/** What the `<input type="file">` offers, and what the helper text promises. */
export const LOGO_ACCEPT = LOGO_MIME_TYPES.join(",");
export const LOGO_FORMATS_LABEL = "PNG, JPG, WEBP or SVG";

const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

export type LogoUploadResult =
  | { ok: true; url: string | null; path: string | null }
  | { ok: false; error: string };

/** Reject the obvious cases before touching the network. */
export function validateLogoFile(file: File): string | null {
  if (!LOGO_MIME_TYPES.includes(file.type as (typeof LOGO_MIME_TYPES)[number])) {
    return "That format is not supported — use PNG, JPG, WEBP or SVG.";
  }
  const limit = file.type === "image/svg+xml" ? LOGO_MAX_BYTES : LOGO_SOURCE_MAX_BYTES;
  if (file.size > limit) {
    return `That image is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is ${limit / 1024 / 1024} MB.`;
  }
  return null;
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Shrink a photo to something worth downloading. Null when it can't be read. */
async function shrinkImage(file: File): Promise<Blob | null> {
  if (file.type === "image/svg+xml" || file.size <= KEEP_AS_IS_BYTES) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file); // applies the photo's EXIF rotation
  } catch {
    return null;
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height, PROJECT_IMAGE_MAX_SIDE);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return null;
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const webp = await toBlob(canvas, "image/webp", 0.85);
  if (webp?.type === "image/webp") return webp;

  // Safari can't write WebP and hands back a PNG. JPEG has no transparency, so
  // put white behind the picture rather than let see-through areas turn black.
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, width, height);
  return toBlob(canvas, "image/jpeg", 0.85);
}

/**
 * Upload one logo and return its public URL.
 *
 * In demo mode there is no bucket to upload to, so this resolves with a null
 * URL: the caller keeps its local object-URL preview and the project is created
 * without a stored logo. That is why `url` is nullable on the success case — a
 * missing logo is not an error, it is a project without a logo.
 */
export async function uploadProjectLogo(file: File): Promise<LogoUploadResult> {
  const invalid = validateLogoFile(file);
  if (invalid) return { ok: false, error: invalid };

  if (!isSupabaseConfigured) return { ok: true, url: null, path: null };

  const image = await shrinkImage(file);
  if (!image) return { ok: false, error: "That image couldn't be read — try another one." };
  if (image.size > LOGO_MAX_BYTES) return { ok: false, error: "That image is too large — try a smaller one." };

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in first." };

  // The first path segment must be the owner uuid — that is exactly what the
  // bucket policies check, so a wrong prefix fails at the database.
  const ext = EXTENSIONS[image.type] ?? "png";
  const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(LOGO_BUCKET)
    .upload(path, image, { cacheControl: "31536000", contentType: image.type, upsert: false });

  if (error) {
    const missingBucket = /bucket.*not.*found/i.test(error.message);
    return {
      ok: false,
      error: missingBucket
        ? "Image storage is not set up yet — run the latest migration, or save without an image."
        : error.message,
    };
  }

  const { data } = supabase.storage.from(LOGO_BUCKET).getPublicUrl(path);
  return { ok: true, url: data.publicUrl, path };
}

/** Best-effort cleanup when a logo is replaced or removed before creation. */
export async function removeProjectLogo(path: string | null): Promise<void> {
  if (!path || !isSupabaseConfigured) return;
  try {
    await createClient().storage.from(LOGO_BUCKET).remove([path]);
  } catch {
    // An orphaned 40 KB file is not worth interrupting the user over.
  }
}
