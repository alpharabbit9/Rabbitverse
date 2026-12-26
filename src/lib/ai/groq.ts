/*
  Thin Groq client wrapper for the AI natural-language logging layer.

  SERVER-ONLY: reads the private `GROQ_API_KEY` env var, so this module must only
  be imported from Server Components / Server Actions — never from a "use client"
  module. (The project doesn't install the `server-only` package; keep this
  boundary by convention, as the rest of the data layer does.)

  Groq exposes an OpenAI-compatible chat API; we use it in JSON mode for
  structured extraction. See `parse-log.ts` for the prompt + schema.
*/
import Groq from "groq-sdk";
import { aiErrorMessage, classifyAiError, retryAfterSeconds, type AiFailure } from "@/lib/ai/errors";

/**
 * Default model — fast, cheap, strong enough for sentence→schema extraction.
 *
 * The V2 plan named `llama-3.3-70b-versatile`, but Groq has since retired it
 * (the API 404s with `model_not_found`). `openai/gpt-oss-120b` is the strongest
 * JSON-mode model on the current roster and parsed every test sentence cleanly.
 * Swapping models is a one-line change — nothing downstream depends on this id.
 */
export const GROQ_MODEL = "openai/gpt-oss-120b";

/**
 * Second opinion when the default model is rate-limited, slow or retired. Groq
 * meters tokens per minute PER MODEL, so this one has its own allowance: a burst
 * that exhausts the 120b still gets an answer instead of an error.
 */
export const GROQ_FALLBACK_MODEL = "openai/gpt-oss-20b";

/**
 * Speech-to-text model for the voice input (Phase D). Whisper (rather than the
 * browser's Web Speech API) precisely because Rabbit Verse is used as an
 * installed PWA on iOS, where `SpeechRecognition` is unreliable — and because
 * Whisper handles ৳/taka and mixed Bangla-English far better. It autodetects the
 * language, so no `language` hint is passed.
 */
export const GROQ_WHISPER_MODEL = "whisper-large-v3-turbo";

let client: Groq | null = null;

/** Lazily construct a singleton Groq client. Throws if the key is missing. */
export function getGroq(): Groq {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not set — add it to .env.local (see SUPABASE_SETUP.md).");
  }
  if (!client) client = new Groq({ apiKey });
  return client;
}

/** Whether the AI layer is configured (used to fall back to demo/manual flows). */
export function isGroqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY);
}

// ---- JSON completions --------------------------------------------------------

export type GroqJsonResult =
  | { ok: true; json: unknown }
  | { ok: false; reason: AiFailure; error: string };

/** Longest we will sit on a rate limit before handing the wait to the user. */
const MAX_WAIT_SECONDS = 6;

/**
 * The one way every feature asks the model for JSON.
 *
 * - `reasoning_effort: "low"`: gpt-oss spends most of its output on hidden
 *   reasoning (~65% of a blueprint). These are extraction tasks that don't need
 *   it, and the free tier meters it, so turning it down fits more requests into
 *   each minute.
 * - A failure moves to the fallback model; if that is out of allowance as well,
 *   one short wait is honoured, then the user is told how long is left.
 * - `accept` lets a caller reject JSON that parses but isn't usable, so a
 *   malformed answer gets a second attempt instead of an error.
 *
 * Never throws. The underlying cause goes to the server log.
 */
export async function groqJson({
  label,
  system,
  user,
  temperature = 0,
  accept = () => true,
}: {
  /** Feature name, for the server log only. */
  label: string;
  system: string;
  user: string;
  temperature?: number;
  accept?: (json: unknown) => boolean;
}): Promise<GroqJsonResult> {
  const last: { reason: AiFailure; wait: number | null } = { reason: "offline", wait: null };

  const attempt = async (model: string): Promise<{ json: unknown } | null> => {
    try {
      const completion = await getGroq().chat.completions.create(
        {
          model,
          temperature,
          reasoning_effort: "low",
          max_completion_tokens: 4000,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        },
        // Retrying is this function's job; the SDK's own silent back-off would
        // hold the user's button in "Thinking…" with nothing on screen.
        { timeout: 20_000, maxRetries: 0 },
      );
      const json: unknown = JSON.parse(completion.choices[0]?.message?.content ?? "");
      if (accept(json)) return { json };
      last.reason = "unreadable";
      console.warn(`[ai:${label}] ${model} returned JSON in the wrong shape`);
    } catch (e) {
      last.reason = classifyAiError(e);
      if (last.reason === "busy") {
        const seconds = retryAfterSeconds(e);
        last.wait = last.wait === null ? seconds : Math.min(last.wait, seconds ?? last.wait);
      }
      console.warn(`[ai:${label}] ${model} failed (${last.reason})`, e instanceof Error ? e.message : e);
    }
    return null;
  };

  for (const model of [GROQ_MODEL, GROQ_FALLBACK_MODEL]) {
    const hit = await attempt(model);
    if (hit) return { ok: true, json: hit.json };
    if (last.reason === "auth") break; // the same key would fail the same way
  }

  const wait = last.reason === "busy" ? last.wait : null;
  if (wait !== null && wait <= MAX_WAIT_SECONDS) {
    await new Promise((resolve) => setTimeout(resolve, wait * 1000 + 250));
    const hit = await attempt(GROQ_MODEL);
    if (hit) return { ok: true, json: hit.json };
  }

  return {
    ok: false,
    reason: last.reason,
    error: aiErrorMessage(last.reason, last.reason === "busy" ? last.wait : null),
  };
}
