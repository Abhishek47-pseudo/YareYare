import { Zap } from "lucide-react";

export default function Header({ stats }) {
  const level = stats?.level ?? 1;
  const xp = stats?.xp ?? 0;
  return (
    <header
      data-testid="app-header"
      className="sticky top-0 z-20 backdrop-blur-xl bg-black/70 border-b border-[#1a1a1a]"
    >
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 grid place-items-center border border-[#39FF14] pulse-ring">
            <Zap className="w-5 h-5 text-[#39FF14]" />
          </div>
          <div>
            <div className="font-display text-2xl tracking-widest uppercase leading-none">
              STAND<span className="neon-text-green">.</span>OS
            </div>
            <div className="text-[10px] tracking-[0.3em] text-zinc-500 uppercase">
              placement_grind // rizz_quest
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div
            data-testid="header-level"
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 border border-[#1f1f1f] bg-[#0a0a0a]"
          >
            <span className="text-[10px] tracking-[0.25em] uppercase text-zinc-500">
              LVL
            </span>
            <span className="font-display text-xl neon-text-green leading-none">
              {level}
            </span>
          </div>
          <div
            data-testid="header-xp"
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 border border-[#1f1f1f] bg-[#0a0a0a]"
          >
            <span className="text-[10px] tracking-[0.25em] uppercase text-zinc-500">
              XP
            </span>
            <span className="font-display text-xl neon-text-gold leading-none">
              {xp}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
