import type { Engine, Snapshot } from "../game/engine";
import { cn } from "../utils/cn";
import {
  BallIcon,
  BayernLogo,
  PauseIcon,
  PlayIcon,
  SoundOffIcon,
  SoundOnIcon,
} from "./icons";

function fmtTime(t: number) {
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function Hud({ snap, eng }: { snap: Snapshot; eng: Engine }) {
  const inMatch = snap.phase !== "menu";
  if (!inMatch) return null;
  const low = snap.time <= 10 && (snap.phase === "playing" || snap.phase === "kickoff");
  const timePct = snap.totalTime > 0 ? (snap.time / snap.totalTime) * 100 : 0;

  return (
    <div className="absolute inset-x-0 top-0 z-20 pointer-events-none">
      <div className="flex items-start justify-between gap-2 px-3 pt-3 sm:px-5 sm:pt-4">
        {/* left: system buttons */}
        <div className="flex gap-2 pointer-events-auto">
          {(snap.phase === "playing" || snap.phase === "kickoff" || snap.phase === "paused") && (
            <button
              className="icon-btn"
              aria-label={snap.phase === "paused" ? "Resume" : "Pause"}
              onClick={() => eng.togglePause()}
            >
              {snap.phase === "paused" ? <PlayIcon size={17} /> : <PauseIcon size={17} />}
            </button>
          )}
          <button className="icon-btn" aria-label="Toggle sound" onClick={() => eng.toggleMute()}>
            {snap.muted ? <SoundOffIcon size={17} /> : <SoundOnIcon size={17} />}
          </button>
        </div>

        {/* center: scoreboard */}
        <div className="flex flex-col items-center min-w-0">
          <div
            className="flex items-stretch gap-px overflow-hidden"
            style={{
              transform: "skewX(-8deg)",
              background: "rgba(255,197,49,0.55)",
              boxShadow: "0 10px 30px rgba(0,0,0,0.45), 0 0 22px rgba(46,230,255,0.12)",
            }}
          >
            <div className="hud-cell bg-[#150819f2] px-2.5 sm:px-3 py-1 flex items-center justify-center">
              <div style={{ transform: "skewX(8deg)" }} className="flex items-center gap-2">
                <BayernLogo size={32} className="shrink-0 drop-shadow-[0_0_8px_rgba(220,5,45,0.6)]" />
                <div className="hidden md:flex flex-col justify-center">
                  <span className="text-[9px] tracking-[0.22em] text-[#ff6b86] font-semibold leading-none">
                    FC BAYERN
                  </span>
                  <span className="hud-num text-[11px] text-[#eaf6ff] leading-tight whitespace-nowrap">
                    {snap.level > 8 ? "LEGEND" : `DIV ${snap.level}`} · {snap.levelName}
                  </span>
                </div>
              </div>
            </div>

            <div className="hud-cell bg-[#0d1d3ff2] px-3 sm:px-5 py-1.5 flex flex-col items-center justify-center min-w-[74px]">
              <span className="text-[9px] tracking-[0.22em] text-[#7dfcff] font-semibold">TIME</span>
              <span
                className={cn(
                  "hud-num text-xl sm:text-2xl leading-none text-[#eaf6ff]",
                  low && "timer-danger"
                )}
              >
                {fmtTime(snap.time)}
              </span>
            </div>

            <div className="hud-cell bg-[#0a1631f2] px-3 sm:px-5 py-1.5 flex flex-col items-center justify-center">
              <span className="text-[9px] tracking-[0.22em] text-[#ffc531] font-semibold">SCORE</span>
              <span className="hud-num text-xl sm:text-2xl leading-none text-[#ffc531]">{snap.score}</span>
            </div>

            <div className="hud-cell bg-[#0d1d3ff2] px-3 sm:px-4 py-1.5 flex flex-col items-center justify-center">
              <span className="text-[9px] tracking-[0.22em] text-[#7dfcff] font-semibold">GOALS</span>
              <div className="flex items-center gap-1.5">
                <div className="flex gap-1">
                  {Array.from({ length: snap.target }).map((_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "inline-block w-2.5 h-2.5 rotate-45 border",
                        i < snap.goalsFor
                          ? "bg-[#b8ff2e] border-[#b8ff2e] shadow-[0_0_6px_#b8ff2e]"
                          : "border-[#3d5a86] bg-transparent"
                      )}
                    />
                  ))}
                </div>
                <span className="hud-num text-sm text-[#eaf6ff]">
                  {snap.goalsFor}/{snap.target}
                </span>
              </div>
            </div>

            <div className="hud-cell bg-[#0a1631f2] px-3 sm:px-4 py-1.5 flex flex-col items-center justify-center">
              <span className="text-[9px] tracking-[0.22em] text-[#ff8ab8] font-semibold">LIVES</span>
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <BallIcon
                    key={i}
                    size={16}
                    className={i < snap.lives ? "text-[#ffc531]" : "text-[#33415e] opacity-50"}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* time progress sliver */}
          <div
            className="mt-1 h-1 w-[240px] sm:w-[340px] bg-[#0a1631cc] overflow-hidden"
            style={{ transform: "skewX(-8deg)" }}
          >
            <div
              className={cn("h-full transition-[width] duration-1000 ease-linear", low ? "bg-[#ff4757]" : "bg-[#2ee6ff]")}
              style={{ width: `${timePct}%` }}
            />
          </div>

          {/* streak badge */}
          {snap.streak >= 2 && (snap.phase === "playing" || snap.phase === "kickoff" || snap.phase === "goal") && (
            <div
              key={snap.streak}
              className="pop-in mt-1.5 hud-chip px-3 py-0.5 font-display text-sm text-[#b8ff2e] tracking-wider"
              style={{ textShadow: "0 0 12px rgba(184,255,46,0.7)" }}
            >
              STREAK ×{Math.min(snap.streak, 5)}
            </div>
          )}
        </div>

        {/* right: best */}
        <div className="hud-chip px-3 py-1.5 hidden sm:flex flex-col items-end">
          <span className="text-[9px] tracking-[0.22em] text-[#ffc531] font-semibold">BEST</span>
          <span className="hud-num text-sm text-[#eaf6ff]">{snap.best}</span>
        </div>
      </div>
    </div>
  );
}
