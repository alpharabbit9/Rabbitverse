import { describe, expect, it } from "vitest";
import { aiErrorMessage, classifyAiError, retryAfterSeconds } from "./errors";

describe("classifyAiError", () => {
  it.each([
    [{ status: 429 }, "busy"],
    [{ status: 503 }, "busy"],
    [{ status: 401 }, "auth"],
    [{ status: 404 }, "model"],
    [{ status: 400 }, "unreadable"],
    [new SyntaxError("Unexpected end of JSON input"), "unreadable"],
    [new Error("Request timed out."), "timeout"],
    [new Error("getaddrinfo ENOTFOUND"), "offline"],
    [null, "offline"],
  ])("%o → %s", (error, kind) => {
    expect(classifyAiError(error)).toBe(kind);
  });
});

describe("retryAfterSeconds", () => {
  it("prefers the header", () => {
    expect(retryAfterSeconds({ headers: new Headers({ "retry-after": "16" }), message: "try again in 2s" })).toBe(16);
  });
  it("reads Groq's message when there is no header", () => {
    expect(retryAfterSeconds({ message: "Please try again in 15.704999999s." })).toBe(16);
    expect(retryAfterSeconds({ message: "Please try again in 2m3.5s." })).toBe(124);
  });
  it("is null when nobody said", () => {
    expect(retryAfterSeconds(new Error("nope"))).toBeNull();
  });
});

describe("aiErrorMessage", () => {
  it("tells the user how long to wait", () => {
    expect(aiErrorMessage("busy", 16)).toContain("16 seconds");
    expect(aiErrorMessage("busy", 600)).toContain("10 minutes");
  });
});
