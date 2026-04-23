import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Flame, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function HabitTracker({ onChange }) {
  const [habits, setHabits] = useState([]);
  const [name, setName] = useState("");

  const load = async () => {
    const r = await api.get("/habits");
    setHabits(r.data);
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.post("/habits", { name: name.trim() });
    setName("");
    load();
  };

  const toggle = async (h) => {
    const r = await api.post(`/habits/${h.id}/toggle`);
    load();
    onChange?.();
    if (r.data.completed_today) toast.success(`${h.name} — streak ${r.data.streak}🔥`);
  };

  const remove = async (id) => {
    await api.delete(`/habits/${id}`);
    load();
    onChange?.();
  };

  return (
    <div
      data-testid="habit-card"
      className="card-stand p-5 h-full min-h-[420px] flex flex-col"
    >
      <div className="mb-4">
        <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
          // daily_rituals
        </div>
        <h2 className="font-display text-3xl uppercase leading-none mt-1">
          <span className="neon-text-gold">Habits</span>
        </h2>
      </div>

      <form onSubmit={add} className="flex gap-2 mb-4">
        <input
          data-testid="habit-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="gym / read / sleep 23h"
          className="flex-1 bg-[#070707] border border-[#1f1f1f] px-3 py-2 text-sm focus:outline-none focus:border-[#FFD700]/60"
        />
        <button
          data-testid="habit-add-btn"
          className="track-btn px-3 bg-[#FFD700] text-black font-bold"
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>

      <div className="flex-1 space-y-2 overflow-y-auto" data-testid="habit-items">
        {habits.length === 0 && (
          <div className="text-zinc-600 text-xs py-6 text-center tracking-widest">
            no rituals. build one.
          </div>
        )}
        {habits.map((h) => (
          <div
            key={h.id}
            className="flex items-center gap-2 border border-[#181818] bg-[#080808] px-3 py-2 hover:border-[#FFD700]/40"
            data-testid={`habit-item-${h.id}`}
          >
            <button
              onClick={() => toggle(h)}
              data-testid={`habit-toggle-${h.id}`}
              className={`track-btn w-5 h-5 grid place-items-center border ${
                h.completed_today
                  ? "bg-[#FFD700] border-[#FFD700]"
                  : "border-zinc-600"
              }`}
            />
            <span className="flex-1 text-sm truncate">{h.name}</span>
            <span className="flex items-center gap-1 text-xs text-[#FF7A00]">
              <Flame className="w-3.5 h-3.5" />
              {h.streak}
            </span>
            <button
              onClick={() => remove(h.id)}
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
