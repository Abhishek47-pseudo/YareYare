import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { ArrowUpRight, CalendarClock } from "lucide-react";
import { categoryColor } from "./grind/EpochSidebar";

export default function TodaysPlanCard() {
  const [epoch, setEpoch] = useState(null);
  useEffect(() => {
    (async () => {
      const r = await api.get("/epoch/now");
      setEpoch(r.data);
    })();
  }, []);
  if (!epoch) return null;

  return (
    <div className="card-stand p-4 flex flex-col gap-2" data-testid="todays-plan-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
            // today's_plan · e{epoch.current_epoch} · d{epoch.plan_day}
          </div>
          <div className="font-display text-xl uppercase mt-1 leading-tight">
            <CalendarClock className="inline-block w-5 h-5 mr-2 neon-text-green" />
            <span className="neon-text-green">{epoch.theme || "no theme"}</span>
          </div>
        </div>
        <Link
          to="/grind"
          data-testid="goto-grind-link"
          className="track-btn text-[10px] tracking-[0.25em] uppercase px-2 py-1.5 border border-[#39FF14] text-[#39FF14] hover:bg-[#39FF14]/10 flex items-center gap-1"
        >
          Open Grind <ArrowUpRight className="w-3 h-3" />
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 mt-1">
        {(epoch.sessions || []).map((s, i) => (
          <div
            key={i}
            className="px-2 py-1 border text-[10px] tracking-widest uppercase"
            style={{ borderColor: categoryColor(s.type) + "88", color: categoryColor(s.type) }}
          >
            {s.type} · {s.time}
          </div>
        ))}
      </div>
    </div>
  );
}
