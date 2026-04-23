import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Archive, Undo2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { categoryColor } from "./EpochSidebar";

export default function BacklogPanel({ onChange, tick }) {
  const [items, setItems] = useState([]);

  const load = async () => {
    const r = await api.get("/backlog");
    setItems(r.data);
  };
  useEffect(() => {
    load();
  }, [tick]);

  const restore = async (id) => {
    await api.post(`/blocks/${id}/restore`);
    toast.success("Restored to today.");
    load();
    onChange?.();
  };

  const remove = async (id) => {
    await api.delete(`/blocks/${id}`);
    load();
    onChange?.();
  };

  const rolloverYesterday = async () => {
    const r = await api.post("/blocks/rollover");
    if (r.data.moved_to_backlog) toast(`Rolled ${r.data.moved_to_backlog} blocks.`);
    load();
    onChange?.();
  };

  return (
    <div className="card-stand p-4" data-testid="backlog-card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Archive className="w-4 h-4 text-[#FFD700]" />
          <div className="font-display text-xl uppercase leading-none neon-text-gold">
            Backlog
          </div>
        </div>
        <button
          data-testid="rollover-btn"
          onClick={rolloverYesterday}
          className="track-btn text-[9px] tracking-widest uppercase px-2 py-1 border border-[#1f1f1f] text-zinc-400 hover:text-white hover:border-zinc-500"
        >
          Roll over
        </button>
      </div>
      {items.length === 0 && (
        <div className="text-[11px] text-zinc-600 py-3 text-center tracking-widest">
          nothing deferred. clean slate.
        </div>
      )}
      <div className="space-y-2 max-h-[260px] overflow-y-auto" data-testid="backlog-items">
        {items.map((b) => {
          const color = categoryColor(b.category);
          return (
            <div
              key={b.id}
              data-testid={`backlog-item-${b.id}`}
              className="border border-[#181818] bg-[#080808] p-2 group"
              style={{ borderLeft: `2px solid ${color}` }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div
                    className="text-[9px] tracking-[0.25em] uppercase"
                    style={{ color }}
                  >
                    {b.category} · {b.date}
                  </div>
                  <div className="text-xs text-white truncate mt-0.5">
                    {b.title}
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                  <button
                    onClick={() => restore(b.id)}
                    data-testid={`restore-${b.id}`}
                    className="track-btn w-6 h-6 grid place-items-center border border-[#1f1f1f] text-[#39FF14] hover:border-[#39FF14]"
                    title="restore"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => remove(b.id)}
                    className="text-zinc-600 hover:text-[#FF003C]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
