import { Zap } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

export default function Header({ stats }) {
  const level = stats?.level ?? 1;
  const xp = stats?.xp ?? 0;
  const loc = useLocation();
  return (
    <header
      data-testid="app-header"
      className="sticky top-0 z-20 backdrop-blur-xl bg-black/70 border-b border-[#1a1a1a]"
    >
      <div className="max-w-[1720px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-3">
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
          </Link>
          <nav className="hidden md:flex items-center gap-1 ml-4">
            <NavLink to="/" active={loc.pathname === "/"} label="DASHBOARD" testId="nav-dashboard" />
            <NavLink to="/grind" active={loc.pathname === "/grind"} label="GRIND TIMELINE" testId="nav-grind" />
          </nav>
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

function NavLink({ to, label, active, testId }) {
  return (
    <Link
      to={to}
      data-testid={testId}
      className="track-btn px-3 py-1.5 text-[11px] tracking-[0.3em] uppercase border transition"
      style={{
        borderColor: active ? "#39FF14" : "#1f1f1f",
        color: active ? "#39FF14" : "#a1a1aa",
        background: active ? "#39FF1415" : "transparent",
      }}
    >
      {label}
    </Link>
  );
}
