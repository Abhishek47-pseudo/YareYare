import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Star, Save } from "lucide-react";
import { toast } from "sonner";

export default function ReflectionPanel({ date, epoch, onChange }) {
  const [data, setData] = useState({
    rating: 3,
    wins: "",
    losses: "",
    confusions: "",
    notes: "",
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!date) return;
    (async () => {
      const r = await api.get(`/reflection/${date}`);
      if (r.data && r.data.date) {
        setData({
          rating: r.data.rating ?? 3,
          wins: r.data.wins ?? "",
          losses: r.data.losses ?? "",
          confusions: r.data.confusions ?? "",
          notes: r.data.notes ?? "",
        });
        setSaved(true);
      }
    })();
  }, [date]);

  const save = async (e) => {
    e?.preventDefault();
    await api.post("/reflection", data);
    setSaved(true);
    toast.success("End-of-day logged. Incomplete blocks → backlog.");
    onChange?.();
  };

  return (
    <div className="card-stand p-4" data-testid="reflection-card">
      <div className="flex items-center justify-between mb-3">
        <div className="font-display text-xl uppercase leading-none">
          <span className="text-white">End</span>{" "}
          <span className="neon-text-magenta">of Day</span>
        </div>
        {saved && (
          <span className="text-[9px] tracking-widest uppercase text-[#39FF14]">
            logged
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 mb-3" data-testid="rating-stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            data-testid={`rating-${n}`}
            type="button"
            onClick={() => setData({ ...data, rating: n })}
            className="track-btn p-0.5"
          >
            <Star
              className={`w-5 h-5 ${
                n <= data.rating ? "fill-[#FFD700] text-[#FFD700]" : "text-zinc-700"
              }`}
            />
          </button>
        ))}
      </div>

      <form onSubmit={save} className="space-y-2">
        <textarea
          rows={2}
          placeholder="3 wins..."
          value={data.wins}
          onChange={(e) => setData({ ...data, wins: e.target.value })}
          className="w-full bg-[#070707] border border-[#1f1f1f] px-2 py-1.5 text-xs resize-none"
          data-testid="refl-wins"
        />
        <textarea
          rows={2}
          placeholder="1 confusion / blocker..."
          value={data.confusions}
          onChange={(e) => setData({ ...data, confusions: e.target.value })}
          className="w-full bg-[#070707] border border-[#1f1f1f] px-2 py-1.5 text-xs resize-none"
          data-testid="refl-confusions"
        />
        <textarea
          rows={2}
          placeholder="misses / what to carry..."
          value={data.losses}
          onChange={(e) => setData({ ...data, losses: e.target.value })}
          className="w-full bg-[#070707] border border-[#1f1f1f] px-2 py-1.5 text-xs resize-none"
          data-testid="refl-losses"
        />
        <button
          type="submit"
          data-testid="refl-save"
          className="w-full track-btn py-2 bg-[#FF007F] text-black font-bold uppercase text-xs tracking-widest flex items-center justify-center gap-2"
        >
          <Save className="w-3.5 h-3.5" /> Log & Rollover
        </button>
      </form>
    </div>
  );
}
