import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Trash2, Check } from "lucide-react";
import { toast } from "sonner";

const categories = [
  { key: "placement", label: "PLACEMENT", color: "#39FF14" },
  { key: "rizz", label: "RIZZ", color: "#FF007F" },
  { key: "health", label: "HEALTH", color: "#FFD700" },
  { key: "general", label: "GENERAL", color: "#a1a1aa" },
];

export default function TaskList({ onChange }) {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("placement");
  const today = new Date().toISOString().slice(0, 10);

  const load = async () => {
    const r = await api.get("/tasks", { params: { date_filter: today } });
    setTasks(r.data);
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const xp = category === "rizz" ? 20 : category === "placement" ? 15 : 10;
    await api.post("/tasks", { title: title.trim(), category, xp, date: today });
    setTitle("");
    load();
    onChange?.();
    toast.success("Mission logged. ゴゴゴ");
  };

  const toggle = async (t) => {
    await api.patch(`/tasks/${t.id}`, { completed: !t.completed });
    load();
    onChange?.();
    if (!t.completed) toast.success(`+${t.xp ?? 10} XP — task crushed.`);
  };

  const remove = async (id) => {
    await api.delete(`/tasks/${id}`);
    load();
    onChange?.();
  };

  const catColor = (key) =>
    categories.find((c) => c.key === key)?.color || "#a1a1aa";

  return (
    <div
      data-testid="task-list-card"
      className="card-stand p-5 h-full flex flex-col min-h-[420px]"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
            // today's_operation
          </div>
          <h2 className="font-display text-3xl uppercase leading-none mt-1">
            Daily <span className="neon-text-green">Missions</span>
          </h2>
        </div>
        <span className="text-xs text-zinc-500">
          {tasks.filter((t) => t.completed).length}/{tasks.length}
        </span>
      </div>

      <form onSubmit={add} className="flex flex-col sm:flex-row gap-2 mb-4">
        <input
          data-testid="task-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Solve 3 medium DP problems"
          className="flex-1 bg-[#070707] border border-[#1f1f1f] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#39FF14]/60"
        />
        <select
          data-testid="task-category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-[#070707] border border-[#1f1f1f] px-3 py-2 text-xs uppercase tracking-widest text-white focus:outline-none focus:border-[#39FF14]/60"
        >
          {categories.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
        <button
          data-testid="task-add-btn"
          type="submit"
          className="track-btn glitch flex items-center justify-center gap-1 px-4 py-2 bg-[#39FF14] text-black font-bold uppercase tracking-widest text-xs"
        >
          <Plus className="w-4 h-4" /> Add
        </button>
      </form>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1" data-testid="task-items">
        {tasks.length === 0 && (
          <div className="text-zinc-600 text-sm py-10 text-center tracking-widest">
            no missions. add one to begin the grind.
          </div>
        )}
        {tasks.map((t) => (
          <div
            key={t.id}
            data-testid={`task-item-${t.id}`}
            className="flex items-center gap-3 border border-[#181818] bg-[#080808] px-3 py-2 hover:border-[#39FF14]/40 transition"
          >
            <button
              onClick={() => toggle(t)}
              data-testid={`task-toggle-${t.id}`}
              className={`track-btn w-5 h-5 grid place-items-center border ${
                t.completed
                  ? "bg-[#39FF14] border-[#39FF14]"
                  : "border-zinc-600"
              }`}
            >
              {t.completed && <Check className="w-3 h-3 text-black" />}
            </button>
            <span
              className={`flex-1 text-sm ${
                t.completed ? "line-through text-zinc-500" : "text-white"
              }`}
            >
              {t.title}
            </span>
            <span
              className="text-[9px] tracking-[0.2em] uppercase px-1.5 py-0.5 border"
              style={{ color: catColor(t.category), borderColor: catColor(t.category) + "66" }}
            >
              {t.category}
            </span>
            <span className="text-[10px] text-zinc-500">+{t.xp}xp</span>
            <button
              onClick={() => remove(t.id)}
              data-testid={`task-delete-${t.id}`}
              className="text-zinc-600 hover:text-[#FF003C]"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
