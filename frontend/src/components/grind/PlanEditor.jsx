import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Pencil, Save, RotateCcw, Plus, Trash2, Sparkles, Wand2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { categoryColor } from "./EpochSidebar";

const TYPES = [
  "Core CS", "AI/ML", "DSA", "Project", "Review", "Mock",
  "System Design", "Portfolio", "Aptitude", "Data", "Planning",
];

export default function PlanEditor({ currentEpoch, onChange }) {
  const [epoch, setEpoch] = useState(currentEpoch || 1);
  const [days, setDays] = useState([]);
  const [editingDay, setEditingDay] = useState(null);
  const [draft, setDraft] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [suggestion, setSuggestion] = useState(null); // {day, current, suggested}
  const [loadingSuggest, setLoadingSuggest] = useState(null);

  const load = async (e) => {
    const r = await api.get(`/epoch/plans/${e}`);
    setDays(r.data.days);
  };

  useEffect(() => {
    load(epoch);
  }, [epoch]);

  const startEdit = (day) => {
    setEditingDay(day.day);
    setDraft({
      theme: day.theme || "",
      sessions: (day.sessions || []).map((s) => ({ ...s })),
    });
  };

  const cancelEdit = () => {
    setEditingDay(null);
    setDraft(null);
  };

  const saveDay = async () => {
    await api.patch(`/epoch/plans/${epoch}/${editingDay}`, draft);
    toast.success(`Day ${editingDay} updated.`);
    setEditingDay(null);
    setDraft(null);
    load(epoch);
    onChange?.();
  };

  const resetDay = async (day) => {
    await api.delete(`/epoch/plans/${epoch}/${day}`);
    toast("Reset to default.");
    load(epoch);
  };

  const updateSession = (idx, field, value) => {
    setDraft((d) => {
      const sessions = d.sessions.slice();
      sessions[idx] = { ...sessions[idx], [field]: value };
      return { ...d, sessions };
    });
  };

  const addSession = () => {
    setDraft((d) => ({
      ...d,
      sessions: [...d.sessions, { type: "Core CS", topic: "", time: "2 hrs" }],
    }));
  };

  const removeSession = (idx) => {
    setDraft((d) => ({
      ...d,
      sessions: d.sessions.filter((_, i) => i !== idx),
    }));
  };

  const generateEpoch = async (nextEpochNum) => {
    setGenerating(true);
    try {
      const r = await api.post("/epoch/generate-next", { epoch: nextEpochNum });
      toast.success(`Generated ${r.data.days_saved} days for Epoch ${nextEpochNum} (focus: ${r.data.focus}).`);
      setEpoch(nextEpochNum);
    } catch (e) {
      toast.error(e.response?.data?.detail || "Generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const suggestAdjust = async (day) => {
    setLoadingSuggest(day);
    try {
      const r = await api.post("/epoch/suggest-adjust", { epoch, day });
      setSuggestion(r.data);
    } catch (e) {
      toast.error("Suggestion failed");
    } finally {
      setLoadingSuggest(null);
    }
  };

  const acceptSuggestion = async () => {
    if (!suggestion) return;
    await api.patch(`/epoch/plans/${suggestion.epoch}/${suggestion.day}`, {
      theme: suggestion.suggested.theme,
      sessions: suggestion.suggested.sessions,
    });
    toast.success(`Accepted AI plan for Day ${suggestion.day}.`);
    setSuggestion(null);
    load(epoch);
    onChange?.();
  };

  return (
    <div className="card-stand p-0 min-h-[600px]" data-testid="plan-editor">
      <div className="flex items-center justify-between px-5 py-3 border-b border-[#181818] sticky top-0 z-10 bg-[#0a0a0a]/90 backdrop-blur">
        <div>
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
            // epoch_plan :: editor
          </div>
          <div className="font-display text-2xl uppercase leading-none mt-0.5">
            <span className="neon-text-magenta">EPOCH {epoch}</span>{" "}
            <span className="text-white">· 21 DAYS</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex border border-[#1f1f1f]">
            {[1, 2, 3, 4].map((e) => (
              <button
                key={e}
                data-testid={`epoch-tab-${e}`}
                onClick={() => setEpoch(e)}
                className="track-btn px-3 py-1.5 text-[10px] tracking-[0.3em] uppercase font-bold"
                style={{
                  background: epoch === e ? "#FF007F" : "transparent",
                  color: epoch === e ? "#000" : "#a1a1aa",
                }}
              >
                E{e}
              </button>
            ))}
          </div>
          <button
            data-testid="generate-next-btn"
            disabled={generating || epoch >= 4}
            onClick={() => generateEpoch(epoch + 1)}
            className="track-btn glitch px-3 py-1.5 bg-[#39FF14] text-black font-bold uppercase text-[10px] tracking-widest flex items-center gap-1 disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {generating ? "AI BREWING..." : `Generate Epoch ${Math.min(epoch + 1, 4)}`}
          </button>
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {days.map((d) => {
          const hasCustom = !!d.sessions?.length && epoch !== 1
            ? true
            : false;
          const isEditing = editingDay === d.day;
          return (
            <div
              key={d.day}
              className="border border-[#181818] bg-[#080808] p-3 flex flex-col gap-2"
              data-testid={`plan-day-${d.day}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="font-display text-3xl leading-none neon-text-gold">
                    {String(d.day).padStart(2, "0")}
                  </div>
                  <div className="text-[9px] tracking-[0.3em] uppercase text-zinc-500">
                    day {d.day}
                  </div>
                </div>
                {!isEditing && (
                  <div className="flex items-center gap-1">
                    <button
                      data-testid={`suggest-${d.day}`}
                      onClick={() => suggestAdjust(d.day)}
                      disabled={loadingSuggest === d.day}
                      title="AI suggest adjustment"
                      className="track-btn w-7 h-7 grid place-items-center border border-[#1f1f1f] text-[#FF007F] hover:border-[#FF007F] disabled:opacity-40"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      data-testid={`edit-day-${d.day}`}
                      onClick={() => startEdit(d)}
                      className="track-btn w-7 h-7 grid place-items-center border border-[#1f1f1f] text-zinc-400 hover:text-[#39FF14] hover:border-[#39FF14]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {epoch === 1 && (
                      <button
                        onClick={() => resetDay(d.day)}
                        title="Reset to default"
                        className="track-btn w-7 h-7 grid place-items-center border border-[#1f1f1f] text-zinc-600 hover:text-[#FFD700]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
                {isEditing && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={cancelEdit}
                      className="track-btn w-7 h-7 grid place-items-center border border-[#1f1f1f] text-zinc-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <button
                      data-testid={`save-day-${d.day}`}
                      onClick={saveDay}
                      className="track-btn w-7 h-7 grid place-items-center bg-[#39FF14] text-black"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {!isEditing ? (
                <>
                  <div className="text-sm text-white leading-snug min-h-[40px]">
                    {d.theme || <span className="text-zinc-600 italic">— empty — click pencil to author</span>}
                  </div>
                  <div className="flex flex-col gap-1 mt-1">
                    {(d.sessions || []).map((s, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 text-xs"
                      >
                        <span
                          className="text-[9px] tracking-widest uppercase font-bold min-w-[70px]"
                          style={{ color: categoryColor(s.type) }}
                        >
                          {s.type}
                        </span>
                        <span className="flex-1 text-zinc-300 truncate">{s.topic}</span>
                        <span className="text-[10px] text-zinc-500">{s.time}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex flex-col gap-2">
                  <input
                    value={draft.theme}
                    onChange={(e) => setDraft({ ...draft, theme: e.target.value })}
                    placeholder="day theme..."
                    className="bg-[#050505] border border-[#1f1f1f] px-2 py-1.5 text-sm"
                    data-testid={`edit-theme-${d.day}`}
                  />
                  <div className="flex flex-col gap-1">
                    {draft.sessions.map((s, i) => (
                      <div key={i} className="flex gap-1 items-center">
                        <select
                          value={s.type}
                          onChange={(e) => updateSession(i, "type", e.target.value)}
                          className="bg-[#050505] border border-[#1f1f1f] px-1 py-1 text-[10px] uppercase tracking-widest"
                          style={{ color: categoryColor(s.type) }}
                        >
                          {TYPES.map((t) => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                        <input
                          value={s.topic}
                          onChange={(e) => updateSession(i, "topic", e.target.value)}
                          placeholder="topic"
                          className="flex-1 bg-[#050505] border border-[#1f1f1f] px-2 py-1 text-xs"
                        />
                        <input
                          value={s.time}
                          onChange={(e) => updateSession(i, "time", e.target.value)}
                          className="w-16 bg-[#050505] border border-[#1f1f1f] px-1 py-1 text-[10px]"
                          placeholder="2 hrs"
                        />
                        <button
                          onClick={() => removeSession(i)}
                          className="text-zinc-600 hover:text-[#FF003C]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={addSession}
                      className="track-btn text-[10px] tracking-widest uppercase border border-dashed border-[#1f1f1f] py-1 text-zinc-500 hover:text-[#39FF14] hover:border-[#39FF14] flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3 h-3" /> add session
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {suggestion && (
        <div
          className="fixed inset-0 z-30 bg-black/80 backdrop-blur-sm grid place-items-center p-4"
          onClick={() => setSuggestion(null)}
          data-testid="suggest-modal"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="card-stand p-5 max-w-xl w-full neon-border-magenta"
          >
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
                  // ai_suggestion · day {suggestion.day}
                </div>
                <div className="font-display text-2xl uppercase mt-1 neon-text-magenta">
                  Claude's Diff
                </div>
              </div>
              <button
                onClick={() => setSuggestion(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mb-3">
              <div className="text-[10px] tracking-widest uppercase text-zinc-500 mb-1">current</div>
              <div className="text-sm text-white">{suggestion.current.theme || "(empty)"}</div>
            </div>
            <div className="mb-4">
              <div className="text-[10px] tracking-widest uppercase text-[#FF007F] mb-1">suggested</div>
              <div className="text-sm text-white font-bold">{suggestion.suggested.theme}</div>
              <div className="text-xs text-zinc-400 italic mt-1">{suggestion.suggested.rationale}</div>
              <div className="mt-2 space-y-1">
                {(suggestion.suggested.sessions || []).map((s, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span
                      className="text-[9px] tracking-widest uppercase font-bold min-w-[80px]"
                      style={{ color: categoryColor(s.type) }}
                    >
                      {s.type}
                    </span>
                    <span className="flex-1 text-zinc-300">{s.topic}</span>
                    <span className="text-[10px] text-zinc-500">{s.time}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                data-testid="suggest-accept"
                onClick={acceptSuggestion}
                className="flex-1 track-btn py-2 bg-[#39FF14] text-black font-bold uppercase text-xs tracking-widest flex items-center justify-center gap-2"
              >
                <Save className="w-3.5 h-3.5" /> Accept & Save
              </button>
              <button
                onClick={() => setSuggestion(null)}
                className="flex-1 track-btn py-2 border border-[#1f1f1f] text-zinc-400 uppercase text-xs tracking-widest"
              >
                Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
