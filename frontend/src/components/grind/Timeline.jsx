import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Check, Trash2, Plus, Archive } from "lucide-react";
import { toast } from "sonner";
import { categoryColor } from "./EpochSidebar";

const PIXELS_PER_MIN = 1.4; // → 2016 px total for 24h
const SNAP_MIN = 15;

const CATEGORIES = [
  "Core CS",
  "AI/ML",
  "DSA",
  "Project",
  "Review",
  "Mock",
  "System Design",
  "Portfolio",
  "Aptitude",
  "Data",
  "Planning",
  "general",
];

export default function Timeline({ blocks, date, onChange, setBlocks }) {
  const containerRef = useRef(null);
  const [nowMin, setNowMin] = useState(getIstMinutes());
  const [editing, setEditing] = useState(null); // block id being edited
  const [adding, setAdding] = useState(false);
  const [newBlock, setNewBlock] = useState({
    title: "",
    category: "Core CS",
    start_min: 9 * 60,
    end_min: 10 * 60,
  });

  useEffect(() => {
    const id = setInterval(() => setNowMin(getIstMinutes()), 30000);
    return () => clearInterval(id);
  }, []);

  // auto-scroll to current time on mount
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const y = Math.max(0, (nowMin - 60) * PIXELS_PER_MIN);
    el.scrollTo({ top: y, behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const totalHeight = 24 * 60 * PIXELS_PER_MIN;

  // === Drag/resize logic ===
  const startDrag = (e, block, mode) => {
    e.preventDefault();
    e.stopPropagation();
    const container = containerRef.current;
    const startY = e.clientY;
    const origStart = block.start_min;
    const origEnd = block.end_min;
    const scrollStart = container.scrollTop;

    const onMove = (ev) => {
      const deltaY = ev.clientY - startY + (container.scrollTop - scrollStart);
      const deltaMin = Math.round(deltaY / PIXELS_PER_MIN / SNAP_MIN) * SNAP_MIN;
      let newStart = origStart;
      let newEnd = origEnd;
      if (mode === "move") {
        newStart = clamp(origStart + deltaMin, 0, 24 * 60 - 15);
        const dur = origEnd - origStart;
        newEnd = Math.min(newStart + dur, 24 * 60);
        if (newEnd >= 24 * 60) {
          newEnd = 24 * 60 - 1;
          newStart = newEnd - dur;
        }
      } else if (mode === "resize") {
        newEnd = clamp(origEnd + deltaMin, origStart + 15, 24 * 60 - 1);
      }
      setBlocks((prev) =>
        prev.map((b) =>
          b.id === block.id ? { ...b, start_min: newStart, end_min: newEnd } : b
        )
      );
    };
    const onUp = async () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      const latest = await new Promise((res) => {
        setBlocks((prev) => {
          const b = prev.find((x) => x.id === block.id);
          res(b);
          return prev;
        });
      });
      try {
        await api.patch(`/blocks/${block.id}`, {
          start_min: latest.start_min,
          end_min: latest.end_min,
        });
      } catch {
        toast.error("Failed to save block position.");
        onChange?.();
      }
    };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  const toggleComplete = async (block) => {
    const wasDone = block.completed;
    await api.patch(`/blocks/${block.id}`, { completed: !wasDone });
    if (!wasDone) {
      const mins = block.end_min - block.start_min;
      toast.success(`+${block.xp ?? 20} XP · ${mins}m focused.`);
    }
    onChange?.();
  };

  const deleteBlock = async (id) => {
    await api.delete(`/blocks/${id}`);
    onChange?.();
  };

  const deferBlock = async (id) => {
    await api.post(`/blocks/${id}/defer`);
    toast("Moved to backlog.");
    onChange?.();
  };

  const createBlock = async (e) => {
    e.preventDefault();
    if (!newBlock.title.trim() || newBlock.end_min <= newBlock.start_min) return;
    await api.post("/blocks", { ...newBlock, date });
    setAdding(false);
    setNewBlock({
      title: "",
      category: "Core CS",
      start_min: 9 * 60,
      end_min: 10 * 60,
    });
    onChange?.();
  };

  return (
    <div className="card-stand p-0 relative min-h-[600px]" data-testid="timeline-card">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#181818] sticky top-0 z-10 bg-[#0a0a0a]/90 backdrop-blur">
        <div>
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
            // 24h_timeline
          </div>
          <div className="font-display text-2xl uppercase leading-none mt-0.5">
            <span className="neon-text-green">Today</span> · {date}
          </div>
        </div>
        <button
          data-testid="add-block-btn"
          onClick={() => setAdding((v) => !v)}
          className="track-btn px-3 py-2 bg-[#39FF14] text-black font-bold uppercase text-xs tracking-widest flex items-center gap-1"
        >
          <Plus className="w-4 h-4" /> Block
        </button>
      </div>

      {adding && (
        <form
          onSubmit={createBlock}
          className="px-5 py-3 border-b border-[#181818] bg-[#070707] grid grid-cols-2 gap-2"
          data-testid="block-form"
        >
          <input
            value={newBlock.title}
            onChange={(e) => setNewBlock({ ...newBlock, title: e.target.value })}
            placeholder="block title"
            className="col-span-2 bg-[#050505] border border-[#1f1f1f] px-2 py-1.5 text-sm"
            data-testid="block-title-input"
          />
          <select
            value={newBlock.category}
            onChange={(e) => setNewBlock({ ...newBlock, category: e.target.value })}
            className="bg-[#050505] border border-[#1f1f1f] px-2 py-1.5 text-xs uppercase tracking-widest"
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="time"
              value={minToTimeStr(newBlock.start_min)}
              onChange={(e) =>
                setNewBlock({ ...newBlock, start_min: timeStrToMin(e.target.value) })
              }
              className="flex-1 bg-[#050505] border border-[#1f1f1f] px-2 py-1.5 text-xs"
            />
            <input
              type="time"
              value={minToTimeStr(newBlock.end_min)}
              onChange={(e) =>
                setNewBlock({ ...newBlock, end_min: timeStrToMin(e.target.value) })
              }
              className="flex-1 bg-[#050505] border border-[#1f1f1f] px-2 py-1.5 text-xs"
            />
          </div>
          <button
            className="col-span-2 track-btn py-2 bg-[#39FF14] text-black font-bold uppercase text-xs tracking-widest"
            data-testid="block-create-submit"
          >
            Create Block
          </button>
        </form>
      )}

      <div
        ref={containerRef}
        className="relative overflow-y-auto"
        style={{ height: "calc(100vh - 220px)", minHeight: 520 }}
        data-testid="timeline-scroll"
      >
        <div
          className="relative"
          style={{ height: totalHeight }}
        >
          {/* Hour grid */}
          {Array.from({ length: 24 }).map((_, h) => (
            <div
              key={h}
              className="absolute left-0 right-0 border-t border-[#121212] flex"
              style={{ top: h * 60 * PIXELS_PER_MIN }}
            >
              <div className="w-14 text-[10px] text-zinc-600 font-mono pt-0.5 pl-2">
                {String(h).padStart(2, "0")}:00
              </div>
            </div>
          ))}
          {Array.from({ length: 24 }).map((_, h) => (
            <div
              key={"half-" + h}
              className="absolute left-14 right-0 border-t border-dashed border-[#0f0f0f]"
              style={{ top: (h * 60 + 30) * PIXELS_PER_MIN }}
            />
          ))}

          {/* NOW line */}
          <div
            className="absolute left-0 right-0 z-20 pointer-events-none"
            style={{ top: nowMin * PIXELS_PER_MIN }}
            data-testid="now-line"
          >
            <div className="flex items-center">
              <div className="w-14 pr-1 text-right text-[10px] text-[#FF003C] font-bold">
                NOW
              </div>
              <div
                className="flex-1 h-[2px]"
                style={{
                  background: "#FF003C",
                  boxShadow: "0 0 10px rgba(255,0,60,0.8)",
                }}
              />
            </div>
          </div>

          {/* Blocks */}
          {blocks.map((b) => {
            const top = b.start_min * PIXELS_PER_MIN;
            const height = Math.max(24, (b.end_min - b.start_min) * PIXELS_PER_MIN);
            const color = categoryColor(b.category);
            return (
              <div
                key={b.id}
                data-testid={`block-${b.id}`}
                onMouseDown={(e) => startDrag(e, b, "move")}
                className="absolute left-16 right-3 group cursor-grab active:cursor-grabbing select-none"
                style={{
                  top,
                  height,
                  background: `linear-gradient(180deg, ${color}22, ${color}11)`,
                  borderLeft: `3px solid ${color}`,
                  border: `1px solid ${color}66`,
                  boxShadow: `0 0 14px ${color}22 inset`,
                  opacity: b.completed ? 0.5 : 1,
                }}
              >
                <div className="p-2 flex flex-col h-full relative">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div
                        className="text-[10px] tracking-[0.25em] uppercase"
                        style={{ color }}
                      >
                        {b.category}
                      </div>
                      <div
                        className={`text-sm text-white leading-snug truncate ${
                          b.completed ? "line-through text-zinc-400" : ""
                        }`}
                      >
                        {b.title}
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">
                        {minToTimeStr(b.start_min)} – {minToTimeStr(b.end_min)}{" "}
                        · {b.end_min - b.start_min}m
                        {b.source === "auto" && (
                          <span className="ml-2 text-[9px] tracking-widest uppercase text-zinc-600">
                            · auto
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                      <button
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleComplete(b);
                        }}
                        className="track-btn w-6 h-6 grid place-items-center border"
                        style={{ borderColor: color, color: b.completed ? "#000" : color, background: b.completed ? color : "transparent" }}
                        data-testid={`block-complete-${b.id}`}
                        title="toggle complete"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          deferBlock(b.id);
                        }}
                        className="track-btn w-6 h-6 grid place-items-center border border-[#1f1f1f] text-zinc-400 hover:text-[#FFD700] hover:border-[#FFD700]"
                        data-testid={`block-defer-${b.id}`}
                        title="defer to backlog"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteBlock(b.id);
                        }}
                        className="track-btn w-6 h-6 grid place-items-center border border-[#1f1f1f] text-zinc-500 hover:text-[#FF003C] hover:border-[#FF003C]"
                        data-testid={`block-delete-${b.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {/* resize handle */}
                  <div
                    onMouseDown={(e) => startDrag(e, b, "resize")}
                    className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize hover:bg-white/10"
                    data-testid={`block-resize-${b.id}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
function minToTimeStr(m) {
  const h = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
function timeStrToMin(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
}
function getIstMinutes() {
  const d = new Date();
  const s = d.toLocaleTimeString("en-GB", {
    timeZone: "Asia/Kolkata",
    hour12: false,
  });
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
}
