import { useEffect, useState } from "react";
import Header from "@/components/Header";
import EpochSidebar from "@/components/grind/EpochSidebar";
import Timeline from "@/components/grind/Timeline";
import BacklogPanel from "@/components/grind/BacklogPanel";
import QuickTasks from "@/components/grind/QuickTasks";
import ReflectionPanel from "@/components/grind/ReflectionPanel";
import { api } from "@/lib/api";

export default function GrindPage() {
  const [epoch, setEpoch] = useState(null);
  const [blocks, setBlocks] = useState([]);
  const [refreshTick, setRefreshTick] = useState(0);

  const loadEpoch = async () => {
    const r = await api.get("/epoch/now");
    setEpoch(r.data);
    return r.data;
  };

  const loadBlocks = async (date) => {
    const r = await api.get("/blocks", { params: { date_filter: date } });
    setBlocks(r.data);
  };

  useEffect(() => {
    (async () => {
      const e = await loadEpoch();
      await loadBlocks(e.date_ist);
    })();
  }, [refreshTick]);

  // clock tick every second — only bump epoch time string without refetching blocks
  useEffect(() => {
    const id = setInterval(() => {
      setEpoch((p) => {
        if (!p) return p;
        const d = new Date();
        const opts = { timeZone: "Asia/Kolkata", hour12: false };
        const time = d.toLocaleTimeString("en-GB", { ...opts });
        return { ...p, time_ist: time };
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const bump = () => setRefreshTick((k) => k + 1);
  const today = epoch?.date_ist;

  return (
    <div className="min-h-screen" data-testid="grind-page">
      <Header stats={null} />
      <main className="px-3 sm:px-5 lg:px-8 py-6 max-w-[1720px] mx-auto">
        <div className="mb-5">
          <div className="text-[10px] tracking-[0.3em] text-zinc-500 uppercase">
            // deep_work :: execution_os
          </div>
          <h1 className="font-display text-4xl sm:text-5xl uppercase mt-1 leading-none">
            <span className="neon-text-green">GRIND</span>{" "}
            <span className="text-white">TIMELINE</span>
          </h1>
          <p className="text-xs text-zinc-500 mt-2">
            Pre-filled from your epoch plan. Drag to move, drag the bottom handle to resize. Snaps to 15 min.
          </p>
        </div>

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
      </main>
    </div>
  );
}
