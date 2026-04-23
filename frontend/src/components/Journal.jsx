import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const MOODS = [
  { key: "menacing", label: "MENACING", color: "#FF007F" },
  { key: "fired_up", label: "FIRED UP", color: "#39FF14" },
  { key: "cruisin", label: "CRUISIN'", color: "#FFD700" },
  { key: "tired", label: "DRAINED", color: "#a1a1aa" },
  { key: "neutral", label: "NEUTRAL", color: "#7c7c84" },
];

export default function Journal() {
  const [entries, setEntries] = useState([]);
  const [content, setContent] = useState("");
  const [mood, setMood] = useState("neutral");

  const load = async () => {
    const r = await api.get("/journal");
    setEntries(r.data);
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    await api.post("/journal", { content: content.trim(), mood });
    setContent("");
    load();
    toast.success("Log saved. Memory preserved across timelines.");
  };

  const remove = async (id) => {
    await api.delete(`/journal/${id}`);
    load();
  };

  const color = (k) => MOODS.find((m) => m.key === k)?.color || "#a1a1aa";
  const label = (k) => MOODS.find((m) => m.key === k)?.label || "NEUTRAL";

  return (
    <div
      data-testid="journal-card"
      className="card-stand p-5 min-h-[520px] flex flex-col"
    >
      <div className="mb-3">
        <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
          // timeline_log
        </div>
        <h2 className="font-display text-3xl uppercase leading-none mt-1">
          Journal<span className="neon-text-gold">.</span>
        </h2>
      </div>

      <form onSubmit={add} className="space-y-2 mb-4">
        <textarea
          data-testid="journal-content"
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What went down today? Wins, losses, stand battles..."
          className="w-full bg-[#070707] border border-[#1f1f1f] px-3 py-2 text-sm focus:outline-none focus:border-[#FFD700]/60 resize-none"
        />
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex flex-wrap gap-1">
            {MOODS.map((m) => (
              <button
                type="button"
                key={m.key}
                data-testid={`journal-mood-${m.key}`}
                onClick={() => setMood(m.key)}
                className="track-btn text-[10px] tracking-widest px-2 py-1 border"
                style={{
                  borderColor: mood === m.key ? m.color : "#1f1f1f",
                  color: mood === m.key ? m.color : "#a1a1aa",
                  background: mood === m.key ? m.color + "15" : "transparent",
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
          <button
            data-testid="journal-add-btn"
            className="track-btn ml-auto px-3 py-2 bg-[#FFD700] text-black font-bold text-xs uppercase tracking-widest flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Log
          </button>
        </div>
      </form>

      <div
        className="flex-1 overflow-y-auto space-y-2"
        data-testid="journal-items"
      >
        {entries.length === 0 && (
          <div className="text-zinc-600 text-xs py-6 text-center tracking-widest">
            no entries yet. drop the first log.
          </div>
        )}
        {entries.map((e) => (
          <div
            key={e.id}
            className="border border-[#181818] bg-[#080808] px-3 py-2 group"
            data-testid={`journal-item-${e.id}`}
          >
            <div className="flex items-center justify-between mb-1">
              <span
                className="text-[10px] tracking-widest uppercase"
                style={{ color: color(e.mood) }}
              >
                {label(e.mood)} · {e.date}
              </span>
              <button
                onClick={() => remove(e.id)}
                className="text-zinc-600 hover:text-[#FF003C] opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed">
              {e.content}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
