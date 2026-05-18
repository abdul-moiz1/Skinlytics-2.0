import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, MessageCircle, Send, X } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

const STARTER_MESSAGES: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Hi, I am your Skinlytics assistant. I can help with scans, quiz results, recommendations, blog guidance, and how to use the app.",
  },
];

const QUICK_PROMPTS = [
  "How do I get a better scan?",
  "What does confidence mean?",
  "How do recommendations work?",
];

export function SkinlyticsChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(STARTER_MESSAGES);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
      window.setTimeout(() => inputRef.current?.focus(), 80);
    }
  }, [messages, open]);

  async function sendMessage(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: clean },
    ];
    setMessages(nextMessages);
    setInput("");
    setSending(true);

    try {
      const history = nextMessages.slice(-10, -1);
      const response = await api.post<{ reply: string }>("/chat/message", {
        message: clean,
        history,
      });
      setMessages((current) => [
        ...current,
        { role: "assistant", content: response.data.reply },
      ]);
    } catch (err) {
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: errorMessage(
            err,
            "I could not reach the chatbot service right now.",
          ),
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void sendMessage(input);
  }

  return (
    <>
      <button
        type="button"
        aria-label={open ? "Close Skinlytics assistant" : "Open Skinlytics assistant"}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "fixed bottom-5 right-5 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-forest text-white shadow-xl shadow-forest/20 transition hover:bg-forest-dark focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
          open && "bg-forest-dark",
        )}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>

      {open && (
        <section
          aria-label="Skinlytics chatbot"
          className="fixed inset-x-3 bottom-24 z-50 flex max-h-[78vh] flex-col overflow-hidden rounded-xl border border-border bg-white shadow-2xl shadow-foreground/15 sm:inset-x-auto sm:right-5 sm:w-[390px]"
        >
          <header className="flex items-center gap-3 border-b border-border bg-warm-white px-4 py-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sage/10 text-sage-dark">
              <Bot className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-sans text-sm font-bold">Skinlytics Assistant</h2>
              <p className="text-xs text-muted-foreground">
                App help and skincare education
              </p>
            </div>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={cn(
                  "flex",
                  message.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed",
                    message.role === "user"
                      ? "bg-sage text-white"
                      : "bg-beige/70 text-foreground",
                  )}
                >
                  {message.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl bg-beige/70 px-3 py-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Thinking
                </div>
              </div>
            )}
          </div>

          {messages.length === STARTER_MESSAGES.length && (
            <div className="flex gap-2 overflow-x-auto border-t border-border px-4 py-3">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="shrink-0 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-medium text-foreground hover:bg-beige"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex gap-2 border-t border-border p-3">
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              placeholder="Ask about Skinlytics..."
              className="min-w-0 flex-1 rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sage text-white hover:bg-forest disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
