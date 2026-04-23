import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Play, Pause, RotateCcw } from "lucide-react";
import { toast } from "sonner";

const PRESETS = [
  { label: "FOCUS", minutes: 25, color: "#39FF14" },
  { label: "DEEP", minutes: 50, color: "#FF007F" },
  { label: "BREAK", minutes: 5, color: "#FFD700" },
];

export default function PomodoroTimer({ onSession }) {
  const [preset, setPreset] = useState(PRESETS[0]);
  const [secondsLeft, setSecondsLeft] = useState(PRESETS[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const [sessionsToday, setSessionsToday] = useState(0);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          finishSession();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running]);

  useEffect(() => {
    loadCount();
  }, []);

  const loadCount = async () => {
    const r = await api.get("/pomodoro");
    const today = new Date().toISOString().slice(0, 10);
    setSessionsToday(r.data.filter((p) => p.completed_at?.startsWith(today)).length);
  };

  const finishSession = async () => {
    if (preset.label !== "BREAK") {
      try {
        await api.post("/pomodoro", {
          duration_minutes: preset.minutes,
          label: preset.label.toLowerCase(),
        });
        toast.success(`Pomodoro complete. +5 XP. Yare yare daze.`);
        onSession?.();
        loadCount();
      } catch (e) {
        /* ignore */
      }
    } else {
      toast(`Break over. *burp* — back to the grind.`);
    }
  };

  const pick = (p) => {
    setPreset(p);
    setSecondsLeft(p.minutes * 60);
    setRunning(false);
  };

  const reset = () => {
    setRunning(false);
    setSecondsLeft(preset.minutes * 60);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const progress = 1 - secondsLeft / (preset.minutes * 60);

  return (
    <div
      data-testid="pomodoro-card"
      className="card-stand p-5 h-full min-h-[420px] flex flex-col relative overflow-hidden"
      style={{
        boxShadow: running
          ? `0 0 24px ${preset.color}33 inset, 0 0 24px ${preset.color}22`
          : undefined,
        borderColor: running ? preset.color + "88" : undefined,
      }}
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
            // the_ultimate_countdown
          </div>
          <h2 className="font-display text-3xl uppercase leading-none mt-1">
            Pomo<span className="neon-text-magenta">doro</span>
          </h2>
        </div>
        <div className="text-xs text-zinc-500">today: {sessionsToday}</div>
      </div>

      <div className="flex gap-2 mb-4">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            data-testid={`pomo-preset-${p.label.toLowerCase()}`}
            onClick={() => pick(p)}
            className="track-btn flex-1 py-1.5 text-[10px] tracking-[0.25em] uppercase border"
            style={{
              borderColor: preset.label === p.label ? p.color : "#1f1f1f",
              color: preset.label === p.label ? p.color : "#a1a1aa",
              background: preset.label === p.label ? p.color + "15" : "transparent",
            }}
          >
            {p.label} · {p.minutes}m
          </button>
        ))}
      </div>

      <div className="flex-1 flex flex-col items-center justify-center py-4">
        <div
          className="font-display leading-none"
          style={{
            fontSize: "clamp(4.5rem, 10vw, 7rem)",
            color: preset.color,
            textShadow: `0 0 22px ${preset.color}66`,
          }}
          data-testid="pomo-display"
        >
          {mins}:{secs}
        </div>
        <div className="w-full h-2 bg-[#121212] border border-[#1a1a1a] mt-6">
          <div
            className="h-full"
            style={{
              width: `${progress * 100}%`,
              background: preset.color,
              boxShadow: `0 0 10px ${preset.color}99`,
            }}
          />
        </div>
      </div>

      <div className="flex gap-2">
        <button
          data-testid="pomo-start-btn"
          onClick={() => setRunning((r) => !r)}
          className="track-btn glitch flex-1 py-3 uppercase tracking-[0.3em] text-xs font-bold flex items-center justify-center gap-2"
          style={{
            background: preset.color,
            color: "#000",
          }}
        >
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {running ? "PAUSE" : "INITIATE"}
        </button>
        <button
          data-testid="pomo-reset-btn"
          onClick={reset}
          className="track-btn px-4 border border-[#1f1f1f] text-zinc-400 hover:text-white hover:border-zinc-500"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
