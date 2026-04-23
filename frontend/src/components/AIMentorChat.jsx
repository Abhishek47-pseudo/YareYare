import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Send, Sparkles, Trash2 } from "lucide-react";

const SUGGESTIONS = [
  "Roast my plan for today",
  "How do I actually crack a FAANG SDE role?",
  "Give me rizz advice for approaching someone",
  "I'm burnt out. Talk me back.",
];

export default function AIMentorChat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  const load = async () => {
    const r = await api.get("/chat/history");
    setMessages(r.data);
  };
  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const send = async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || loading) return;
    setInput("");
    setMessages((m) => [
      ...m,
      { id: "tmp-" + Date.now(), role: "user", content: msg },
    ]);
    setLoading(true);
    try {
      const r = await api.post("/chat", { message: msg });
      setMessages((m) => [...m, r.data]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          id: "err-" + Date.now(),
          role: "assistant",
          content: "⚡ Stand connection lost. Try again in a moment.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clear = async () => {
    await api.delete("/chat/history");
    setMessages([]);
  };

  return (
    <div
      data-testid="chat-card"
      className="card-stand p-5 min-h-[520px] flex flex-col relative"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className="w-11 h-11 rounded-full overflow-hidden border border-[#FF007F] float-slow"
            style={{ boxShadow: "0 0 18px rgba(255,0,127,0.45)" }}
          >
            <img
              src="https://images.unsplash.com/photo-1764264136136-15e4f9cd46f8?auto=format&fit=crop&w=200&q=60"
              alt="Stand avatar"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
              // personal_stand
            </div>
            <h2 className="font-display text-2xl uppercase leading-none mt-0.5">
              <span className="neon-text-magenta">MENTOR</span>{" "}
              <span className="text-white">NO. 1</span>
            </h2>
          </div>
        </div>
        <button
          data-testid="chat-clear-btn"
          onClick={clear}
          className="text-zinc-600 hover:text-[#FF003C] text-xs flex items-center gap-1"
        >
          <Trash2 className="w-3.5 h-3.5" /> wipe
        </button>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-3 pr-1 mb-3 min-h-[280px] max-h-[420px]"
        data-testid="chat-messages"
      >
        {messages.length === 0 && (
          <div className="text-center text-zinc-500 text-sm py-6 space-y-4">
            <Sparkles className="w-6 h-6 mx-auto text-[#FF007F]" />
            <div className="tracking-widest uppercase text-xs">
              Summon your Stand. Ask anything.
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="track-btn text-xs px-3 py-1.5 border border-[#1f1f1f] hover:border-[#FF007F]/60 hover:text-white text-zinc-400"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            data-testid={`chat-msg-${m.role}`}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] px-3 py-2 text-sm whitespace-pre-wrap leading-relaxed ${
                m.role === "user"
                  ? "border border-[#39FF14]/50 bg-[#0a130a] text-[#d8ffd0]"
                  : "border border-[#FF007F]/40 bg-[#140a10] text-white"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start" data-testid="chat-loading">
            <div className="px-3 py-2 text-sm border border-[#FF007F]/40 bg-[#140a10]">
              <span className="inline-flex gap-1">
                <span className="w-1.5 h-1.5 bg-[#FF007F] animate-bounce" />
                <span
                  className="w-1.5 h-1.5 bg-[#FF007F] animate-bounce"
                  style={{ animationDelay: "120ms" }}
                />
                <span
                  className="w-1.5 h-1.5 bg-[#FF007F] animate-bounce"
                  style={{ animationDelay: "240ms" }}
                />
              </span>
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex gap-2"
      >
        <input
          data-testid="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Speak to your Stand..."
          className="flex-1 bg-[#070707] border border-[#1f1f1f] px-3 py-2.5 text-sm focus:outline-none focus:border-[#FF007F]/60"
        />
        <button
          data-testid="chat-send-btn"
          type="submit"
          disabled={loading}
          className="track-btn px-4 bg-[#FF007F] text-black font-bold uppercase tracking-widest text-xs flex items-center gap-1 disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
