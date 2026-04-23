import { useState } from "react";
import { api } from "@/lib/api";
import { Zap, Calendar, Wand2, Quote } from "lucide-react";
import { toast } from "sonner";

export default function EpochSidebar({ epoch, onChange }) {
  const [editingStart, setEditingStart] = useState(false);
  const [startDate, setStartDate] = useState(epoch?.epoch_start || "");
  const [autofilling, setAutofilling] = useState(false);

  if (!epoch) {
    return (
      <div className="card-stand p-5 min-h-[500px] text-zinc-500 text-sm">
        Loading epoch...
      </div>
    );
  }

  const saveStart = async () => {
    if (!startDate) return;
    await api.post("/epoch/start", { start_date: startDate });
    setEditingStart(false);
    toast.success("Epoch start updated.");
    onChange?.();
  };

  const autofill = async () => {
    setAutofilling(true);
    try {
      const r = await api.post("/blocks/autofill", null, {
        params: { date: epoch.date_ist, plan_day: epoch.plan_day, start_hour: 8 },
      });
      toast.success(`Autofilled ${r.data.created} blocks. Begin the grind.`);
      onChange?.();
    } catch {
      toast.error("Autofill failed.");
    } finally {
      setAutofilling(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Clock + Epoch Day */}
      <div className="card-stand p-5" data-testid="epoch-card">
        <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
          // ist_clock
        </div>
        <div
          className="font-display text-5xl leading-none mt-2 neon-text-green"
          data-testid="ist-clock"
        >
          {epoch.time_ist?.slice(0, 8)}
        </div>
        <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 mt-2">
          {epoch.date_ist} · Asia/Kolkata
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <div className="border border-[#1f1f1f] bg-[#080808] p-3">
            <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
              Epoch Day
            </div>
            <div
              className="font-display text-4xl neon-text-magenta leading-none mt-1"
              data-testid="epoch-day"
            >
              {epoch.epoch_day}
            </div>
            <div className="text-[10px] text-zinc-500 mt-1">
              / {epoch.total_epoch_days}
            </div>
          </div>
          <div className="border border-[#1f1f1f] bg-[#080808] p-3">
            <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
              Plan Day
            </div>
            <div className="font-display text-4xl neon-text-gold leading-none mt-1">
              {epoch.plan_day}
            </div>
            <div className="text-[10px] text-zinc-500 mt-1">auto-loaded</div>
          </div>
        </div>

        <div className="mt-4">
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 mb-1">
            Today's theme
          </div>
          <div className="text-sm text-white leading-snug">{epoch.theme}</div>
        </div>

        <button
          data-testid="autofill-btn"
          onClick={autofill}
          disabled={autofilling}
          className="track-btn glitch mt-5 w-full py-2.5 bg-[#39FF14] text-black font-bold uppercase tracking-widest text-xs flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Wand2 className="w-4 h-4" />
          {autofilling ? "Loading..." : "Autofill From Plan"}
        </button>

        {editingStart ? (
          <div className="mt-3 flex gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="flex-1 bg-[#070707] border border-[#1f1f1f] px-2 py-1.5 text-xs"
            />
            <button
              onClick={saveStart}
              className="track-btn px-3 py-1.5 bg-[#FFD700] text-black text-xs font-bold uppercase"
            >
              Save
            </button>
          </div>
        ) : (
          <button
            data-testid="edit-epoch-start"
            onClick={() => setEditingStart(true)}
            className="mt-3 w-full text-[10px] tracking-[0.25em] uppercase text-zinc-500 hover:text-white flex items-center justify-center gap-1"
          >
            <Calendar className="w-3.5 h-3.5" />
            Epoch started: {epoch.epoch_start}
          </button>
        )}
      </div>

      {/* Sessions */}
      <div className="card-stand p-5">
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4 text-[#39FF14]" />
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
            today_sessions
          </div>
        </div>
        <ul className="space-y-2" data-testid="sessions-list">
          {(epoch.sessions || []).map((s, i) => (
            <li
              key={i}
              className="flex items-start gap-2 border border-[#181818] bg-[#080808] px-2 py-1.5"
            >
              <span
                className="text-[10px] tracking-widest uppercase font-bold mt-0.5 min-w-[70px]"
                style={{ color: categoryColor(s.type) }}
              >
                {s.type}
              </span>
              <div className="flex-1">
                <div className="text-xs text-white leading-snug">{s.topic}</div>
                <div className="text-[10px] text-zinc-500 mt-0.5">{s.time}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Quote */}
      <div className="card-stand p-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 text-[6rem] leading-none text-[#FFD700]/10 font-display pointer-events-none select-none">
          ”
        </div>
        <div className="flex items-center gap-2 mb-2">
          <Quote className="w-4 h-4 text-[#FFD700]" />
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
            daily_transmission
          </div>
        </div>
        <div className="text-sm text-white leading-relaxed italic">
          "{epoch.quote?.quote || ''}"
        </div>
        <div className="text-[10px] tracking-widest uppercase text-zinc-400 mt-2">
          — {epoch.quote?.author || "?"}
        </div>
      </div>
    </div>
  );
}

export function categoryColor(cat) {
  const m = {
    "Core CS": "#39FF14",
    "AI/ML": "#FF007F",
    DSA: "#FFD700",
    Project: "#00E0FF",
    Review: "#a78bfa",
    Mock: "#FF7A00",
    "System Design": "#00FFAA",
    Portfolio: "#F472B6",
    Aptitude: "#60A5FA",
    Data: "#34D399",
    Planning: "#FBBF24",
    general: "#a1a1aa",
  };
  return m[cat] || "#a1a1aa";
}
