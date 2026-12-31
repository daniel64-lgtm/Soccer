import type { ReactNode } from "react";
import type { Snapshot } from "../game/engine";
import {
  BallIcon,
  BayernLogo,
  BoltIcon,
  BootIcon,
  ChevronRightIcon,
  HomeIcon,
  PlayIcon,
  RestartIcon,
  TargetIcon,
  TrophyIcon,
} from "./icons";

function Overlay({ children, dim = 0.7 }: { children: ReactNode; dim?: number }) {
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-6 fade-in overflow-y-auto"
      style={{ background: `rgba(3,8,20,${dim})` }}
    >
      {children}
    </div>
  );
}

const LED_TEXT =
  "FC BAYERN MÜNCHEN • MIA SAN MIA • GOLAZO! • NEON LEAGUE NIGHTS • STERN DES SÜDENS • TOP BINS ONLY • DIVISION RIVALS • ";

function LedStrip() {
  return (
    <div className="led-strip h-7 flex items-center">
      <div className="led-track font-display text-[11px] tracking-[0.25em]">
        <span className="px-2 text-[#2ee6ff]">{LED_TEXT}</span>
        <span className="px-2 text-[#ffc531]">{LED_TEXT}</span>
      </div>
    </div>
  );
}

/* ---------------- START ---------------- */
export function StartScreen({ snap, onStart }: { snap: Snapshot; onStart: () => void }) {
  return (
    <Overlay dim={0.62}>
      <div className="panel w-full max-w-4xl overlay-in my-auto">
        <LedStrip />
        <div className="p-5 sm:p-8 grid gap-7 md:grid-cols-[1.15fr_1fr]">
          <div>
            <div className="flex items-center gap-4 mb-2">
              <BayernLogo
                size={68}
                stars
                className="shrink-0 drop-shadow-[0_0_16px_rgba(220,5,45,0.55)]"
              />
              <div>
                <div className="font-display text-[11px] tracking-[0.32em] text-[#ff6b86] mb-1">
                  FC BAYERN MÜNCHEN · NIGHT LEAGUE
                </div>
                <h1 className="font-display title-glow text-5xl sm:text-6xl leading-[0.95]">
                  GOLAZO!
                </h1>
              </div>
            </div>
            <p className="mt-3 text-sm sm:text-base text-[#b8d4ea] max-w-sm leading-relaxed">
              Top-down arcade football under the floodlights. Dribble, dash and smash it
              into the <span className="text-[#ffc531] font-semibold">right-hand goal</span> —
              the rivals are coming for yours.
            </p>

            <div className="mt-5 space-y-2.5">
              <div className="flex items-center gap-3">
                <TargetIcon size={17} className="text-[#b8ff2e] shrink-0" />
                <span className="text-[13px] text-[#d7e9f7]">
                  Hit the goal target before the clock hits 0:00
                </span>
              </div>
              <div className="flex items-center gap-3">
                <BallIcon size={17} className="text-[#ff8ab8] shrink-0" />
                <span className="text-[13px] text-[#d7e9f7]">
                  Concede 3 and it's all over — keep your lives safe
                </span>
              </div>
              <div className="flex items-center gap-3">
                <TrophyIcon size={17} className="text-[#ffc531] shrink-0" />
                <span className="text-[13px] text-[#d7e9f7]">
                  Chain goals without replying to build a <b className="text-[#b8ff2e]">×5 streak</b> bonus
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button className="btn btn-gold text-lg px-8 py-3.5" onClick={onStart}>
                <PlayIcon size={18} />
                <span>START MATCH</span>
              </button>
              <div className="hud-chip px-3.5 py-2 flex items-center gap-2 text-[#ffc531]">
                <TrophyIcon size={15} />
                <span className="font-display text-sm tracking-wider">BEST {snap.best}</span>
              </div>
            </div>
            <div className="mt-3 text-[11px] tracking-[0.18em] text-[#5d7ea3] font-semibold">
              PRESS ENTER TO KICK OFF
            </div>
          </div>

          <div className="border-2 border-[#1d3a63] bg-[#081226cc] p-4 sm:p-5 self-start">
            <div className="font-display text-xs tracking-[0.3em] text-[#ffc531] mb-4">
              MATCHDAY PROGRAMME
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12px] font-semibold tracking-[0.15em] text-[#7dfcff]">MOVE</span>
                <span className="flex gap-1">
                  <span className="keycap">W</span>
                  <span className="keycap">A</span>
                  <span className="keycap">S</span>
                  <span className="keycap">D</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12px] font-semibold tracking-[0.15em] text-[#7dfcff]">SHOOT</span>
                <span className="keycap px-4">SPACE</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12px] font-semibold tracking-[0.15em] text-[#7dfcff]">SPRINT</span>
                <span className="keycap px-3">SHIFT</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12px] font-semibold tracking-[0.15em] text-[#7dfcff]">PAUSE</span>
                <span className="keycap">P</span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-dashed border-[#1d3a63] flex items-start gap-2.5 text-[12px] text-[#8fb0cf] leading-snug">
              <BootIcon size={15} className="text-[#ffc531] shrink-0 mt-0.5" />
              <span>
                On touch screens: a <b className="text-[#7dfcff]">stick</b> appears where you press
                on the left — plus <b className="text-[#ffc531]">KICK</b> and{" "}
                <b className="text-[#b8ff2e]">RUN</b> pads on the right.
              </span>
            </div>

            <div className="mt-4 pt-3 border-t border-dashed border-[#1d3a63] space-y-1.5">
              <div className="flex items-center gap-2.5 text-[12px] text-[#d7e9f7]">
                <span className="w-3.5 h-3.5 rounded-full bg-[#DC052D] border border-white/80 shadow-[0_0_8px_#DC052D]" />
                FC BAYERN #10 — you in red &amp; white
              </div>
              <div className="flex items-center gap-2.5 text-[12px] text-[#d7e9f7]">
                <span className="w-3.5 h-3.5 rounded-full bg-[#0f3d7a] border border-[#2ee6ff] shadow-[0_0_8px_#2ee6ff]" />
                RIVALS — navy &amp; cyan, faster every division
              </div>
              <div className="flex items-center gap-2.5 text-[12px] text-[#d7e9f7]">
                <span className="w-3.5 h-3.5 rounded-full bg-[#d8ff38] shadow-[0_0_8px_#d8ff38]" />
                KEEPERS — padded gloves, both ends
              </div>
              <div className="flex items-center gap-2.5 text-[12px] text-[#8fb0cf]">
                <BoltIcon size={14} className="text-[#b8ff2e] shrink-0" />
                Tip: no ball nearby? KICK becomes a dash.
              </div>
            </div>
          </div>
        </div>
        <div className="panel-stripe h-2.5 opacity-80" />
      </div>
    </Overlay>
  );
}

/* ---------------- PAUSE ---------------- */
export function PauseScreen({
  onResume,
  onRestart,
  onMenu,
}: {
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
}) {
  return (
    <Overlay dim={0.72}>
      <div className="panel w-full max-w-md overlay-in text-center p-7 sm:p-9 my-auto">
        <div className="font-display text-[11px] tracking-[0.4em] text-[#7dfcff] mb-1">
          THE REF HAS STOPPED PLAY
        </div>
        <h2 className="font-display text-5xl text-[#eaf6ff] title-glow mb-6">PAUSED</h2>
        <div className="flex flex-col gap-3">
          <button className="btn btn-gold" onClick={onResume}>
            <PlayIcon size={16} />
            <span>RESUME</span>
          </button>
          <button className="btn btn-cyan" onClick={onRestart}>
            <RestartIcon size={16} />
            <span>RESTART RUN</span>
          </button>
          <button className="btn btn-ghost" onClick={onMenu}>
            <HomeIcon size={16} />
            <span>QUIT TO MENU</span>
          </button>
        </div>
        <div className="mt-6 text-[11px] tracking-[0.15em] text-[#5d7ea3] font-semibold">
          P / ESC TO RESUME
        </div>
      </div>
    </Overlay>
  );
}

/* ---------------- LEVEL CLEAR ---------------- */
export function ClearScreen({ snap, onNext }: { snap: Snapshot; onNext: () => void }) {
  const info = snap.clear;
  if (!info) return null;
  return (
    <Overlay dim={0.66}>
      <div className="panel w-full max-w-lg overlay-in my-auto">
        <LedStrip />
        <div className="p-6 sm:p-8 text-center">
          <div className="flex justify-center mb-2">
            <BayernLogo size={54} stars className="drop-shadow-[0_0_14px_rgba(220,5,45,0.6)]" />
          </div>
          <div className="font-display text-[11px] tracking-[0.4em] text-[#b8ff2e] mb-1">
            FULL TIME — {info.name}
          </div>
          <h2
            className="font-display text-5xl sm:text-6xl text-[#ffc531] mb-1"
            style={{ textShadow: "0 0 26px rgba(255,197,49,0.5), 0 5px 0 rgba(3,8,20,0.9)" }}
          >
            MATCH WON
          </h2>
          {info.newBest && (
            <div className="pop-in inline-block hud-chip px-3 py-1 mt-2 font-display text-[12px] tracking-[0.2em] text-[#b8ff2e]">
              NEW BEST SCORE
            </div>
          )}

          <div className="mt-5 text-left bg-[#081226cc] border-2 border-[#1d3a63] p-4">
            <div className="stat-row">
              <span className="text-[12px] tracking-[0.18em] text-[#7dfcff] font-semibold">GOALS</span>
              <span className="hud-num text-lg text-[#eaf6ff]">{info.goals}</span>
            </div>
            <div className="stat-row">
              <span className="text-[12px] tracking-[0.18em] text-[#7dfcff] font-semibold">TIME BONUS</span>
              <span className="hud-num text-lg text-[#b8ff2e]">+{info.timeBonus}</span>
            </div>
            <div className="stat-row">
              <span className="text-[12px] tracking-[0.18em] text-[#7dfcff] font-semibold">SQUAD BONUS</span>
              <span className="hud-num text-lg text-[#b8ff2e]">+{info.crewBonus}</span>
            </div>
            <div className="flex justify-between items-baseline pt-3">
              <span className="font-display text-[12px] tracking-[0.25em] text-[#ffc531]">TOTAL</span>
              <span
                className="hud-num text-3xl text-[#ffc531]"
                style={{ textShadow: "0 0 16px rgba(255,197,49,0.55)" }}
              >
                {info.total}
              </span>
            </div>
          </div>

          <button className="btn btn-gold text-lg px-8 py-3.5 mt-6" onClick={onNext}>
            <span>NEXT MATCH</span>
            <ChevronRightIcon size={18} />
          </button>
          <div className="mt-3 text-[11px] tracking-[0.15em] text-[#5d7ea3] font-semibold">
            DIVISION {info.level + 1} — THE RIVALS GET FASTER · +1 LIFE RESTORED
          </div>
        </div>
        <div className="panel-stripe h-2.5 opacity-80" />
      </div>
    </Overlay>
  );
}

/* ---------------- GAME OVER ---------------- */
export function OverScreen({
  snap,
  onRestart,
  onMenu,
}: {
  snap: Snapshot;
  onRestart: () => void;
  onMenu: () => void;
}) {
  const info = snap.over;
  return (
    <Overlay dim={0.75}>
      <div className="panel w-full max-w-lg overlay-in my-auto text-center p-7 sm:p-9">
        <div
          className="font-display text-[11px] tracking-[0.4em] text-[#ff8ab8] mb-1"
        >
          {info ? `${info.name} — DIVISION ${info.level}` : "FULL TIME"}
        </div>
        <h2
          className="font-display text-5xl sm:text-6xl text-[#ff4757] mb-2"
          style={{ textShadow: "0 0 26px rgba(255,71,87,0.45), 0 5px 0 rgba(3,8,20,0.9)" }}
        >
          FULL TIME
        </h2>
        <p className="text-sm text-[#b8d4ea]">
          {info?.reason === "lives"
            ? "Three shipped. The rivals take the tie and the terrace goes quiet."
            : "The clock beat you to the target. So close you could hear the net ripple."}
        </p>

        <div className="mt-5 bg-[#081226cc] border-2 border-[#1d3a63] p-4 text-left">
          <div className="flex justify-between items-baseline">
            <span className="font-display text-[12px] tracking-[0.25em] text-[#ffc531]">FINAL SCORE</span>
            <span
              className="hud-num text-4xl text-[#ffc531]"
              style={{ textShadow: "0 0 18px rgba(255,197,49,0.55)" }}
            >
              {snap.score}
            </span>
          </div>
          <div className="stat-row mt-2">
            <span className="text-[12px] tracking-[0.18em] text-[#7dfcff] font-semibold">BEST</span>
            <span className="hud-num text-lg text-[#eaf6ff]">
              {snap.best}
              {info?.newBest && (
                <span className="ml-2 text-[10px] tracking-[0.2em] text-[#b8ff2e] font-display">NEW!</span>
              )}
            </span>
          </div>
          <div className="stat-row">
            <span className="text-[12px] tracking-[0.18em] text-[#7dfcff] font-semibold">REACHED</span>
            <span className="hud-num text-lg text-[#eaf6ff]">
              DIV {info?.level ?? snap.level}
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button className="btn btn-gold text-lg px-7 py-3" onClick={onRestart}>
            <RestartIcon size={17} />
            <span>PLAY AGAIN</span>
          </button>
          <button className="btn btn-ghost" onClick={onMenu}>
            <HomeIcon size={16} />
            <span>MENU</span>
          </button>
        </div>
      </div>
    </Overlay>
  );
}

/* ---------------- GOAL / KICKOFF BANNER ---------------- */
export function GoalFlash({ snap }: { snap: Snapshot }) {
  const f = snap.flash;
  if (!f.id) return null;
  const show = snap.phase === "goal" || snap.phase === "kickoff";
  if (!show) return null;
  const color =
    f.tone === "gold" ? "#ffc531" : f.tone === "red" ? "#ff4757" : "#2ee6ff";
  return (
    <div className="absolute inset-0 z-[25] flex flex-col items-center justify-center pointer-events-none">
      <div
        key={f.id}
        className="goal-banner text-center"
        style={{
          color,
          fontSize: "clamp(3rem, 11vw, 7rem)",
          lineHeight: 1,
          textShadow: `0 0 34px ${color}88, 4px 4px 0 rgba(3,8,20,0.9), -2px -2px 0 rgba(255,255,255,0.25)`,
        }}
      >
        {f.text}
        {f.sub && (
          <div
            className="mt-2 text-[clamp(0.9rem,2.6vw,1.4rem)] tracking-[0.3em] text-[#eaf6ff]"
            style={{ textShadow: "0 2px 0 rgba(3,8,20,0.9)" }}
          >
            {f.sub}
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------------- DESKTOP HINT ---------------- */
export function DesktopHint({ snap }: { snap: Snapshot }) {
  const show =
    !snap.isTouch && (snap.phase === "playing" || snap.phase === "kickoff");
  if (!show) return null;
  return (
    <div className="absolute bottom-2.5 inset-x-0 z-10 flex justify-center pointer-events-none">
      <div className="hud-chip px-4 py-1.5 flex items-center gap-3 text-[11px] tracking-[0.12em] text-[#8fb0cf] font-semibold">
        <span className="flex items-center gap-1">
          <span className="keycap" style={{ minWidth: 22, height: 22 }}>W</span>
          <span className="keycap" style={{ minWidth: 22, height: 22 }}>A</span>
          <span className="keycap" style={{ minWidth: 22, height: 22 }}>S</span>
          <span className="keycap" style={{ minWidth: 22, height: 22 }}>D</span>
          MOVE
        </span>
        <span className="flex items-center gap-1">
          <span className="keycap" style={{ height: 22 }}>SPACE</span>
          SHOOT / DASH
        </span>
        <span className="flex items-center gap-1">
          <span className="keycap" style={{ height: 22 }}>SHIFT</span>
          SPRINT
        </span>
        <span className="hide-sm flex items-center gap-1">
          <span className="keycap" style={{ minWidth: 22, height: 22 }}>P</span>
          PAUSE
        </span>
      </div>
    </div>
  );
}
