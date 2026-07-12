import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/auth/api";
import { getAIProvider } from "@/lib/integrations/ai-provider";
import { buildChatGroundingData } from "@/lib/ai/context-builder";
import { getPortfolioSummary } from "@/lib/portfolio-summary";
import { rateLimiter, clientIpFrom } from "@/lib/rate-limit";

const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60_000;

const requestSchema = z.object({
  message: z.string().min(1).max(2000),
  history: z
    .array(z.object({ role: z.enum(["user", "model"]), text: z.string().max(4000) }))
    .max(20)
    .default([]),
});

/** Boss AI Chat: publicly usable for general market questions; portfolio
 * questions only get real portfolio grounding when the caller is signed in.
 * Never fabricates data — grounding text is built exclusively from live
 * fetches and the caller's real portfolio (lib/ai/context-builder.ts). */
export async function POST(request: Request) {
  const user = await getApiUser();
  const rateLimitKey = user ? `user:${user.id}` : `ip:${clientIpFrom(request)}`;
  const { allowed } = rateLimiter.check(rateLimitKey, RATE_LIMIT, RATE_WINDOW_MS);
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Please wait a minute before trying again." }, { status: 429 });
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid chat request." }, { status: 400 });

  const { message, history } = parsed.data;

  const portfolio = user ? await getPortfolioSummary(user.id).catch(() => null) : null;
  const groundingData = await buildChatGroundingData(message, portfolio);

  const reply = await getAIProvider().chat({ message, history, groundingData });

  return NextResponse.json(reply);
}
