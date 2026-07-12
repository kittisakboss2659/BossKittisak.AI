import { describe, expect, it } from "vitest";
import { Type } from "@google/genai";
import { GEMINI_ASSET_SCHEMA, GEMINI_PORTFOLIO_SCHEMA, GEMINI_CHAT_SCHEMA } from "@/lib/integrations/ai-provider";

// Regression test for a real production bug: Gemini's structured-output
// `responseSchema` requires `type` fields to use the SDK's `Type` enum
// ("OBJECT", "STRING", ...), not lowercase JSON-Schema-style strings
// ("object", "string"). A mismatch here is silently accepted by TypeScript
// if the schema is loosely typed, but Gemini's API rejects the entire
// request with a 400 on every call — which is exactly what broke AI Chat
// and every AI narrative in production despite a valid API key.

function collectTypeValues(schema: unknown, out: string[] = []): string[] {
  if (schema && typeof schema === "object") {
    const obj = schema as Record<string, unknown>;
    if (typeof obj.type === "string") out.push(obj.type);
    if (obj.properties && typeof obj.properties === "object") {
      for (const value of Object.values(obj.properties as Record<string, unknown>)) collectTypeValues(value, out);
    }
    if (obj.items) collectTypeValues(obj.items, out);
  }
  return out;
}

const VALID_TYPE_VALUES = new Set<string>(Object.values(Type));

describe("Gemini responseSchema type casing", () => {
  it.each([
    ["GEMINI_ASSET_SCHEMA", GEMINI_ASSET_SCHEMA],
    ["GEMINI_PORTFOLIO_SCHEMA", GEMINI_PORTFOLIO_SCHEMA],
    ["GEMINI_CHAT_SCHEMA", GEMINI_CHAT_SCHEMA],
  ])("every type value in %s is a valid SDK Type enum member, not a lowercase string", (_name, schema) => {
    const typeValues = collectTypeValues(schema);
    expect(typeValues.length).toBeGreaterThan(0);
    for (const value of typeValues) {
      expect(VALID_TYPE_VALUES.has(value)).toBe(true);
      // The exact regression this guards: lowercase JSON-Schema-style
      // strings look plausible but are not valid Type enum members.
      expect(value).not.toBe(value.toLowerCase());
    }
  });

  it("GEMINI_ASSET_SCHEMA's top-level type is OBJECT and lists every required field", () => {
    expect(GEMINI_ASSET_SCHEMA.type).toBe(Type.OBJECT);
    expect(GEMINI_ASSET_SCHEMA.required).toEqual(
      expect.arrayContaining(["summary", "bullCase", "bearCase", "risks", "catalysts", "recommendation", "confidence", "reasoning"]),
    );
  });
});
