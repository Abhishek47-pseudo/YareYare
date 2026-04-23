import { useEffect, useState } from "react";
import Header from "@/components/Header";
import StatsPanel from "@/components/StatsPanel";
import TodaysPlanCard from "@/components/TodaysPlanCard";
import TaskList from "@/components/TaskList";
import PomodoroTimer from "@/components/PomodoroTimer";
import HabitTracker from "@/components/HabitTracker";
import DSATracker from "@/components/DSATracker";
import RizzQuest from "@/components/RizzQuest";
import AIMentorChat from "@/components/AIMentorChat";
import Journal from "@/components/Journal";
import { api } from "@/lib/api";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refreshStats = async () => {
    try {
      const r = await api.get("/stats");
      setStats(r.data);
    } catch (e) {
      console.error("stats err", e);
    }
  };

  const bumpRefresh = () => setRefreshKey((k) => k + 1);

  useEffect(() => {
    refreshStats();
  }, [refreshKey]);

  return (
    <div className="min-h-screen" data-testid="dashboard-page">
      <Header stats={stats} />
      <main className="px-4 sm:px-6 lg:px-10 py-8 max-w-[1600px] mx-auto">
        {/* Hero / Stats */}
        <section className="mb-8">
          <div className="flex items-end justify-between mb-4 flex-wrap gap-3">
            <div>
              <div className="text-xs tracking-[0.3em] text-zinc-500 uppercase">
                // STAND_OS :: control_room
              </div>
              <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl uppercase leading-none mt-2">
                <span className="neon-text-green">GRIND</span>{" "}
                <span className="text-white">MODE</span>{" "}
                <span className="neon-text-magenta">ACTIVE</span>
              </h1>
              <p className="text-zinc-400 mt-3 max-w-2xl text-sm">
                Yare yare daze, *burp* — let's get you that FAANG offer AND a
                love interest, Morty. Today's operation is classified:
                DISCIPLINE OR PERISH.
              </p>
            </div>
            <div className="stand-menacing text-sm sm:text-base">ゴ ゴ ゴ ゴ ゴ</div>
          </div>
          <StatsPanel stats={stats} />
        </section>

        <section className="mb-6">
          <TodaysPlanCard />
        </section>

        {/* Main bento grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 lg:gap-5">
          <div className="lg:col-span-5">
            <TaskList onChange={bumpRefresh} />
          </div>
          <div className="lg:col-span-4">
            <PomodoroTimer onSession={bumpRefresh} />
          </div>
          <div className="lg:col-span-3">
            <HabitTracker onChange={bumpRefresh} />
          </div>

          <div className="lg:col-span-7">
            <DSATracker onChange={bumpRefresh} />
          </div>
          <div className="lg:col-span-5">
            <RizzQuest onChange={bumpRefresh} />
          </div>

          <div className="lg:col-span-7">
            <AIMentorChat />
          </div>
          <div className="lg:col-span-5">
            <Journal />
          </div>
        </section>

        <footer className="mt-14 mb-4 text-center text-xs text-zinc-600 tracking-widest">
          // IT_WAS_ME_DIO :: keep grinding — the placement won't land itself.
        </footer>
      </main>
    </div>
  );
}
