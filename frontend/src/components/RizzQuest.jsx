import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Heart, Plus, Trash2, Check } from "lucide-react";
import { toast } from "sonner";

const RANKS = ["D", "C", "B", "A", "S"];
const rankColor = {
  D: "#a1a1aa",
  C: "#39FF14",
  B: "#FFD700",
  A: "#FF007F",
  S: "#FF003C",
};
const rankXp = { D: 15, C: 25, B: 40, A: 60, S: 100 };

export default function RizzQuest({ onChange }) {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [rank, setRank] = useState("D");

  const load = async () => {
    const r = await api.get("/rizz");
    setItems(r.data);
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api.post("/rizz", {
      title: title.trim(),
      description: desc,
      difficulty: rank,
      xp: rankXp[rank],
    });
    setTitle("");
    setDesc("");
    load();
    onChange?.();
    toast(`Side quest accepted. Menacing aura detected.`);
  };

  const complete = async (q) => {
    await api.post(`/rizz/${q.id}/complete`);
    load();
    onChange?.();
    toast.success(`+${q.xp} XP — Yare yare daze, smooth operator.`);
  };

  const remove = async (id) => {
    await api.delete(`/rizz/${id}`);
    load();
    onChange?.();
  };

  return (
    <div
      data-testid="rizz-card"
      className="card-stand p-5 min-h-[420px] relative overflow-hidden"
    >
      <div className="flex items-end justify-between mb-4 flex-wrap gap-2">
        <div>
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
            // side_quest
          </div>
          <h2 className="font-display text-3xl uppercase leading-none mt-1 flex items-center gap-2">
            <Heart className="w-6 h-6 text-[#FF007F]" fill="#FF007F" />
            <span className="neon-text-magenta">Rizz Quest</span>
          </h2>
        </div>
        <div className="text-xs text-zinc-500">
          {items.filter((x) => x.completed).length}/{items.length} complete
        </div>
      </div>

      <form onSubmit={add} className="space-y-2 mb-4">
        <input
          data-testid="rizz-title-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Quest: Start convo with crush"
          className="w-full bg-[#070707] border border-[#1f1f1f] px-3 py-2 text-sm focus:outline-none focus:border-[#FF007F]/60"
        />
        <div className="flex gap-2">
          <input
            data-testid="rizz-desc-input"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="description (optional)"
            className="flex-1 bg-[#070707] border border-[#1f1f1f] px-3 py-2 text-xs focus:outline-none focus:border-[#FF007F]/60"
          />
          <div className="flex border border-[#1f1f1f]">
            {RANKS.map((r) => (
              <button
                type="button"
                key={r}
                data-testid={`rizz-rank-${r}`}
                onClick={() => setRank(r)}
                className="track-btn w-8 text-xs font-bold font-display"
                style={{
                  background: rank === r ? rankColor[r] : "transparent",
                  color: rank === r ? "#000" : rankColor[r],
                }}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            data-testid="rizz-add-btn"
            className="track-btn px-3 bg-[#FF007F] text-black font-bold"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </form>

      <div className="space-y-2 max-h-[260px] overflow-y-auto" data-testid="rizz-items">
        {items.length === 0 && (
          <div className="text-zinc-600 text-xs py-8 text-center tracking-widest">
            no quests yet. approach the objective.
          </div>
        )}
        {items.map((q) => (
          <div
            key={q.id}
            className={`flex items-start gap-2 border px-3 py-2 ${
              q.completed
                ? "border-[#1a1a1a] bg-[#0a0a0a] opacity-60"
                : "border-[#242424] bg-[#0b0b0b] hover:border-[#FF007F]/50"
            }`}
            data-testid={`rizz-item-${q.id}`}
          >
            <div
              className="w-8 h-8 grid place-items-center font-display text-sm"
              style={{
                background: rankColor[q.difficulty] + "22",
                color: rankColor[q.difficulty],
                border: `1px solid ${rankColor[q.difficulty]}`,
              }}
            >
              {q.difficulty}
            </div>
            <div className="flex-1">
              <div className={`text-sm ${q.completed ? "line-through text-zinc-500" : ""}`}>
                {q.title}
              </div>
              {q.description && (
                <div className="text-[11px] text-zinc-500 mt-0.5">{q.description}</div>
              )}
              <div className="text-[10px] text-zinc-600 mt-0.5">+{q.xp}xp</div>
            </div>
            {!q.completed && (
              <button
                onClick={() => complete(q)}
                data-testid={`rizz-complete-${q.id}`}
                className="track-btn w-7 h-7 grid place-items-center border border-[#FF007F] text-[#FF007F] hover:bg-[#FF007F] hover:text-black"
              >
                <Check className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => remove(q.id)}
              className="text-zinc-600 hover:text-[#FF003C]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
