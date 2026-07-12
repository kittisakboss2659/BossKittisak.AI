"use client";

import { useRef, useState } from "react";
import { Send } from "lucide-react";
import { useTranslation } from "@/components/i18n/translation-provider";
import { PageToolbar } from "@/components/navigation/page-toolbar";

type ChatTurn = { role: "user" | "model"; text: string };

export function AIChatPage() {
  const { t } = useTranslation();
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiAvailable, setAiAvailable] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  async function sendMessage() {
    const message = input.trim();
    if (!message || sending) return;

    const history = turns.slice(-10);
    setTurns((prev) => [...prev, { role: "user", text: message }]);
    setInput("");
    setSending(true);
    setError(null);

    try {
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history }),
      });
      const payload = (await response.json()) as { text?: string; available?: boolean; error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Chat request failed.");

      setAiAvailable(payload.available !== false);
      setTurns((prev) => [...prev, { role: "model", text: payload.text ?? "" }]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Chat request failed.");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-50" />

      <div className="relative mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="space-y-6">
          <PageToolbar items={[{ label: t("nav.dashboard"), href: "/dashboard" }, { label: t("aiChat.title"), href: "/ai-chat" }]} />
          <div>
            <h1 className="text-2xl font-bold text-white">{t("aiChat.title")}</h1>
            <p className="mt-2 text-sm text-zinc-400">{t("aiChat.subtitle")}</p>
          </div>

          {!aiAvailable && (
            <div role="status" className="glass-card border border-amber-500/20 p-4 text-sm text-amber-200">
              {t("aiChat.unavailable")}
            </div>
          )}

          <div className="glass-card flex min-h-[50vh] flex-col p-6">
            <div className="flex-1 space-y-4 overflow-y-auto" aria-live="polite">
              {turns.length === 0 && <p className="text-sm text-zinc-500">{t("aiChat.empty")}</p>}
              {turns.map((turn, index) => (
                <div key={index} className={turn.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div
                    className={
                      turn.role === "user"
                        ? "max-w-[80%] rounded-2xl bg-gradient-to-r from-neon-pink to-neon-blue px-4 py-3 text-sm text-white"
                        : "max-w-[80%] rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-zinc-200"
                    }
                  >
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-zinc-400">{turn.role === "user" ? t("aiChat.you") : t("aiChat.title")}</p>
                    <p className="whitespace-pre-wrap leading-6">{turn.text}</p>
                  </div>
                </div>
              ))}
              {sending && <p className="text-sm text-zinc-500">{t("aiChat.sending")}</p>}
            </div>

            {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}

            <form
              className="mt-5 flex items-center gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage();
              }}
            >
              <label htmlFor="ai-chat-input" className="sr-only">{t("aiChat.placeholder")}</label>
              <input
                id="ai-chat-input"
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={t("aiChat.placeholder")}
                disabled={sending}
                className="flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-neon-blue focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-neon-pink to-neon-blue px-5 py-3 text-sm font-semibold text-white shadow-neon-pink transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {sending ? t("aiChat.sending") : t("aiChat.send")}
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          <p className="text-xs leading-5 text-zinc-500">{t("aiChat.disclaimer")}</p>
        </div>
      </div>
    </div>
  );
}
