import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Plus, Check, Trash2 } from "lucide-react";

export default function QuickTasks() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");

  const load = async () => {
    const r = await api.get("/tasks");
    setTasks(
      r.data
        .filter((t) => t.category === "general" || !t.completed)
        .slice(0, 20)
    );
  };
  useEffect(() => {
    load();
  }, []);

  const add = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    await api.post("/tasks", { title: title.trim(), category: "general", xp: 5 });
    setTitle("");
    load();
  };
  const toggle = async (t) => {
    await api.patch(`/tasks/${t.id}`, { completed: !t.completed });
    load();
  };
  const remove = async (id) => {
    await api.delete(`/tasks/${id}`);
    load();
  };

  return (
    <div className="card-stand p-4" data-testid="quick-tasks-card">
      <div className="font-display text-xl uppercase leading-none mb-3">
        <span className="text-white">Quick</span>{" "}
        <span className="neon-text-green">Tasks</span>
      </div>
      <form onSubmit={add} className="flex gap-2 mb-3">
        <input
          data-testid="quick-task-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="non-timed task..."
          className="flex-1 bg-[#070707] border border-[#1f1f1f] px-2 py-1.5 text-xs"
        />
        <button
          data-testid="quick-task-add"
          className="track-btn px-2 bg-[#39FF14] text-black font-bold"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </form>
      <div className="space-y-1 max-h-[200px] overflow-y-auto">
        {tasks.length === 0 && (
          <div className="text-[11px] text-zinc-600 py-2 text-center">no quick tasks.</div>
        )}
        {tasks.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-2 border border-[#181818] bg-[#080808] px-2 py-1.5 group"
          >
            <button
              onClick={() => toggle(t)}
              className={`w-4 h-4 grid place-items-center border ${
                t.completed ? "bg-[#39FF14] border-[#39FF14]" : "border-zinc-600"
              }`}
            >
              {t.completed && <Check className="w-3 h-3 text-black" />}
            </button>
            <span
              className={`flex-1 text-xs truncate ${
                t.completed ? "line-through text-zinc-500" : "text-white"
              }`}
            >
              {t.title}
            </span>
            <button
              onClick={() => remove(t.id)}
              className="text-zinc-600 hover:text-[#FF003C] opacity-0 group-hover:opacity-100"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
