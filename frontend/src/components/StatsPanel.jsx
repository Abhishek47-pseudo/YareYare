import { Flame, Swords, Heart, Code2, Timer } from "lucide-react";

const Tile = ({ label, value, sub, color, icon: Icon, testId }) => (
  <div
    data-testid={testId}
    className="card-stand p-4 sm:p-5 flex flex-col justify-between min-h-[120px] relative overflow-hidden"
  >
    <div className="flex items-center justify-between">
      <span className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
        {label}
      </span>
      <Icon className="w-4 h-4" style={{ color }} />
    </div>
    <div>
      <div
        className="font-display text-5xl leading-none"
        style={{ color, textShadow: `0 0 12px ${color}55` }}
      >
        {value}
      </div>
      {sub && (
        <div className="text-[11px] tracking-widest uppercase text-zinc-500 mt-2">
          {sub}
        </div>
      )}
    </div>
  </div>
);

export default function StatsPanel({ stats }) {
  const s = stats || {};
  const progress = Math.min(100, ((s.xp_in_level ?? 0) / (s.xp_to_next || 200)) * 100);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
      <div className="card-stand p-4 sm:p-5 col-span-2 md:col-span-2 lg:col-span-1 min-h-[120px] flex flex-col justify-between">
        <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
          Level
        </div>
        <div className="flex items-end gap-3">
          <div className="font-display text-6xl leading-none neon-text-green">
            {s.level ?? 1}
          </div>
          <div className="pb-2 text-xs text-zinc-400">
            {s.xp_in_level ?? 0}/{s.xp_to_next ?? 200} XP
          </div>
        </div>
        <div className="h-2 bg-[#121212] border border-[#1a1a1a]" data-testid="xp-progress">
          <div
            className="h-full bg-[#39FF14]"
            style={{
              width: `${progress}%`,
              boxShadow: "0 0 10px rgba(57,255,20,0.6)",
            }}
          />
        </div>
      </div>

      <Tile
        label="Tasks Today"
        value={`${s.tasks_today_done ?? 0}/${s.tasks_today ?? 0}`}
        sub="operation clear"
        color="#39FF14"
        icon={Swords}
        testId="stat-tasks"
      />
      <Tile
        label="DSA Solved"
        value={s.dsa_total ?? 0}
        sub={`E:${s.dsa_easy ?? 0} M:${s.dsa_medium ?? 0} H:${s.dsa_hard ?? 0}`}
        color="#39FF14"
        icon={Code2}
        testId="stat-dsa"
      />
      <Tile
        label="Pomodoros"
        value={s.pomodoro_count ?? 0}
        sub="focus sessions"
        color="#FFD700"
        icon={Timer}
        testId="stat-pomo"
      />
      <Tile
        label="Rizz & Streak"
        value={`${s.rizz_done ?? 0}/${s.best_streak ?? 0}🔥`}
        sub="quests / best habit"
        color="#FF007F"
        icon={Heart}
        testId="stat-rizz"
      />
    </div>
  );
}
