import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

const diffColor = { easy: "#39FF14", medium: "#FFD700", hard: "#FF003C" };

export default function DSATracker({ onChange }) {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [platform, setPlatform] = useState("LeetCode");

  const load = async () => {
    const r = await api.get("/dsa");
    setItems(r.data);
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api.post("/dsa", { title: title.trim(), topic, difficulty, platform });
    setTitle("");
    setTopic("");
    load();
    onChange?.();
    toast.success(`+15 XP. Stand of Code intensifies.`);
  };

  const remove = async (id) => {
    await api.delete(`/dsa/${id}`);
    load();
    onChange?.();
  };

  return (
    <div
      data-testid="dsa-card"
      className="card-stand p-5 min-h-[420px] relative overflow-hidden"
    >
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1400&q=60')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="relative">
        <div className="flex items-end justify-between mb-4 flex-wrap gap-3">
          <div>
            <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
              // the_matrix :: dsa_log
            </div>
            <h2 className="font-display text-3xl uppercase leading-none mt-1">
              DSA <span className="neon-text-green">Matrix</span>
            </h2>
          </div>
          <div className="text-xs text-zinc-500">{items.length} solved</div>
        </div>

        <form onSubmit={add} className="grid grid-cols-1 md:grid-cols-12 gap-2 mb-4">
          <input
            data-testid="dsa-title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Problem name"
            className="md:col-span-4 bg-[#070707] border border-[#1f1f1f] px-3 py-2 text-sm focus:outline-none focus:border-[#39FF14]/60"
          />
          <input
            data-testid="dsa-topic-input"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="topic (DP, graph...)"
            className="md:col-span-3 bg-[#070707] border border-[#1f1f1f] px-3 py-2 text-sm focus:outline-none focus:border-[#39FF14]/60"
          />
          <select
            data-testid="dsa-difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="md:col-span-2 bg-[#070707] border border-[#1f1f1f] px-2 py-2 text-xs uppercase tracking-widest"
          >
            <option value="easy">EASY</option>
            <option value="medium">MEDIUM</option>
            <option value="hard">HARD</option>
          </select>
          <select
            data-testid="dsa-platform"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="md:col-span-2 bg-[#070707] border border-[#1f1f1f] px-2 py-2 text-xs uppercase tracking-widest"
          >
            <option>LeetCode</option>
            <option>Codeforces</option>
            <option>GFG</option>
            <option>HackerRank</option>
            <option>AtCoder</option>
          </select>
          <button
            data-testid="dsa-add-btn"
            className="track-btn md:col-span-1 bg-[#39FF14] text-black font-bold uppercase text-xs flex items-center justify-center"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        <div
          className="space-y-1 max-h-[260px] overflow-y-auto font-mono text-sm"
          data-testid="dsa-items"
        >
          {items.length === 0 && (
            <div className="text-zinc-600 text-xs py-8 text-center tracking-widest">
              {">"} awaiting input. solve something, anything.
            </div>
          )}
          {items.map((p) => (
            <div
              key={p.id}
              className="grid grid-cols-12 gap-2 items-center px-2 py-1.5 border border-transparent hover:border-[#39FF14]/30 hover:bg-[#0b0b0b]"
              data-testid={`dsa-item-${p.id}`}
            >
              <span className="col-span-5 truncate text-[#39FF14]">
                &gt; {p.title}
              </span>
              <span className="col-span-2 text-zinc-400 truncate">{p.topic || "-"}</span>
              <span
                className="col-span-1 text-[10px] uppercase tracking-widest"
                style={{ color: diffColor[p.difficulty] }}
              >
                {p.difficulty}
              </span>
              <span className="col-span-2 text-zinc-500 text-xs truncate">
                {p.platform}
              </span>
              <span className="col-span-1 text-zinc-600 text-[10px]">
                {p.solved_at?.slice(5, 10)}
              </span>
              <button
                onClick={() => remove(p.id)}
                className="col-span-1 justify-self-end text-zinc-600 hover:text-[#FF003C]"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
