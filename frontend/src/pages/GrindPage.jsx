import { useEffect, useState } from "react";
import Header from "@/components/Header";
import EpochSidebar from "@/components/grind/EpochSidebar";
import Timeline from "@/components/grind/Timeline";
import BacklogPanel from "@/components/grind/BacklogPanel";
import QuickTasks from "@/components/grind/QuickTasks";
import ReflectionPanel from "@/components/grind/ReflectionPanel";
import PlanEditor from "@/components/grind/PlanEditor";
import { Calendar, LayoutGrid } from "lucide-react";
import { api } from "@/lib/api";

export default function GrindPage() {
  const [epoch, setEpoch] = useState(null);
  const [blocks, setBlocks] = useState([]);
  const [stats, setStats] = useState(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [view, setView] = useState("timeline"); // timeline | planner

  const loadEpoch = async () => {
    const r = await api.get("/epoch/now");
    setEpoch(r.data);
    return r.data;
  };
  const loadBlocks = async (date) => {
    const r = await api.get("/blocks", { params: { date_filter: date } });
    setBlocks(r.data);
  };
  const loadStats = async () => {
    const r = await api.get("/stats");
    setStats(r.data);
  };

  useEffect(() => {
    (async () => {
      const e = await loadEpoch();
      await Promise.all([loadBlocks(e.date_ist), loadStats()]);
    })();
  }, [refreshTick]);

  useEffect(() => {
    const id = setInterval(() => {
      setEpoch((p) => {
        if (!p) return p;
        const time = new Date().toLocaleTimeString("en-GB", {
          timeZone: "Asia/Kolkata",
          hour12: false,
        });
        return { ...p, time_ist: time };
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const bump = () => setRefreshTick((k) => k + 1);
  const today = epoch?.date_ist;

  return (
    <div className="min-h-screen" data-testid="grind-page">
      <Header stats={stats} />
      <main className="px-3 sm:px-5 lg:px-8 py-6 max-w-[1720px] mx-auto">
        <div className="mb-4 flex items-end justify-between flex-wrap gap-3">
          <div>
            <div className="text-[10px] tracking-[0.3em] text-zinc-500 uppercase">
              // deep_work :: execution_os
            </div>
            <h1 className="font-display text-4xl sm:text-5xl uppercase mt-1 leading-none">
              <span className="neon-text-green">GRIND</span>{" "}
              <span className="text-white">
                {view === "timeline" ? "TIMELINE" : "PLANNER"}
              </span>
            </h1>
            <p className="text-xs text-zinc-500 mt-2 max-w-2xl">
              {view === "timeline"
                ? "Pre-filled from your epoch plan. Drag to move, drag bottom handle to resize. Snaps to 15 min. Completed blocks award XP into your unified profile."
                : "Author future epochs manually or let Claude draft them from your reflection data. Changes apply on next Autofill."}
            </p>
          </div>

          <div className="flex border border-[#1f1f1f]">
            <button
              data-testid="view-timeline"
              onClick={() => setView("timeline")}
              className="track-btn px-3 py-2 text-[10px] tracking-[0.3em] uppercase flex items-center gap-2"
              style={{
                background: view === "timeline" ? "#39FF14" : "transparent",
                color: view === "timeline" ? "#000" : "#a1a1aa",
              }}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Timeline
            </button>
            <button
              data-testid="view-planner"
              onClick={() => setView("planner")}
              className="track-btn px-3 py-2 text-[10px] tracking-[0.3em] uppercase flex items-center gap-2"
              style={{
                background: view === "planner" ? "#FF007F" : "transparent",
                color: view === "planner" ? "#000" : "#a1a1aa",
              }}
            >
              <Calendar className="w-3.5 h-3.5" /> Plan Editor
            </button>
          </div>
        </div>

        {view === "timeline" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-3">
              <EpochSidebar epoch={epoch} onChange={bump} />
            </div>
            <div className="lg:col-span-6">
              <Timeline
                blocks={blocks}
                date={today}
                onChange={bump}
                setBlocks={setBlocks}
              />
            </div>
            <div className="lg:col-span-3 space-y-4">
              <BacklogPanel onChange={bump} tick={refreshTick} />
              <QuickTasks />
              <ReflectionPanel date={today} epoch={epoch} onChange={bump} />
            </div>
          </div>
        ) : (
          <PlanEditor
            currentEpoch={epoch?.current_epoch || 1}
            onChange={bump}
          />
        )}
      </main>
    </div>
  );
}
