/*
  Pure helpers for project images — shared by the browser upload, the Server
  Actions and the tests, so nothing here may touch the DOM or Supabase.
*/

export const PROJECT_IMAGE_BUCKET = "project-logos";

/** Longest side of a stored image: sharp on the project page, light on a card. */
export const PROJECT_IMAGE_MAX_SIDE = 1600;

/** Scale to fit a square box, never enlarging. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height, 1));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * The bucket path of an image we stored ourselves, or null for anything else.
 * A URL from the client is only trusted once this has recognised it: same
 * Supabase origin, our bucket, and (when given) inside that user's own folder.
 */
export function storedImagePath(
  value: string | null | undefined,
  supabaseUrl: string | undefined,
  ownerId?: string,
): string | null {
  if (!value || !supabaseUrl) return null;
  try {
    const url = new URL(value.trim());
    if (url.origin !== new URL(supabaseUrl).origin) return null;
    const prefix = `/storage/v1/object/public/${PROJECT_IMAGE_BUCKET}/`;
    if (!url.pathname.startsWith(prefix)) return null;
    const path = decodeURIComponent(url.pathname.slice(prefix.length));
    if (!/^[\w-]+\/[\w-]+\.\w+$/.test(path)) return null;
    if (ownerId && !path.startsWith(`${ownerId}/`)) return null;
    return path;
  } catch {
    return null;
  }
}
