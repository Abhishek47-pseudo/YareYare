import { Flame, Swords, Heart, Code2, Timer, Layers, Clock3 } from "lucide-react";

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
  const fm = s.focus_minutes_today ?? 0;
  const fmLabel =
    fm >= 60 ? `${Math.floor(fm / 60)}h${fm % 60 ? ` ${fm % 60}m` : ""}` : `${fm}m`;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
      {/* Level with XP bar */}
      <div className="card-stand p-4 sm:p-5 col-span-2 lg:col-span-2 min-h-[120px] flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">Level</div>
          <div className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
            EPOCH <span className="text-[#FF007F]">{s.current_epoch ?? 1}</span> · DAY <span className="text-[#39FF14]">{s.epoch_day ?? 1}</span>
          </div>
        </div>
        <div className="flex items-end gap-3">
          <div className="font-display text-6xl leading-none neon-text-green">
            {s.level ?? 1}
          </div>
          <div className="pb-2 text-xs text-zinc-400">
            {s.xp_in_level ?? 0}/{s.xp_to_next ?? 200} XP · total {s.xp ?? 0}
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
        label="Focus Today"
        value={fmLabel}
        sub="timeline minutes"
        color="#00E0FF"
        icon={Clock3}
        testId="stat-focus"
      />

      <Tile
        label="Blocks"
        value={`${s.blocks_today_done ?? 0}/${s.blocks_today_total ?? 0}`}
        sub={`all-time ${s.blocks_done_total ?? 0}`}
        color="#39FF14"
        icon={Layers}
        testId="stat-blocks"
      />

      <Tile
        label="Tasks Today"
        value={`${s.tasks_today_done ?? 0}/${s.tasks_today ?? 0}`}
        sub="quick missions"
        color="#39FF14"
        icon={Swords}
        testId="stat-tasks"
      />
      <Tile
        label="DSA Solved"
        value={s.dsa_total ?? 0}
        sub={`E:${s.dsa_easy ?? 0} M:${s.dsa_medium ?? 0} H:${s.dsa_hard ?? 0}`}
        color="#FFD700"
        icon={Code2}
        testId="stat-dsa"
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
