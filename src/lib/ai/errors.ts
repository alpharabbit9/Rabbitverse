/*
  What went wrong with a model call, in words a person can act on.

  Pure and dependency-free so it can be unit-tested. Every AI feature used to
  collapse all failures into "Couldn't reach the AI", which hid the common one:
  the free Groq tier allows 8,000 tokens a minute per model, so a few requests in
  a row are refused for a few seconds. "Wait 16 seconds" is useful; "couldn't
  reach" sends people looking for a network problem that isn't there.
*/

export type AiFailure = "busy" | "auth" | "model" | "timeout" | "unreadable" | "offline";

type ErrorLike = {
  status?: number;
  name?: string;
  message?: string;
  headers?: Headers | Record<string, string | undefined>;
};

export function classifyAiError(e: unknown): AiFailure {
  const err = (e ?? {}) as ErrorLike;
  if (err.status === 429) return "busy";
  if (err.status === 401 || err.status === 403) return "auth";
  if (err.status === 404) return "model";
  // Groq answers 400 `json_validate_failed` when the model's own JSON was broken.
  if (err.status === 400 || err.status === 422 || e instanceof SyntaxError) return "unreadable";
  if (err.status && err.status >= 500) return "busy";
  if (/timeout|timed out|abort/i.test(`${err.name ?? ""} ${err.message ?? ""}`)) return "timeout";
  return "offline";
}

/** Seconds the provider asked us to wait, from the header or the message text. */
export function retryAfterSeconds(e: unknown): number | null {
  const err = (e ?? {}) as ErrorLike;
  const header = err.headers instanceof Headers ? err.headers.get("retry-after") : err.headers?.["retry-after"];
  const fromHeader = Number(header);
  if (header && Number.isFinite(fromHeader) && fromHeader >= 0) return Math.ceil(fromHeader);
  const m = /try again in (?:(\d+)m)?([\d.]+)s/i.exec(err.message ?? "");
  return m ? Math.ceil(Number(m[1] ?? 0) * 60 + Number(m[2])) : null;
}

export function aiErrorMessage(kind: AiFailure, waitSeconds: number | null = null): string {
  switch (kind) {
    case "busy":
      if (waitSeconds && waitSeconds > 90) {
        return `The AI has used up its allowance for now — try again in about ${Math.ceil(waitSeconds / 60)} minutes.`;
      }
      return waitSeconds
        ? `The AI is catching its breath — try again in ${waitSeconds} seconds.`
        : "The AI is busy right now — try again in a minute.";
    case "auth":
      return "The AI key on this server was rejected — the app owner needs to update GROQ_API_KEY.";
    case "model":
      return "The AI model this app uses is no longer available — the app owner needs to update it.";
    case "timeout":
      return "The AI took too long to answer — try again.";
    case "unreadable":
      return "The AI's answer came back garbled — try again.";
    case "offline":
      return "Couldn't connect to the AI — check your connection and try again.";
  }
}
