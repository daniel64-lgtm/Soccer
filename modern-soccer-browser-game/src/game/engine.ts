import { SFX } from "./audio";
import {
  PITCH_W as W,
  PITCH_H as H,
  MARGIN,
  GOAL_HALF,
  GOAL_DEPTH,
  BALL_R,
  PLAYER_R,
  levelCfg,
  type LevelCfg,
} from "./config";

const TW = W + MARGIN * 2;
const TH = H + MARGIN * 2;
const TAU = Math.PI * 2;
const BOX_D = 165;
const BOX_H = 403;
const GA_D = 55;
const GA_H = 183;
const SPOT = 110;
const ARC_R = 92;

export type Phase = "menu" | "kickoff" | "playing" | "goal" | "clear" | "over" | "paused";
export type Tone = "gold" | "red" | "cyan";

export interface FlashInfo {
  id: number;
  text: string;
  sub: string;
  tone: Tone;
}

export interface ClearInfo {
  name: string;
  level: number;
  goals: number;
  timeBonus: number;
  crewBonus: number;
  total: number;
  newBest: boolean;
}

export interface OverInfo {
  reason: "time" | "lives";
  level: number;
  name: string;
  newBest: boolean;
}

export interface Snapshot {
  phase: Phase;
  score: number;
  best: number;
  level: number;
  levelName: string;
  time: number;
  totalTime: number;
  lives: number;
  goalsFor: number;
  goalsAgainst: number;
  target: number;
  streak: number;
  stamina: number;
  muted: boolean;
  isTouch: boolean;
  flash: FlashInfo;
  clear: ClearInfo | null;
  over: OverInfo | null;
}

interface Ent {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  team: 0 | 1;
  keeper: boolean;
  ai: boolean;
  fx: number;
  fy: number;
  kickCd: number;
  lunge: number;
  stride: number;
  kickAnim: number;
  num: number;
  homeX: number;
  homeY: number;
  jitter: number;
}

interface Particle {
  kind: "spark" | "confetti" | "ring" | "puff";
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  life: number;
  size: number;
  color: string;
  rot: number;
  vr: number;
  grav: number;
}

interface FloatText {
  x: number;
  y: number;
  txt: string;
  color: string;
  t: number;
  life: number;
}

interface Spectator {
  x: number;
  y: number;
  side: "top" | "bottom" | "left" | "right";
  ang: number;
  ph: number;
  shirt: string;
  skin: string;
  hair: string;
  prop: "none" | "scarf" | "flag";
  propCol: string;
  home: boolean;
}

interface CameraFlash {
  x: number;
  y: number;
  t: number;
  life: number;
  size: number;
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const hypot = Math.hypot;

const HOME_SHIRTS = [
  "#DC052D",
  "#DC052D",
  "#DC052D",
  "#b80425",
  "#f4f7ff",
  "#f4f7ff",
  "#0066B2",
  "#13294b",
  "#ffc531",
];
const AWAY_SHIRTS = [
  "#0f4c99",
  "#0f4c99",
  "#1664c4",
  "#2ee6ff",
  "#e8f7ff",
  "#0a254d",
];
const FAN_SKINS = ["#f2c59f", "#e5ad82", "#cc8f60", "#f6d5b8", "#9f6840"];
const FAN_HAIRS = ["#1f1510", "#4a3220", "#141416", "#b88a44", "#5c3b24", "#d6c8b8"];
const CHEER_WORDS = ["TOR!!", "MIA SAN MIA!", "JAAA!", "OLE! OLE!", "BAYERN!"];
const LED_MSGS = [
  "FC BAYERN MÜNCHEN",
  "MIA SAN MIA",
  "GOLAZO!",
  "NEON LEAGUE NIGHTS",
  "GOLDEN BOOT RACE",
  "TOP BINS ONLY",
  "STERN DES SÜDENS",
  "DIVISION RIVALS",
];

const AI_SPOTS: Array<[number, number]> = [
  [0.6, 0.26],
  [0.6, 0.74],
  [0.74, 0.5],
  [0.52, 0.5],
  [0.8, 0.3],
  [0.8, 0.7],
];
const DEMO_SPOTS: Array<[number, number]> = [
  [0.4, 0.26],
  [0.4, 0.74],
  [0.26, 0.5],
];

export class Engine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnap: (s: Snapshot) => void;
  private sfx = new SFX();

  private raf = 0;
  private last = 0;
  private dpr = 1;
  private cw = 0;
  private ch = 0;
  private scale = 1;
  private ox = 0;
  private oy = 0;
  private pitchLayer: HTMLCanvasElement | null = null;
  private ro: ResizeObserver | null = null;
  private destroyed = false;

  phase: Phase = "menu";
  private prevPhase: Phase = "playing";

  // input
  private keys = new Set<string>();
  private touchX = 0;
  private touchY = 0;
  private sprintTouch = false;
  private kickBuf = 0;

  // entities
  private user: Ent | null = null;
  private fielders: Ent[] = [];
  private keepers: Ent[] = [];
  private ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, spin: 0, trail: [] as Array<{ x: number; y: number; t: number }> };

  // match state
  private level = 1;
  private cfg: LevelCfg = levelCfg(1);
  private score = 0;
  private best = 0;
  private lives = 3;
  private goalsFor = 0;
  private goalsAgainst = 0;
  private target = 2;
  private timeLeft = 75;
  private totalTime = 75;
  private streak = 0;
  private stamina = 1;
  private goalScored = false;

  // fx state
  private particles: Particle[] = [];
  private floats: FloatText[] = [];
  private shake = 0;
  private excite = 0;
  private goalGlow = 0;
  private lastGoalTeam: 0 | 1 = 0;
  private netRipple = 0;
  private netSide: "left" | "right" = "left";
  private kickJust = 0;
  private tGlobal = 0;
  private kickoffT = 0;
  private celebrateT = 0;
  private flashId = 0;
  private flash: FlashInfo = { id: 0, text: "", sub: "", tone: "gold" };
  private clearInfo: ClearInfo | null = null;
  private overInfo: OverInfo | null = null;
  private crowd: Spectator[] = [];
  private camFlashes: CameraFlash[] = [];
  private lastSnapKey = "";
  isTouch = false;

  constructor(canvas: HTMLCanvasElement, onSnap: (s: Snapshot) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d context");
    this.ctx = ctx;
    this.onSnap = onSnap;
    try {
      this.best = Number(localStorage.getItem("golazo.best") ?? 0) || 0;
    } catch {
      this.best = 0;
    }
  }

  // ---------------- lifecycle ----------------
  init() {
    this.isTouch =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(pointer: coarse)").matches || "ontouchstart" in window);
    window.addEventListener("keydown", this.onKeyDown, { passive: false });
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("visibilitychange", this.onVis);
    window.addEventListener("touchstart", this.onFirstTouch, { passive: true });
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.canvas);
    try {
      void document.fonts?.load('11px "Russo One"');
      void document.fonts?.load('700 10px "Chakra Petch"');
    } catch {
      /* fonts will swap in lazily */
    }
    this.buildCrowd();
    this.resize();
    this.setupDemo();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    this.emit(true);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("visibilitychange", this.onVis);
    window.removeEventListener("touchstart", this.onFirstTouch);
    this.ro?.disconnect();
  }

  private onFirstTouch = () => {
    if (!this.isTouch) {
      this.isTouch = true;
      this.emit(true);
    }
  };

  private onBlur = () => this.autoPause();
  private onVis = () => {
    if (document.hidden) this.autoPause();
  };
  private autoPause() {
    if (this.phase === "playing" || this.phase === "kickoff") this.togglePause();
  }

  // ---------------- input ----------------
  private onKeyDown = (e: KeyboardEvent) => {
    const c = e.code;
    if (
      c === "Space" ||
      c === "ArrowUp" ||
      c === "ArrowDown" ||
      c === "ArrowLeft" ||
      c === "ArrowRight"
    ) {
      e.preventDefault();
    }
    if (e.repeat) return;
    this.keys.add(c);
    if (c === "Space") this.pressKick();
    if (c === "KeyP" || c === "Escape") this.togglePause();
    if (c === "Enter") {
      if (this.phase === "menu") this.startMatch();
      else if (this.phase === "clear") this.nextLevel();
      else if (this.phase === "over") this.restart();
    }
    this.sfx.ensure();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  pressKick() {
    this.kickBuf = 0.18;
    this.sfx.ensure();
  }

  setTouchMove(x: number, y: number) {
    this.touchX = clamp(x, -1, 1);
    this.touchY = clamp(y, -1, 1);
  }

  setSprint(b: boolean) {
    this.sprintTouch = b;
  }

  toggleMute() {
    this.sfx.ensure();
    this.sfx.setMuted(!this.sfx.muted);
    this.emit(true);
  }

  togglePause() {
    if (this.phase === "playing" || this.phase === "kickoff") {
      this.prevPhase = this.phase;
      this.phase = "paused";
      this.sfx.click();
    } else if (this.phase === "paused") {
      this.phase = this.prevPhase;
      this.sfx.click();
      this.last = performance.now();
    }
    this.emit(true);
  }

  resume() {
    if (this.phase === "paused") this.togglePause();
  }

  // ---------------- match flow ----------------
  startMatch() {
    this.sfx.ensure();
    this.sfx.click();
    this.score = 0;
    this.lives = 3;
    this.streak = 0;
    this.level = 1;
    this.clearInfo = null;
    this.overInfo = null;
    this.setupLevel();
  }

  restart() {
    this.startMatch();
  }

  nextLevel() {
    this.sfx.ensure();
    this.sfx.click();
    this.level += 1;
    this.lives = Math.min(3, this.lives + 1);
    this.setupLevel();
  }

  toMenu() {
    this.sfx.click();
    this.setupDemo();
    this.emit(true);
  }

  private setupLevel() {
    this.cfg = levelCfg(this.level);
    this.goalsFor = 0;
    this.goalsAgainst = 0;
    this.target = this.cfg.target;
    this.timeLeft = this.cfg.time;
    this.totalTime = this.cfg.time;
    this.spawn(this.cfg, false);
    this.startKickoff();
  }

  private setupDemo() {
    this.phase = "menu";
    this.cfg = levelCfg(3);
    this.spawn(this.cfg, true);
    this.ball.x = W / 2;
    this.ball.y = H / 2;
    this.ball.vx = rand(-80, 80);
    this.ball.vy = rand(-80, 80);
    this.particles = [];
    this.floats = [];
  }

  private makeEnt(x: number, y: number, team: 0 | 1, ai: boolean, keeper: boolean, num: number): Ent {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      r: PLAYER_R,
      team,
      keeper,
      ai,
      fx: team === 0 ? 1 : -1,
      fy: 0,
      kickCd: 0,
      lunge: 0,
      stride: rand(0, TAU),
      kickAnim: 0,
      num,
      homeX: x,
      homeY: y,
      jitter: rand(0, TAU),
    };
  }

  private spawn(cfg: LevelCfg, demo: boolean) {
    this.fielders = [];
    this.keepers = [
      this.makeEnt(24, H / 2, 0, true, true, 1),
      this.makeEnt(W - 24, H / 2, 1, true, true, 1),
    ];
    let num = 2;
    if (demo) {
      for (const [fx, fy] of DEMO_SPOTS) this.fielders.push(this.makeEnt(fx * W, fy * H, 0, true, false, num++));
      this.user = null;
    } else {
      this.user = this.makeEnt(W * 0.3, H / 2, 0, false, false, 10);
    }
    for (let i = 0; i < cfg.ai; i++) {
      const [fx, fy] = AI_SPOTS[i % AI_SPOTS.length];
      this.fielders.push(this.makeEnt(fx * W, fy * H, 1, true, false, num++));
    }
    this.resetBall();
    this.resetPositions();
  }

  private resetBall() {
    this.ball.x = W / 2;
    this.ball.y = H / 2;
    this.ball.vx = 0;
    this.ball.vy = 0;
    this.ball.trail = [];
    this.goalScored = false;
  }

  private resetPositions() {
    const all = [...this.fielders, ...this.keepers];
    if (this.user) all.push(this.user);
    for (const p of all) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.kickCd = 0;
      p.lunge = 0;
      p.kickAnim = 0;
      p.fx = p.team === 0 ? 1 : -1;
      p.fy = 0;
    }
  }

  private startKickoff() {
    this.resetBall();
    this.resetPositions();
    this.phase = "kickoff";
    this.kickoffT = 1.15;
    this.setFlash("KICK OFF", this.cfg.name, "cyan");
    this.sfx.whistle(1);
    this.emit(true);
  }

  private setFlash(text: string, sub: string, tone: Tone) {
    this.flashId += 1;
    this.flash = { id: this.flashId, text, sub, tone };
  }

  private addFloat(x: number, y: number, txt: string, color: string) {
    this.floats.push({ x, y, txt, color, t: 0, life: 1.4 });
  }

  private finishGame(reason: "time" | "lives") {
    const newBest = this.score > this.best;
    if (newBest) {
      this.best = this.score;
      try {
        localStorage.setItem("golazo.best", String(this.best));
      } catch {
        /* ignore */
      }
    }
    this.overInfo = { reason, level: this.level, name: this.cfg.name, newBest };
    this.phase = "over";
    this.setFlash("FULL TIME", "", "red");
    this.sfx.gameover();
    this.emit(true);
  }

  private onGoal(scoringTeam: 0 | 1) {
    if (this.goalScored) return;
    this.goalScored = true;
    this.phase = "goal";
    this.celebrateT = 1.9;
    this.netSide = scoringTeam === 0 ? "right" : "left";
    this.netRipple = 1;
    this.excite = 1.35;
    this.goalGlow = 1;
    this.lastGoalTeam = scoringTeam;
    this.shake = 15;
    // burst of camera flashes around the stands
    for (let i = 0; i < 16; i++) this.spawnCamFlash();
    const gx = scoringTeam === 0 ? W : 0;
    const colors = scoringTeam === 0
      ? ["#DC052D", "#ffffff", "#0066B2", "#ffc531"]
      : ["#2ee6ff", "#0066B2", "#ffc531", "#ffffff"];
    this.confetti(gx, H / 2, colors, 90);
    this.particles.push({
      kind: "ring", x: gx, y: H / 2, vx: 0, vy: 0, t: 0, life: 0.55,
      size: 20, color: colors[0], rot: 0, vr: 0, grav: 0,
    });

    if (this.phase === "goal" && this.user === null) {
      // demo attract mode — quiet celebration
      this.celebrateT = 0.8;
      return;
    }

    if (scoringTeam === 0) {
      this.goalsFor += 1;
      this.streak += 1;
      const mult = Math.min(this.streak, 5);
      const pts = 100 * mult;
      this.score += pts;
      this.setFlash("GOAL!!!", mult > 1 ? `+${pts}  STREAK ×${mult}` : `+${pts}`, "gold");
      this.addFloat(clamp(this.ball.x, 60, W - 60), this.ball.y - 30, `+${pts}`, "#ffc531");
      // jubilant fan cheers popping up from the stadium stands
      const spots: Array<[number, number]> = [
        [rand(150, 420), -66],
        [rand(600, 900), -66],
        [rand(180, 860), H + 68],
        [-76, rand(140, H - 140)],
      ];
      for (const [cx, cy] of spots) {
        const word = CHEER_WORDS[Math.floor(rand(0, CHEER_WORDS.length))];
        this.addFloat(cx, cy, word, Math.random() < 0.5 ? "#ffffff" : "#ffc531");
      }
      this.sfx.goal();
    } else {
      this.goalsAgainst += 1;
      this.lives = Math.max(0, this.lives - 1);
      this.streak = 0;
      this.setFlash("CONCEDED", this.lives > 0 ? `${this.lives} ${this.lives === 1 ? "LIFE" : "LIVES"} LEFT` : "THAT'S THE LOT", "red");
      this.sfx.concede();
    }
    this.emit(true);
  }

  private afterGoal() {
    if (this.user === null) {
      this.setupDemo();
      return;
    }
    if (this.goalsFor >= this.target) {
      const timeBonus = Math.ceil(this.timeLeft) * 10;
      const crewBonus = this.lives * 250;
      this.score += timeBonus + crewBonus;
      const newBest = this.score > this.best;
      if (newBest) {
        this.best = this.score;
        try {
          localStorage.setItem("golazo.best", String(this.best));
        } catch {
          /* ignore */
        }
      }
      this.clearInfo = {
        name: this.cfg.name,
        level: this.level,
        goals: this.goalsFor,
        timeBonus,
        crewBonus,
        total: this.score,
        newBest,
      };
      this.phase = "clear";
      this.excite = 1.4;
      this.goalGlow = 1;
      this.lastGoalTeam = 0;
      this.confetti(W / 2, H / 2, ["#DC052D", "#ffffff", "#0066B2", "#ffc531", "#b8ff2e"], 150);
      for (let i = 0; i < 20; i++) this.spawnCamFlash();
      this.sfx.levelup();
    } else if (this.lives <= 0) {
      this.finishGame("lives");
    } else if (this.timeLeft <= 0) {
      this.finishGame("time");
    } else {
      this.startKickoff();
    }
    this.emit(true);
  }

  private fullTime() {
    this.finishGame("time");
  }

  // ---------------- main loop ----------------
  private frame = (now: number) => {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.frame);
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.05) dt = 0.05;
    if (dt > 0) this.update(dt);
    this.render();
  };

  private update(dt: number) {
    switch (this.phase) {
      case "menu":
        this.tGlobal += dt;
        this.decayFx(dt);
        this.updateParticles(dt);
        this.sim(dt);
        break;
      case "kickoff":
        this.tGlobal += dt;
        this.decayFx(dt);
        this.updateParticles(dt);
        this.kickoffT -= dt;
        if (this.kickoffT <= 0) {
          this.phase = "playing";
          this.emit(true);
        }
        break;
      case "playing":
        this.tGlobal += dt;
        this.decayFx(dt);
        this.updateParticles(dt);
        this.timeLeft -= dt;
        this.sim(dt);
        if (this.timeLeft <= 0 && this.phase === "playing") {
          this.timeLeft = 0;
          this.fullTime();
        }
        break;
      case "goal":
        this.tGlobal += dt;
        this.decayFx(dt);
        this.updateParticles(dt);
        this.celebrateT -= dt;
        if (this.celebrateT <= 0) this.afterGoal();
        break;
      case "clear":
        this.tGlobal += dt;
        this.excite = Math.max(0.85, this.excite);
        this.goalGlow = 0.65 + 0.35 * Math.sin(this.tGlobal * 6);
        this.updateCamFlashes(dt);
        this.updateParticles(dt);
        break;
      default:
        break;
    }
    this.emit(false);
  }

  private decayFx(dt: number) {
    this.shake *= Math.exp(-dt * 4.5);
    if (this.shake < 0.1) this.shake = 0;
    // crowd builds tension when the ball enters either penalty area
    if (this.phase === "playing") {
      const inBox = this.ball.x < BOX_D + 40 || this.ball.x > W - BOX_D - 40;
      if (inBox && this.excite < 0.38) {
        this.excite = Math.min(0.38, this.excite + dt * 0.6);
      }
    }
    this.excite *= Math.exp(-dt * 0.58);
    this.goalGlow *= Math.exp(-dt * 0.85);
    this.netRipple *= Math.exp(-dt * 1.8);
    this.kickBuf -= dt;
    this.kickJust -= dt;
    this.updateCamFlashes(dt);
  }

  private spawnCamFlash() {
    if (this.crowd.length === 0) return;
    const fan = this.crowd[Math.floor(rand(0, this.crowd.length))];
    this.camFlashes.push({
      x: fan.x + rand(-4, 4),
      y: fan.y + rand(-4, 4),
      t: 0,
      life: rand(0.14, 0.28),
      size: rand(8, 16),
    });
  }

  private updateCamFlashes(dt: number) {
    const rate = 2.8 + this.excite * 18;
    if (Math.random() < dt * rate) this.spawnCamFlash();
    for (let i = this.camFlashes.length - 1; i >= 0; i--) {
      const fl = this.camFlashes[i];
      fl.t += dt;
      if (fl.t >= fl.life) this.camFlashes.splice(i, 1);
    }
    if (this.camFlashes.length > 36) this.camFlashes.splice(0, this.camFlashes.length - 36);
  }

  // ---------------- simulation ----------------
  private chaserOf(team: 0 | 1): Ent | null {
    let bestE: Ent | null = null;
    let bestD = Infinity;
    for (const p of this.fielders) {
      if (p.team !== team) continue;
      const d = hypot(p.x - this.ball.x, p.y - this.ball.y);
      if (d < bestD) {
        bestD = d;
        bestE = p;
      }
    }
    return bestE;
  }

  private sim(dt: number) {
    const subs = 2;
    const h = dt / subs;
    const demo = this.user === null;
    const chaser0 = demo ? this.chaserOf(0) : null;
    const chaser1 = this.chaserOf(1);

    // ---- control pass ----
    if (this.user && !demo) this.controlUser(this.user, dt);
    for (const p of this.fielders) {
      const chaser = p.team === 0 ? chaser0 : chaser1;
      this.steerAI(p, dt, chaser === p);
    }
    for (const k of this.keepers) this.steerKeeper(k, dt);

    // ---- integrate ----
    for (let s = 0; s < subs; s++) {
      const all = [...this.fielders, ...this.keepers];
      if (this.user) all.push(this.user);
      for (const p of all) {
        p.x += p.vx * h;
        p.y += p.vy * h;
        const spd = hypot(p.vx, p.vy);
        if (spd > 14) p.stride += spd * h * 0.095;
        if (p.kickAnim > 0) p.kickAnim = Math.max(0, p.kickAnim - h * 4.5);
        if (p.keeper) {
          const minX = p.team === 0 ? 8 : W - GOAL_DEPTH - 6;
          const maxX = p.team === 0 ? GOAL_DEPTH + 22 : W - 8;
          p.x = clamp(p.x, minX, maxX);
          p.y = clamp(p.y, H / 2 - GOAL_HALF - 26, H / 2 + GOAL_HALF + 26);
        } else {
          p.x = clamp(p.x, p.r, W - p.r);
          p.y = clamp(p.y, p.r, H - p.r);
        }
      }
      // player-player separation
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) {
          const a = all[i];
          const b = all[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = hypot(dx, dy);
          const min = a.r + b.r - 2;
          if (d > 0.001 && d < min) {
            const push = (min - d) / 2;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }
      this.stepBall(h);
    }

    // ball trail
    const bs = hypot(this.ball.vx, this.ball.vy);
    this.ball.spin += (bs * dt) / BALL_R;
    if (bs > 250) {
      this.ball.trail.push({ x: this.ball.x, y: this.ball.y, t: 0 });
      if (this.ball.trail.length > 10) this.ball.trail.shift();
    }
    for (const tr of this.ball.trail) tr.t += dt;
    while (this.ball.trail.length && this.ball.trail[0].t > 0.22) this.ball.trail.shift();
  }

  private moveToward(cur: number, target: number, maxDelta: number) {
    if (target > cur) return Math.min(target, cur + maxDelta);
    return Math.max(target, cur - maxDelta);
  }

  private controlUser(u: Ent, dt: number) {
    u.kickCd -= dt;
    u.lunge -= dt;
    let kx = (this.keys.has("KeyD") || this.keys.has("ArrowRight") ? 1 : 0) -
      (this.keys.has("KeyA") || this.keys.has("ArrowLeft") ? 1 : 0) + this.touchX;
    let ky = (this.keys.has("KeyS") || this.keys.has("ArrowDown") ? 1 : 0) -
      (this.keys.has("KeyW") || this.keys.has("ArrowUp") ? 1 : 0) + this.touchY;
    kx = clamp(kx, -1, 1);
    ky = clamp(ky, -1, 1);
    const mag = hypot(kx, ky);
    if (mag > 1) {
      kx /= mag;
      ky /= mag;
    }

    const wantSprint = (this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") || this.sprintTouch) && mag > 0.05;
    let sprinting = false;
    if (wantSprint && this.stamina > 0.02) {
      sprinting = true;
      this.stamina = Math.max(0, this.stamina - dt * 0.42);
      if (Math.random() < dt * 22) {
        this.particles.push({
          kind: "puff", x: u.x - u.fx * 14, y: u.y - u.fy * 14,
          vx: -u.fx * 40 + rand(-20, 20), vy: -u.fy * 40 + rand(-20, 20),
          t: 0, life: 0.4, size: rand(4, 8), color: "rgba(184,255,46,0.5)", rot: 0, vr: 0, grav: 0,
        });
      }
    } else {
      this.stamina = Math.min(1, this.stamina + dt * 0.24);
    }

    const maxSp = sprinting ? 335 : 222;
    const accel = 1500;
    if (mag > 0.05) {
      u.vx = this.moveToward(u.vx, kx * maxSp, accel * dt);
      u.vy = this.moveToward(u.vy, ky * maxSp, accel * dt);
      if (hypot(u.vx, u.vy) > 30) {
        const l = hypot(u.vx, u.vy);
        u.fx = u.vx / l;
        u.fy = u.vy / l;
      }
    } else {
      u.vx *= Math.exp(-dt * 7);
      u.vy *= Math.exp(-dt * 7);
    }

    // kick / dash
    if (this.kickBuf > 0 && u.kickCd <= 0) {
      const d = hypot(this.ball.x - u.x, this.ball.y - u.y);
      if (d < PLAYER_R + BALL_R + 14) {
        let dx = u.fx;
        let dy = u.fy;
        // aim assist: snap toward the rival goal when roughly facing it
        let tx = W - this.ball.x;
        let ty = H / 2 - this.ball.y;
        const tl = hypot(tx, ty) || 1;
        tx /= tl;
        ty /= tl;
        if (dx * tx + dy * ty > 0.72) {
          dx = tx + rand(-0.04, 0.04);
          dy = ty + rand(-0.04, 0.04);
          const nl = hypot(dx, dy) || 1;
          dx /= nl;
          dy /= nl;
        }
        this.doKick(u, dx, dy, 760);
      } else {
        u.vx += u.fx * 235;
        u.vy += u.fy * 235;
        u.kickCd = 0.32;
        this.sfx.dash();
      }
      this.kickBuf = 0;
    }
  }

  private steerAI(p: Ent, dt: number, isChaser: boolean) {
    p.kickCd -= dt;
    p.lunge -= dt;
    const cfg = this.cfg;
    const atkX = p.team === 0 ? W : 0;
    const ownX = p.team === 0 ? 0 : W;
    const ball = this.ball;
    const ballDist = hypot(ball.x - p.x, ball.y - p.y);

    let tx: number;
    let ty: number;
    let sp = cfg.aiSpeed;

    if (isChaser || ballDist < 95) {
      // run onto the ball from behind (relative to the target goal) so contact pushes it forward
      let ax = atkX - ball.x;
      let ay = H / 2 - ball.y;
      const al = hypot(ax, ay) || 1;
      ax /= al;
      ay /= al;
      tx = ball.x - ax * (PLAYER_R + BALL_R - 3);
      ty = ball.y - ay * (PLAYER_R + BALL_R - 3);
      const dGoal = hypot(ball.x - atkX, ball.y - H / 2);
      if (ballDist < PLAYER_R + BALL_R + 10 && p.kickCd <= 0 && dGoal < 480) {
        const err = rand(-1, 1) * cfg.aimError * GOAL_HALF * 2.2;
        let dx = atkX - ball.x;
        let dy = H / 2 + err - ball.y;
        const dl = hypot(dx, dy) || 1;
        this.doKick(p, dx / dl, dy / dl, cfg.kickPower);
      }
    } else {
      tx = ball.x + (ownX - ball.x) * 0.38;
      ty = ball.y + (H / 2 - ball.y) * 0.38 + Math.sin(p.jitter) * 120;
      sp = cfg.aiSpeed * 0.82;
    }

    let dx = tx - p.x;
    let dy = ty - p.y;
    const d = hypot(dx, dy) || 1;
    const dvx = (dx / d) * sp;
    const dvy = (dy / d) * sp;
    const k = 1 - Math.exp(-dt * 5);
    p.vx += (dvx - p.vx) * k;
    p.vy += (dvy - p.vy) * k;
    const vl = hypot(p.vx, p.vy);
    if (vl > 40) {
      p.fx = p.vx / vl;
      p.fy = p.vy / vl;
    }
  }

  private steerKeeper(k: Ent, dt: number) {
    k.kickCd -= dt;
    k.lunge -= dt;
    const cfg = this.cfg;
    const ball = this.ball;
    const homeX = k.team === 0 ? 24 : W - 24;
    const danger = k.team === 0 ? ball.x < W * 0.4 : ball.x > W * 0.6;
    const ty = danger
      ? clamp(ball.y + ball.vy * 0.12, H / 2 - GOAL_HALF + 6, H / 2 + GOAL_HALF - 6)
      : H / 2 + (ball.y - H / 2) * 0.25;
    const tx = danger ? homeX + (ball.x - homeX) * 0.07 : homeX;
    const sp = cfg.keeperSpeed;
    const kk = 1 - Math.exp(-dt * 6);
    k.vx += (clamp((tx - k.x) * 6, -sp, sp) - k.vx) * kk;
    k.vy += (clamp((ty - k.y) * 6, -sp, sp) - k.vy) * kk;

    const d = hypot(ball.x - k.x, ball.y - k.y);
    if (d < PLAYER_R + BALL_R + 13 && k.kickCd <= 0) {
      let dx = (ball.x - k.x) / (d || 1);
      let dy = (ball.y - k.y) / (d || 1);
      dx = k.team === 0 ? Math.max(dx, 0.5) : Math.min(dx, -0.5);
      const nl = hypot(dx, dy) || 1;
      this.doKick(k, dx / nl, dy / nl, 540);
      k.lunge = 0.3;
      this.excite = Math.max(this.excite, 0.48);
      this.sfx.save();
    }
  }

  private doKick(p: Ent, dx: number, dy: number, power: number) {
    this.ball.vx = dx * power;
    this.ball.vy = dy * power;
    p.kickCd = 0.34;
    p.kickAnim = 1;
    this.kickJust = 0.12;
    this.excite = Math.max(this.excite, p.team === 0 ? 0.32 : 0.22);
    this.shake = Math.max(this.shake, 2.5);
    const c = p.team === 0 ? "#ff4d6d" : "#7dfcff";
    for (let i = 0; i < 8; i++) {
      const a = rand(0, TAU);
      const s = rand(50, 320);
      this.particles.push({
        kind: "spark", x: this.ball.x, y: this.ball.y,
        vx: Math.cos(a) * s + dx * 120, vy: Math.sin(a) * s + dy * 120,
        t: 0, life: rand(0.2, 0.45), size: rand(1.5, 3.2), color: c, rot: 0, vr: 0, grav: 0,
      });
    }
    this.sfx.kick();
  }

  private stepBall(h: number) {
    const b = this.ball;
    b.x += b.vx * h;
    b.y += b.vy * h;
    const damp = Math.exp(-h * 0.85);
    b.vx *= damp;
    b.vy *= damp;
    if (hypot(b.vx, b.vy) < 3) {
      b.vx = 0;
      b.vy = 0;
    }

    // touch interactions
    const all = [...this.fielders, ...this.keepers];
    if (this.user) all.push(this.user);
    const cap = this.kickJust > 0 ? 900 : 620;
    for (const p of all) {
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const d = hypot(dx, dy);
      const min = p.r + BALL_R;
      if (d < min && d > 0.0001) {
        const nx = dx / d;
        const ny = dy / d;
        b.x = p.x + nx * min;
        b.y = p.y + ny * min;
        const ps = hypot(p.vx, p.vy);
        let nvx = p.vx * 1.12 + nx * (36 + ps * 0.35);
        let nvy = p.vy * 1.12 + ny * (36 + ps * 0.35);
        const nm = hypot(nvx, nvy);
        if (nm > cap) {
          nvx = (nvx / nm) * cap;
          nvy = (nvy / nm) * cap;
        }
        b.vx = nvx;
        b.vy = nvy;
      }
    }

    // top / bottom walls
    if (b.y < BALL_R) {
      b.y = BALL_R;
      if (b.vy < 0) {
        if (Math.abs(b.vy) > 150) this.sfx.bounce();
        b.vy = -b.vy * 0.72;
      }
    } else if (b.y > H - BALL_R) {
      b.y = H - BALL_R;
      if (b.vy > 0) {
        if (Math.abs(b.vy) > 150) this.sfx.bounce();
        b.vy = -b.vy * 0.72;
      }
    }

    // left / right with goal mouths
    const inMouthL = Math.abs(b.y - H / 2) < GOAL_HALF - 2;
    if (b.x < BALL_R && !inMouthL) {
      b.x = BALL_R;
      if (b.vx < 0) {
        if (Math.abs(b.vx) > 150) this.sfx.bounce();
        b.vx = -b.vx * 0.72;
      }
    }
    if (inMouthL && b.x < BALL_R) {
      if (b.x < -GOAL_DEPTH + BALL_R + 3) {
        b.x = -GOAL_DEPTH + BALL_R + 3;
        b.vx = Math.abs(b.vx) * 0.2;
      }
      b.y = clamp(b.y, H / 2 - GOAL_HALF + BALL_R, H / 2 + GOAL_HALF - BALL_R);
      if (b.x < -6) this.onGoal(1);
    }

    const inMouthR = Math.abs(b.y - H / 2) < GOAL_HALF - 2;
    if (b.x > W - BALL_R && !inMouthR) {
      b.x = W - BALL_R;
      if (b.vx > 0) {
        if (Math.abs(b.vx) > 150) this.sfx.bounce();
        b.vx = -b.vx * 0.72;
      }
    }
    if (inMouthR && b.x > W - BALL_R) {
      if (b.x > W + GOAL_DEPTH - BALL_R - 3) {
        b.x = W + GOAL_DEPTH - BALL_R - 3;
        b.vx = -Math.abs(b.vx) * 0.2;
      }
      b.y = clamp(b.y, H / 2 - GOAL_HALF + BALL_R, H / 2 + GOAL_HALF - BALL_R);
      if (b.x > W + 6) this.onGoal(0);
    }
  }

  // ---------------- particles ----------------
  private confetti(x: number, y: number, colors: string[], n: number) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU);
      const s = rand(90, 480);
      this.particles.push({
        kind: "confetti", x, y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        t: 0, life: rand(0.9, 1.8), size: rand(2.5, 5),
        color: colors[i % colors.length], rot: rand(0, TAU), vr: rand(-9, 9), grav: 240,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.t += dt;
      if (p.t >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.grav * dt;
      const drag = p.kind === "confetti" ? Math.exp(-dt * 1.6) : Math.exp(-dt * 3);
      p.vx *= drag;
      p.vy *= p.kind === "confetti" ? Math.exp(-dt * 0.4) : drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    if (this.particles.length > 420) this.particles.splice(0, this.particles.length - 420);
    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.t += dt;
      if (f.t >= f.life) this.floats.splice(i, 1);
    }
  }

  // ---------------- snapshot ----------------
  private emit(force: boolean) {
    const snap: Snapshot = {
      phase: this.phase,
      score: this.score,
      best: this.best,
      level: this.level,
      levelName: this.cfg.name,
      time: Math.max(0, Math.ceil(this.timeLeft)),
      totalTime: this.totalTime,
      lives: this.lives,
      goalsFor: this.goalsFor,
      goalsAgainst: this.goalsAgainst,
      target: this.target,
      streak: this.streak,
      stamina: Math.round(this.stamina * 20) / 20,
      muted: this.sfx.muted,
      isTouch: this.isTouch,
      flash: this.flash,
      clear: this.clearInfo,
      over: this.overInfo,
    };
    const key = JSON.stringify(snap);
    if (force || key !== this.lastSnapKey) {
      this.lastSnapKey = key;
      this.onSnap(snap);
    }
  }

  // ---------------- rendering ----------------
  private resize() {
    const cw = this.canvas.clientWidth || window.innerWidth;
    const ch = this.canvas.clientHeight || window.innerHeight;
    if (cw === 0 || ch === 0) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(cw * this.dpr);
    this.canvas.height = Math.round(ch * this.dpr);
    this.cw = cw;
    this.ch = ch;
    this.scale = Math.min(cw / TW, ch / TH);
    this.ox = (cw - TW * this.scale) / 2;
    this.oy = (ch - TH * this.scale) / 2;
    this.buildPitchLayer();
  }

  private buildCrowd() {
    this.crowd = [];
    const aisleXs = [60, 290, 525, 760, 990];
    const aisleYs = [120, 340, 560];
    const nearAny = (val: number, list: number[], gap: number) =>
      list.some((a) => Math.abs(val - a) < gap);

    const addFan = (x: number, y: number, side: Spectator["side"], home: boolean, rowIdx: number) => {
      const palette = home ? HOME_SHIRTS : AWAY_SHIRTS;
      const r = Math.random();
      let prop: Spectator["prop"] = "none";
      if (r < (side === "left" ? 0.085 : 0.032) && rowIdx <= 2) prop = "flag";
      else if (r < 0.24) prop = "scarf";
      const propCol = home
        ? Math.random() < 0.72
          ? "#DC052D"
          : "#0066B2"
        : "#2ee6ff";
      this.crowd.push({
        x: x + rand(-2.2, 2.2),
        y: y + rand(-1.5, 1.5),
        side,
        ang: Math.atan2(y - H / 2, x - W / 2),
        ph: rand(0, TAU),
        shirt: palette[Math.floor(rand(0, palette.length))],
        skin: FAN_SKINS[Math.floor(rand(0, FAN_SKINS.length))],
        hair: FAN_HAIRS[Math.floor(rand(0, FAN_HAIRS.length))],
        prop,
        propCol,
        home,
      });
    };

    // North & South main stands (5 tiered rows)
    const nsRows = [53, 66, 79, 92, 105];
    for (let r = 0; r < nsRows.length; r++) {
      const off = nsRows[r];
      for (let x = -42; x <= W + 42; x += 17.5) {
        if (nearAny(x, aisleXs, 13)) continue;
        // North stand (mostly FC Bayern fans, small away pocket on far east)
        if (Math.random() < 0.94) {
          addFan(x, -off, "top", x < W - 80 || Math.random() < 0.35, r);
        }
        // South stand (packed Bayern family & main stand)
        if (Math.random() < 0.94) {
          addFan(x, H + off, "bottom", x < W - 95 || Math.random() < 0.4, r);
        }
      }
    }

    // West Stand — FC Bayern Südkurve (4 packed rows, extra flags & scarves!)
    const ewRows = [60, 74, 88, 102];
    for (let r = 0; r < ewRows.length; r++) {
      const off = ewRows[r];
      for (let y = -16; y <= H + 16; y += 16.5) {
        if (nearAny(y, aisleYs, 13)) continue;
        if (Math.random() < 0.96) addFan(-off, y, "left", true, r);
      }
    }

    // East Stand — Rival Away Sector + mixed home flank
    for (let r = 0; r < ewRows.length; r++) {
      const off = ewRows[r];
      for (let y = -16; y <= H + 16; y += 17.5) {
        if (nearAny(y, aisleYs, 13)) continue;
        const isAway = y > 130 && y < H - 130;
        if (Math.random() < 0.93) addFan(W + off, y, "right", !isAway, r);
      }
    }
  }

  private buildPitchLayer() {
    const res = Math.min(this.scale * this.dpr, 3);
    if (res <= 0) return;
    const layer = document.createElement("canvas");
    layer.width = Math.round(TW * res);
    layer.height = Math.round(TH * res);
    const c = layer.getContext("2d");
    if (!c) return;
    c.setTransform(res, 0, 0, res, MARGIN * res, MARGIN * res);

    // ---- 1) Exterior Stadium Shell (Allianz Arena illuminated night facade) ----
    c.fillStyle = "#040a18";
    c.fillRect(-MARGIN, -MARGIN, TW, TH);

    // Stadium outer concrete & glowing red/white facade ring
    c.fillStyle = "#160a18";
    c.beginPath();
    c.roundRect(-MARGIN + 2, -MARGIN + 2, TW - 4, TH - 4, 34);
    c.fill();
    c.strokeStyle = "rgba(220,5,45,0.65)";
    c.lineWidth = 3;
    c.stroke();

    // Illuminated diamond facade cushions along outer rim
    const drawCushionStrip = (x0: number, y0: number, x1: number, y1: number, horiz: boolean) => {
      const len = horiz ? x1 - x0 : y1 - y0;
      const step = 28;
      const count = Math.floor(len / step);
      for (let i = 0; i < count; i++) {
        const px = horiz ? x0 + i * step : x0;
        const py = horiz ? y0 : y0 + i * step;
        const w = horiz ? step - 3 : 10;
        const h = horiz ? 10 : step - 3;
        const isRed = i % 3 !== 1;
        c.fillStyle = isRed ? "rgba(220,5,45,0.42)" : "rgba(255,255,255,0.2)";
        c.beginPath();
        c.roundRect(px, py, w, h, 3);
        c.fill();
      }
    };
    drawCushionStrip(-MARGIN + 28, -MARGIN + 4, W + MARGIN - 28, -MARGIN + 4, true);
    drawCushionStrip(-MARGIN + 28, H + MARGIN - 14, W + MARGIN - 28, H + MARGIN - 14, true);
    drawCushionStrip(-MARGIN + 4, -MARGIN + 28, -MARGIN + 4, H + MARGIN - 28, false);
    drawCushionStrip(W + MARGIN - 14, -MARGIN + 28, W + MARGIN - 14, H + MARGIN - 28, false);

    // ---- 2) Tiered Concrete Stands ----
    const standBg = "#0c1830";
    c.fillStyle = standBg;
    c.beginPath();
    c.roundRect(-114, -114, W + 228, H + 228, 20);
    c.fill();

    // Stepped seating rows with concrete depth gradient (North & South)
    const nsRows = [46, 59, 72, 85, 98, 111];
    for (let i = 0; i < nsRows.length - 1; i++) {
      const shade = 14 + i * 4;
      // North row tier
      c.fillStyle = `rgb(${shade}, ${shade + 12}, ${shade + 32})`;
      c.fillRect(-112, -nsRows[i + 1], W + 224, nsRows[i + 1] - nsRows[i]);
      // Seat rail accent
      c.fillStyle = "rgba(220,5,45,0.22)";
      c.fillRect(-110, -nsRows[i] - 5, W + 220, 2);
      // South row tier
      c.fillStyle = `rgb(${shade}, ${shade + 12}, ${shade + 32})`;
      c.fillRect(-112, H + nsRows[i], W + 224, nsRows[i + 1] - nsRows[i]);
      c.fillStyle = "rgba(220,5,45,0.22)";
      c.fillRect(-110, H + nsRows[i] + 3, W + 220, 2);
    }

    // Stepped seating rows (West Südkurve & East Away)
    const ewRows = [52, 66, 80, 94, 111];
    for (let i = 0; i < ewRows.length - 1; i++) {
      const shade = 12 + i * 4;
      c.fillStyle = `rgb(${shade + 4}, ${shade + 10}, ${shade + 28})`;
      c.fillRect(-ewRows[i + 1], -46, ewRows[i + 1] - ewRows[i], H + 92);
      c.fillStyle = "rgba(220,5,45,0.26)";
      c.fillRect(-ewRows[i] - 5, -44, 2, H + 88);

      c.fillStyle = `rgb(${shade}, ${shade + 12}, ${shade + 32})`;
      c.fillRect(W + ewRows[i], -46, ewRows[i + 1] - ewRows[i], H + 92);
      c.fillStyle = "rgba(46,230,255,0.22)";
      c.fillRect(W + ewRows[i] + 3, -44, 2, H + 88);
    }

    // Concrete radial stairways / aisles with yellow safety step stripes
    const aisleXs = [60, 290, 525, 760, 990];
    for (const ax of aisleXs) {
      // North stair
      c.fillStyle = "#1c2a44";
      c.fillRect(ax - 7, -112, 14, 66);
      c.fillStyle = "rgba(255,197,49,0.55)";
      for (let sy = -108; sy < -48; sy += 6) c.fillRect(ax - 6, sy, 12, 1.5);
      // South stair
      c.fillStyle = "#1c2a44";
      c.fillRect(ax - 7, H + 46, 14, 66);
      c.fillStyle = "rgba(255,197,49,0.55)";
      for (let sy = H + 50; sy < H + 110; sy += 6) c.fillRect(ax - 6, sy, 12, 1.5);
    }
    const aisleYs = [120, 340, 560];
    for (const ay of aisleYs) {
      // West stair
      c.fillStyle = "#1c2a44";
      c.fillRect(-112, ay - 7, 60, 14);
      c.fillStyle = "rgba(255,197,49,0.55)";
      for (let sx = -108; sx < -54; sx += 6) c.fillRect(sx, ay - 6, 1.5, 12);
      // East stair
      c.fillStyle = "#1c2a44";
      c.fillRect(W + 52, ay - 7, 60, 14);
      c.fillStyle = "rgba(255,197,49,0.55)";
      for (let sx = W + 56; sx < W + 110; sx += 6) c.fillRect(sx, ay - 6, 1.5, 12);
    }

    // ---- 3) Front Parapet Wall & Club Fan Banners ----
    c.fillStyle = "#1a2842";
    c.fillRect(-52, -46, W + 104, 8);
    c.fillRect(-52, H + 38, W + 104, 8);
    c.fillRect(-52, -46, 8, H + 92);
    c.fillRect(W + 44, -46, 8, H + 92);

    const drawBanner = (bx: number, by: number, bw: number, bh: number, bg: string, fg: string, label: string, vertical = false) => {
      c.save();
      c.fillStyle = bg;
      c.fillRect(bx, by, bw, bh);
      c.strokeStyle = "rgba(255,255,255,0.5)";
      c.lineWidth = 0.8;
      c.strokeRect(bx, by, bw, bh);
      c.fillStyle = fg;
      c.font = "800 6.5px 'Chakra Petch', sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      if (vertical) {
        c.translate(bx + bw / 2, by + bh / 2);
        c.rotate(bx < 0 ? Math.PI / 2 : -Math.PI / 2);
        c.fillText(label, 0, 0.5);
      } else {
        c.fillText(label, bx + bw / 2, by + bh / 2 + 0.5);
      }
      c.restore();
    };
    drawBanner(95, -45.5, 160, 7, "#DC052D", "#ffffff", "★ FC BAYERN MÜNCHEN ★");
    drawBanner(325, -45.5, 165, 7, "#ffffff", "#DC052D", "MIA SAN MIA");
    drawBanner(560, -45.5, 165, 7, "#DC052D", "#ffc531", "STERN DES SÜDENS");
    drawBanner(795, -45.5, 160, 7, "#0066B2", "#ffffff", "DEUTSCHER MEISTER");

    drawBanner(95, H + 38.5, 160, 7, "#ffffff", "#DC052D", "MIA SAN MIA");
    drawBanner(325, H + 38.5, 165, 7, "#DC052D", "#ffffff", "★ FC BAYERN MÜNCHEN ★");
    drawBanner(560, H + 38.5, 165, 7, "#0066B2", "#ffffff", "PACK MAS!");
    drawBanner(795, H + 38.5, 160, 7, "#DC052D", "#ffc531", "ALLIANZ NIGHTS");

    drawBanner(-51.5, 155, 7, 150, "#DC052D", "#ffffff", "SÜDKURVE MÜNCHEN", true);
    drawBanner(-51.5, 375, 7, 150, "#ffffff", "#DC052D", "ROT WEISS EIN LEBEN LANG", true);
    drawBanner(W + 44.5, 175, 7, 130, "#0f4c99", "#2ee6ff", "AWAY FANS", true);
    drawBanner(W + 44.5, 375, 7, 130, "#0f4c99", "#ffffff", "RIVAL SECTOR", true);

    // ---- 4) Pitch Perimeter Turf Apron, Players' Tunnel & Team Dugouts ----
    c.fillStyle = "#083d23";
    c.fillRect(-34, -28, W + 68, H + 56);
    c.strokeStyle = "rgba(255,255,255,0.08)";
    c.lineWidth = 1;
    c.strokeRect(-33, -27, W + 66, H + 54);

    // Players' center tunnel on north sideline
    c.fillStyle = "#050b16";
    c.fillRect(W / 2 - 26, -30, 52, 16);
    c.fillStyle = "#DC052D";
    c.fillRect(W / 2 - 26, -30, 52, 3);
    c.strokeStyle = "rgba(255,255,255,0.35)";
    c.strokeRect(W / 2 - 26, -30, 52, 16);

    // Team Dugouts / Benches (North apron)
    const drawDugout = (dx: number, accent: string, label: string) => {
      c.fillStyle = "rgba(4,10,20,0.75)";
      c.fillRect(dx + 2, -23, 124, 13);
      c.fillStyle = "#16243d";
      c.fillRect(dx, -25, 124, 12);
      c.fillStyle = accent;
      c.fillRect(dx, -25, 124, 3);
      // Individual bench seats
      for (let s = 0; s < 8; s++) {
        c.fillStyle = s % 2 === 0 ? accent : "#d9e4f5";
        c.fillRect(dx + 7 + s * 14, -20, 9, 5);
      }
      // Glass roof sheen
      c.fillStyle = "rgba(180,235,255,0.12)";
      c.fillRect(dx, -25, 124, 12);
      c.strokeStyle = "rgba(255,255,255,0.3)";
      c.lineWidth = 0.9;
      c.strokeRect(dx, -25, 124, 12);
      c.fillStyle = "rgba(255,255,255,0.45)";
      c.font = "700 5.5px 'Chakra Petch', sans-serif";
      c.textAlign = "center";
      c.fillText(label, dx + 62, -6);
    };
    drawDugout(255, "#DC052D", "FC BAYERN BENCH");
    drawDugout(671, "#2ee6ff", "RIVALS BENCH");

    // ---- 5) LED Advertising Boards ----
    c.fillStyle = "#020a18";
    c.fillRect(-34, -38, W + 68, 10);
    c.fillRect(-34, H + 28, W + 68, 10);
    c.fillRect(-44, -38, 10, H + 76);
    c.fillRect(W + 34, -38, 10, H + 76);
    c.strokeStyle = "rgba(46,230,255,0.45)";
    c.lineWidth = 1;
    c.strokeRect(-34, -38, W + 68, 10);
    c.strokeRect(-34, H + 28, W + 68, 10);
    c.strokeStyle = "rgba(255,197,49,0.45)";
    c.strokeRect(-44, -38, 10, H + 76);
    c.strokeRect(W + 34, -38, 10, H + 76);

    // ---- 6) Corner Stadium Floodlight Pylons & Roof Steel Trusses ----
    // Subtle translucent stadium roof edge along outer rim
    c.strokeStyle = "rgba(180,210,255,0.12)";
    c.lineWidth = 1.2;
    for (let x = -80; x <= W + 80; x += 65) {
      c.beginPath();
      c.moveTo(x, -MARGIN + 2);
      c.lineTo(x, -106);
      c.moveTo(x, H + MARGIN - 2);
      c.lineTo(x, H + 106);
      c.stroke();
    }
    for (let y = -40; y <= H + 40; y += 65) {
      c.beginPath();
      c.moveTo(-MARGIN + 2, y);
      c.lineTo(-106, y);
      c.moveTo(W + MARGIN - 2, y);
      c.lineTo(W + 106, y);
      c.stroke();
    }

    // 4 Corner Floodlight Towers
    const corners: Array<[number, number, number]> = [
      [-112, -112, Math.PI * 0.25],
      [W + 112, -112, Math.PI * 0.75],
      [-112, H + 112, -Math.PI * 0.25],
      [W + 112, H + 112, -Math.PI * 0.75],
    ];
    for (const [fx, fy, ang] of corners) {
      c.save();
      c.translate(fx, fy);
      c.rotate(ang);
      c.fillStyle = "#1c2b47";
      c.strokeStyle = "#6e8bb8";
      c.lineWidth = 1.5;
      c.beginPath();
      c.roundRect(-10, -18, 16, 36, 4);
      c.fill();
      c.stroke();
      // 6 bright LED floodlight fixtures
      c.fillStyle = "#f4fdff";
      c.shadowColor = "#7dfcff";
      c.shadowBlur = 10;
      for (let row = -1; row <= 1; row++) {
        c.beginPath();
        c.arc(2, row * 10, 3.2, 0, TAU);
        c.fill();
      }
      c.shadowBlur = 0;
      c.restore();
    }

    // ---- 7) Grass Pitch ----
    for (let i = 0; i < 14; i++) {
      c.fillStyle = i % 2 === 0 ? "#0e9147" : "#0c8340";
      c.fillRect(i * 75, 0, 75, H);
    }
    // subtle mow cross-stripes
    c.fillStyle = "rgba(255,255,255,0.028)";
    for (let y = 0; y < H; y += 68) c.fillRect(0, y, W, 34);
    // grass blades
    for (let i = 0; i < 420; i++) {
      c.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,30,10,0.06)";
      c.fillRect(rand(0, W), rand(0, H), 2, 1);
    }
    // edge vignette on grass
    const vg = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,10,4,0.32)");
    c.fillStyle = vg;
    c.fillRect(0, 0, W, H);

    // FC Bayern München stadium center-circle turf crest
    this.drawBayernCrest(c, W / 2, H / 2, 62, 0.34);

    // markings
    c.strokeStyle = "rgba(240,255,246,0.92)";
    c.lineWidth = 3;
    c.shadowColor = "rgba(140,255,190,0.55)";
    c.shadowBlur = 9;
    c.strokeRect(0, 0, W, H);
    c.beginPath();
    c.moveTo(W / 2, 0);
    c.lineTo(W / 2, H);
    c.stroke();
    c.beginPath();
    c.arc(W / 2, H / 2, 73, 0, TAU);
    c.stroke();
    // boxes
    c.strokeRect(0, H / 2 - BOX_H / 2, BOX_D, BOX_H);
    c.strokeRect(W - BOX_D, H / 2 - BOX_H / 2, BOX_D, BOX_H);
    c.strokeRect(0, H / 2 - GA_H / 2, GA_D, GA_H);
    c.strokeRect(W - GA_D, H / 2 - GA_H / 2, GA_D, GA_H);
    // penalty arcs
    c.beginPath();
    c.arc(SPOT, H / 2, ARC_R, -0.93, 0.93);
    c.stroke();
    c.beginPath();
    c.arc(W - SPOT, H / 2, ARC_R, Math.PI - 0.93, Math.PI + 0.93);
    c.stroke();
    // spots
    c.fillStyle = "rgba(240,255,246,0.92)";
    for (const [sx, sy] of [[W / 2, H / 2], [SPOT, H / 2], [W - SPOT, H / 2]] as const) {
      c.beginPath();
      c.arc(sx, sy, 3.6, 0, TAU);
      c.fill();
    }
    // corner arcs
    c.beginPath();
    c.arc(0, 0, 12, 0, Math.PI / 2);
    c.stroke();
    c.beginPath();
    c.arc(W, 0, 12, Math.PI / 2, Math.PI);
    c.stroke();
    c.beginPath();
    c.arc(0, H, 12, -Math.PI / 2, 0);
    c.stroke();
    c.beginPath();
    c.arc(W, H, 12, Math.PI, Math.PI * 1.5);
    c.stroke();
    c.shadowBlur = 0;

    // corner flags
    c.fillStyle = "#ffc531";
    for (const [fxp, fyp] of [[0, 0], [W, 0], [0, H], [W, H]] as const) {
      c.beginPath();
      c.arc(fxp, fyp, 3.4, 0, TAU);
      c.fill();
    }

    this.pitchLayer = layer;
  }

  private drawLed(c: CanvasRenderingContext2D, stripY: number, dir: 1 | -1) {
    c.save();
    c.beginPath();
    c.rect(-34, stripY, W + 68, 10);
    c.clip();
    c.font = "700 8.5px 'Chakra Petch', sans-serif";
    c.textBaseline = "middle";
    let totalW = 0;
    const widths: number[] = [];
    for (const m of LED_MSGS) {
      const w = c.measureText(m).width + 32;
      widths.push(w);
      totalW += w;
    }
    const off = ((this.tGlobal * 55 * dir) % totalW + totalW) % totalW;
    let x = -34 - off;
    let idx = 0;
    while (x < W + 34) {
      const mi = ((idx % LED_MSGS.length) + LED_MSGS.length) % LED_MSGS.length;
      c.fillStyle = mi % 3 === 0 ? "#ff4d6d" : mi % 3 === 1 ? "#ffc531" : "#2ee6ff";
      c.globalAlpha = 0.95;
      c.fillText(LED_MSGS[mi], x, stripY + 5.3);
      x += widths[mi];
      idx++;
    }
    c.globalAlpha = 1;
    c.restore();
  }

  private drawCrowd(c: CanvasRenderingContext2D) {
    // La-Ola stadium wave sweeping steadily around the stands
    const waveAng = (this.tGlobal * 1.45) % TAU - Math.PI;
    const flagsToDraw: Array<{ fan: Spectator; cheer: number; fx: number; fy: number }> = [];

    for (const f of this.crowd) {
      // Angular distance to La-Ola wave crest
      let da = f.ang - waveAng;
      if (da > Math.PI) da -= TAU;
      if (da < -Math.PI) da += TAU;
      const ola = Math.max(0, 1 - Math.abs(da) * 1.65);

      // Home fans go wild for Bayern goals; away fans go wild for rival goals
      const teamMatch = this.goalGlow > 0.05 ? (this.lastGoalTeam === 0 ? f.home : !f.home) : true;
      const localExcite = teamMatch ? this.excite : this.excite * 0.25;
      const cheer = Math.min(1.4, localExcite + ola * 0.55);

      // Facing vector toward the pitch
      let nx = 0;
      let ny = 0;
      if (f.side === "top") ny = 1;
      else if (f.side === "bottom") ny = -1;
      else if (f.side === "left") nx = 1;
      else nx = -1;

      const freq = 7 + cheer * 8;
      const jump = Math.abs(Math.sin(this.tGlobal * freq + f.ph)) * (0.9 + cheer * 4.2);
      const px = f.x + nx * jump;
      const py = f.y + ny * jump;
      const horiz = f.side === "top" || f.side === "bottom";

      // Seat shadow
      c.fillStyle = "rgba(0,0,0,0.4)";
      c.beginPath();
      c.ellipse(f.x + 1, f.y + 1.5, horiz ? 5.2 : 3.2, horiz ? 3.2 : 5.2, 0, 0, TAU);
      c.fill();

      // Raised cheering arms (visible when jumping / La-Ola / excited!)
      const armsUp = cheer > 0.22 || (Math.sin(this.tGlobal * 3 + f.ph) > 0.72);
      if (armsUp) {
        const armWave = Math.sin(this.tGlobal * (10 + cheer * 6) + f.ph * 1.7) * 1.8;
        const reach = 3.6 + Math.min(4.2, cheer * 3.2);
        c.strokeStyle = f.shirt;
        c.lineWidth = 2.1;
        c.lineCap = "round";
        c.beginPath();
        if (horiz) {
          c.moveTo(px - 4.2, py);
          c.lineTo(px - 5.4 - armWave * 0.4, py + ny * reach);
          c.moveTo(px + 4.2, py);
          c.lineTo(px + 5.4 + armWave * 0.4, py + ny * reach);
        } else {
          c.moveTo(px, py - 4.2);
          c.lineTo(px + nx * reach, py - 5.4 - armWave * 0.4);
          c.moveTo(px, py + 4.2);
          c.lineTo(px + nx * reach, py + 5.4 + armWave * 0.4);
        }
        c.stroke();

        // Hands / fists
        c.fillStyle = f.skin;
        if (horiz) {
          c.fillRect(px - 6.3 - armWave * 0.4, py + ny * reach - 1, 2.1, 2.1);
          c.fillRect(px + 4.3 + armWave * 0.4, py + ny * reach - 1, 2.1, 2.1);
        } else {
          c.fillRect(px + nx * reach - 1, py - 6.3 - armWave * 0.4, 2.1, 2.1);
          c.fillRect(px + nx * reach - 1, py + 4.3 + armWave * 0.4, 2.1, 2.1);
        }

        // Stretched fan scarf held aloft!
        if (f.prop === "scarf") {
          const sx = px + nx * (reach + 1.2);
          const sy = py + ny * (reach + 1.2);
          c.lineWidth = 2.5;
          c.strokeStyle = f.propCol;
          c.beginPath();
          if (horiz) {
            c.moveTo(sx - 6.5, sy + armWave * 0.5);
            c.lineTo(sx + 6.5, sy - armWave * 0.5);
          } else {
            c.moveTo(sx + armWave * 0.5, sy - 6.5);
            c.lineTo(sx - armWave * 0.5, sy + 6.5);
          }
          c.stroke();
          c.lineWidth = 1.6;
          c.strokeStyle = "#ffffff";
          c.setLineDash([2.5, 2.5]);
          c.stroke();
          c.setLineDash([]);
        }
      }

      // Shoulders / Jersey torso
      c.fillStyle = f.shirt;
      c.beginPath();
      c.ellipse(px, py, horiz ? 5.2 : 3.4, horiz ? 3.4 : 5.2, 0, 0, TAU);
      c.fill();

      // Head + hair
      c.fillStyle = f.skin;
      c.beginPath();
      c.arc(px + nx * 0.8, py + ny * 0.8, 2.9, 0, TAU);
      c.fill();
      c.fillStyle = f.hair;
      c.beginPath();
      c.arc(px - nx * 0.4, py - ny * 0.4, 2.5, 0, TAU);
      c.fill();

      if (f.prop === "flag") {
        flagsToDraw.push({ fan: f, cheer, fx: px, fy: py });
      }
    }

    // Draw waving club flags on top of the crowd so they look crisp & heroic
    for (const item of flagsToDraw) {
      const f = item.fan;
      const sway = Math.sin(this.tGlobal * (5.5 + item.cheer * 6) + f.ph) * (0.45 + item.cheer * 0.4);
      const baseAng =
        f.side === "top"
          ? Math.PI / 2
          : f.side === "bottom"
          ? -Math.PI / 2
          : f.side === "left"
          ? 0
          : Math.PI;
      c.save();
      c.translate(item.fx, item.fy);
      c.rotate(baseAng + sway);
      // flagpole
      c.strokeStyle = "#dce6f5";
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(18, 0);
      c.stroke();
      // rippling flag cloth
      const rip = Math.sin(this.tGlobal * 14 + f.ph) * 2.5;
      c.fillStyle = f.propCol;
      c.beginPath();
      c.moveTo(7, 0);
      c.quadraticCurveTo(13, -6 + rip, 20, -4 - rip * 0.5);
      c.lineTo(20, 6 - rip * 0.5);
      c.quadraticCurveTo(13, 5 + rip, 7, 1.5);
      c.closePath();
      c.fill();
      // white stripe across the flag
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.moveTo(7, 0.3);
      c.quadraticCurveTo(13, -1 + rip, 20, 0.5 - rip * 0.5);
      c.lineTo(20, 3 - rip * 0.5);
      c.quadraticCurveTo(13, 1.8 + rip, 7, 1.1);
      c.closePath();
      c.fill();
      c.restore();
    }

    // Sparkling camera flashes across the stands
    c.save();
    c.globalCompositeOperation = "lighter";
    for (const fl of this.camFlashes) {
      const a = Math.sin((fl.t / fl.life) * Math.PI);
      const r = fl.size * (0.4 + 0.6 * a);
      const g = c.createRadialGradient(fl.x, fl.y, 0.5, fl.x, fl.y, r);
      g.addColorStop(0, `rgba(255,255,255,${0.95 * a})`);
      g.addColorStop(0.35, `rgba(210,245,255,${0.45 * a})`);
      g.addColorStop(1, "rgba(210,245,255,0)");
      c.fillStyle = g;
      c.fillRect(fl.x - r, fl.y - r, r * 2, r * 2);
    }
    c.restore();
  }

  private drawStadiumLighting(c: CanvasRenderingContext2D) {
    // Pulsing Allianz-Arena outer facade rim glow on goals
    if (this.goalGlow > 0.02) {
      const pulse = (0.55 + 0.45 * Math.sin(this.tGlobal * 18)) * this.goalGlow;
      const rimCol = this.lastGoalTeam === 0 ? `rgba(220,5,45,${pulse * 0.85})` : `rgba(46,230,255,${pulse * 0.75})`;
      c.save();
      c.strokeStyle = rimCol;
      c.lineWidth = 8;
      c.shadowColor = rimCol;
      c.shadowBlur = 24;
      c.beginPath();
      c.roundRect(-MARGIN + 5, -MARGIN + 5, TW - 10, TH - 10, 32);
      c.stroke();
      c.restore();
    }

    // Corner stadium floodlight volumetric beams
    const towers: Array<[number, number, number, number]> = [
      [-112, -112, 160, 140],
      [W + 112, -112, W - 160, 140],
      [-112, H + 112, 160, H - 140],
      [W + 112, H + 112, W - 160, H - 140],
    ];
    c.save();
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < towers.length; i++) {
      const [fx, fy, tx, ty] = towers[i];
      const a = 0.085 + 0.025 * Math.sin(this.tGlobal * 2 + i * 1.7) + this.goalGlow * 0.05;
      const g = c.createRadialGradient(fx, fy, 6, fx, fy, 330);
      g.addColorStop(0, `rgba(220,248,255,${a * 1.8})`);
      g.addColorStop(0.45, `rgba(170,225,255,${a * 0.55})`);
      g.addColorStop(1, "rgba(170,225,255,0)");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(fx, fy);
      const ang = Math.atan2(ty - fy, tx - fx);
      c.arc(fx, fy, 340, ang - 0.44, ang + 0.44);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  private drawNet(c: CanvasRenderingContext2D, side: "left" | "right") {
    const x0 = side === "left" ? -GOAL_DEPTH : W;
    const x1 = side === "left" ? 0 : W + GOAL_DEPTH;
    const top = H / 2 - GOAL_HALF;
    const bot = H / 2 + GOAL_HALF;
    const active = this.netSide === side ? this.netRipple : 0;
    c.save();
    c.strokeStyle = "rgba(255,255,255,0.4)";
    c.lineWidth = 1;
    const n = 4;
    for (let i = 0; i <= n; i++) {
      const lx = x0 + ((x1 - x0) * i) / n;
      const wob = Math.sin(this.tGlobal * 34 - i * 1.3) * 3.2 * active * (i / n);
      c.beginPath();
      c.moveTo(lx + wob, top);
      c.lineTo(lx + wob, bot);
      c.stroke();
    }
    const m = 9;
    for (let j = 0; j <= m; j++) {
      const ly = top + ((bot - top) * j) / m;
      const wob = Math.sin(this.tGlobal * 30 - j * 0.9) * 3.2 * active;
      c.beginPath();
      c.moveTo(x0 + (side === "left" ? wob : 0), ly);
      c.lineTo(x1 + (side === "left" ? 0 : wob), ly);
      c.stroke();
    }
    // frame + posts
    c.strokeStyle = "rgba(255,255,255,0.65)";
    c.lineWidth = 2;
    c.strokeRect(Math.min(x0, x1), top, GOAL_DEPTH, bot - top);
    c.fillStyle = "#ffffff";
    c.shadowColor = "rgba(255,255,255,0.8)";
    c.shadowBlur = 8;
    const px = side === "left" ? 0 : W;
    for (const py of [top, bot]) {
      c.beginPath();
      c.arc(px, py, 4, 0, TAU);
      c.fill();
    }
    c.shadowBlur = 0;
    c.restore();
  }

  private drawBayernCrest(
    c: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    alpha: number
  ) {
    c.save();
    c.globalAlpha = alpha;
    c.translate(cx, cy);

    // outer blue, white, and Bayern red rings
    c.fillStyle = "#0066B2";
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fill();

    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(0, 0, r * 0.96, 0, TAU);
    c.fill();

    c.fillStyle = "#DC052D";
    c.beginPath();
    c.arc(0, 0, r * 0.91, 0, TAU);
    c.fill();

    // white inner border
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.arc(0, 0, r * 0.62, 0, TAU);
    c.fill();

    // Bavarian white & blue tilted diamond pattern inside inner circle
    c.save();
    c.beginPath();
    c.arc(0, 0, r * 0.58, 0, TAU);
    c.clip();
    c.fillStyle = "#ffffff";
    c.fillRect(-r, -r, r * 2, r * 2);
    c.rotate(-0.48);
    c.transform(1, 0, 0.32, 1, 0, 0);
    const cell = r * 0.25;
    c.fillStyle = "#0066B2";
    for (let ix = -5; ix <= 5; ix++) {
      for (let iy = -5; iy <= 5; iy++) {
        if ((ix + iy) % 2 === 0) {
          c.fillRect(ix * cell, iy * cell, cell, cell);
        }
      }
    }
    c.restore();

    // crisp blue inner ring outline
    c.strokeStyle = "#0066B2";
    c.lineWidth = Math.max(1, r * 0.03);
    c.beginPath();
    c.arc(0, 0, r * 0.58, 0, TAU);
    c.stroke();

    // curved ring text "FC BAYERN" (top) and "MÜNCHEN" (bottom)
    const drawArcText = (text: string, radius: number, startAngle: number, step: number, flip: boolean) => {
      c.save();
      c.fillStyle = "#ffffff";
      c.font = `800 ${Math.max(5, r * 0.2)}px 'Chakra Petch', sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      const total = (text.length - 1) * step;
      for (let i = 0; i < text.length; i++) {
        const a = startAngle - total / 2 + i * step;
        c.save();
        c.rotate(a);
        c.translate(0, flip ? radius : -radius);
        if (flip) c.scale(1, 1);
        c.fillText(text[i], 0, 0);
        c.restore();
      }
      c.restore();
    };
    drawArcText("FC BAYERN", r * 0.76, 0, 0.2, false);
    drawArcText("MÜNCHEN", r * 0.77, 0, -0.22, true);

    c.restore();
  }

  private drawPlayer(c: CanvasRenderingContext2D, p: Ent) {
    const isUser = p === this.user;
    const fa = Math.atan2(p.fy, p.fx);
    const spd = hypot(p.vx, p.vy);
    const runAmp = Math.min(1, spd / 150);
    const swing = Math.sin(p.stride) * runAmp;
    const lungeBoost = p.lunge > 0 ? 1 : 0;
    const kickBoost = p.kickAnim;

    // Kit palette
    let jerseyMain: string;
    let jerseyDark: string;
    let stripeCol: string;
    let shortCol: string;
    let bootCol: string;
    let gloveCol: string | null = null;

    if (p.keeper) {
      if (p.team === 0) {
        // FC Bayern Goalkeeper (neon lime-gold)
        jerseyMain = "#d8ff38";
        jerseyDark = "#7aa808";
        stripeCol = "#132908";
        shortCol = "#12210b";
        bootCol = "#DC052D";
        gloveCol = "#ffffff";
      } else {
        // Rival Goalkeeper (amber-orange)
        jerseyMain = "#ff9626";
        jerseyDark = "#a84405";
        stripeCol = "#1a1f2e";
        shortCol = "#141926";
        bootCol = "#2ee6ff";
        gloveCol = "#ffe866";
      }
    } else if (p.team === 0) {
      // FC Bayern München Home Kit (classic red & crisp white)
      jerseyMain = "#DC052D";
      jerseyDark = "#8a0019";
      stripeCol = "#ffffff";
      shortCol = "#a80422";
      bootCol = isUser ? "#ffc531" : "#f5f8ff";
    } else {
      // Rivals (midnight navy & electric cyan)
      jerseyMain = "#0f3d7a";
      jerseyDark = "#071d40";
      stripeCol = "#2ee6ff";
      shortCol = "#081b38";
      bootCol = "#2ee6ff";
    }

    // Subtle varied skin & hair tones per player number
    const skinPalette = ["#f1c29b", "#e3aa80", "#c98b5b", "#f4cfb0", "#9c643b"];
    const hairPalette = ["#241811", "#4a311e", "#161414", "#b88946", "#332218"];
    const skin = isUser ? "#efc09a" : skinPalette[p.num % skinPalette.length];
    const hair = isUser ? "#261911" : hairPalette[(p.num * 2 + p.team) % hairPalette.length];

    // ---- Ground tactical ring (User) ----
    if (isUser) {
      const distBall = hypot(this.ball.x - p.x, this.ball.y - p.y);
      const canShoot = distBall < PLAYER_R + BALL_R + 16 && p.kickCd <= 0;
      const pulse = 0.55 + 0.3 * Math.sin(this.tGlobal * 6.5);
      c.save();
      c.strokeStyle = canShoot
        ? `rgba(255,197,49,${0.65 + 0.3 * Math.sin(this.tGlobal * 14)})`
        : `rgba(220,5,45,${pulse})`;
      c.lineWidth = canShoot ? 3 : 2.2;
      c.shadowColor = canShoot ? "rgba(255,197,49,0.8)" : "rgba(220,5,45,0.7)";
      c.shadowBlur = 10;
      c.beginPath();
      c.arc(p.x, p.y, p.r + 7, 0, TAU);
      c.stroke();
      // white crisp inner dashed ring
      c.shadowBlur = 0;
      c.strokeStyle = "rgba(255,255,255,0.5)";
      c.lineWidth = 1.2;
      c.setLineDash([6, 6]);
      c.beginPath();
      c.arc(p.x, p.y, p.r + 4.5, this.tGlobal * 1.4, this.tGlobal * 1.4 + TAU);
      c.stroke();
      c.setLineDash([]);
      // forward aim arrow on ground
      c.translate(p.x, p.y);
      c.rotate(fa);
      c.fillStyle = canShoot ? "#ffc531" : "#ffffff";
      c.beginPath();
      c.moveTo(p.r + 14, 0);
      c.lineTo(p.r + 8, -4.5);
      c.lineTo(p.r + 8, 4.5);
      c.closePath();
      c.fill();
      c.restore();
    }

    // ---- Ground shadow ----
    c.save();
    c.translate(p.x + 3.5, p.y + 5.5);
    c.rotate(fa);
    c.fillStyle = "rgba(0,0,0,0.38)";
    c.beginPath();
    c.ellipse(0, 0, p.r * 0.85, p.r * 1.15, 0, 0, TAU);
    c.fill();
    c.restore();

    // ---- Rotated top-down body (+X is facing direction) ----
    c.save();
    c.translate(p.x, p.y);
    c.rotate(fa);

    // 1) Animated legs & football boots underneath torso
    const leftLegX = -swing * 8.5;
    const rightLegX = swing * 8.5 + kickBoost * 11;
    const legSpread = 5.6;

    // left thigh/sock + boot
    c.fillStyle = shortCol;
    c.beginPath();
    c.ellipse(leftLegX * 0.45, -legSpread, 5.5, 3.6, 0, 0, TAU);
    c.fill();
    c.fillStyle = bootCol;
    c.strokeStyle = "rgba(0,0,0,0.65)";
    c.lineWidth = 1.1;
    c.beginPath();
    c.ellipse(leftLegX + 2.5, -legSpread, 5.2, 2.8, 0, 0, TAU);
    c.fill();
    c.stroke();

    // right thigh/sock + boot (kicking foot swings forward cleanly)
    c.fillStyle = shortCol;
    c.beginPath();
    c.ellipse(rightLegX * 0.45, legSpread, 5.5, 3.6, 0, 0, TAU);
    c.fill();
    c.fillStyle = bootCol;
    c.beginPath();
    c.ellipse(rightLegX + 2.5, legSpread, 5.4, 2.9, 0, 0, TAU);
    c.fill();
    c.stroke();

    // boot laces highlight
    c.fillStyle = "rgba(255,255,255,0.8)";
    c.fillRect(leftLegX + 2.2, -legSpread - 0.8, 2.6, 1.5);
    c.fillRect(rightLegX + 2.2, legSpread - 0.8, 2.6, 1.5);

    // 2) Arms & hands (or oversized keeper gloves!)
    const armOut = p.keeper ? 14.5 + lungeBoost * 3.5 : 13.2;
    const leftArmX = swing * 6.5 + (p.keeper ? 4 + lungeBoost * 3 : 1.5);
    const rightArmX = -swing * 6.5 + (p.keeper ? 4 + lungeBoost * 3 : 1.5);

    // jersey sleeves
    c.fillStyle = jerseyDark;
    c.beginPath();
    c.ellipse(leftArmX * 0.45, -armOut + 2.2, 5.2, 4, -0.2, 0, TAU);
    c.ellipse(rightArmX * 0.45, armOut - 2.2, 5.2, 4, 0.2, 0, TAU);
    c.fill();

    // hands or keeper gloves
    c.fillStyle = gloveCol ?? skin;
    c.strokeStyle = "rgba(0,0,0,0.45)";
    c.lineWidth = 1;
    const handR = p.keeper ? 4.3 : 2.9;
    c.beginPath();
    c.arc(leftArmX + 2.5, -armOut, handR, 0, TAU);
    c.arc(rightArmX + 2.5, armOut, handR, 0, TAU);
    c.fill();
    c.stroke();

    // 3) Broad athletic jersey shoulders / torso
    const torsoRx = 9.5 + lungeBoost * 1;
    const torsoRy = 14.8 + lungeBoost * 1.2;
    const jg = c.createLinearGradient(-torsoRx, -torsoRy, torsoRx, torsoRy);
    jg.addColorStop(0, jerseyMain);
    jg.addColorStop(0.55, jerseyMain);
    jg.addColorStop(1, jerseyDark);
    c.fillStyle = jg;
    c.beginPath();
    c.roundRect(-torsoRx, -torsoRy, torsoRx * 2, torsoRy * 2, 9.5);
    c.fill();
    c.strokeStyle = "rgba(0,0,0,0.5)";
    c.lineWidth = 1.6;
    c.stroke();

    // Signature shoulder stripes (Adidas / FC Bayern 3-stripe vibe!)
    c.strokeStyle = stripeCol;
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-3, -torsoRy + 1.5);
    c.lineTo(3, -torsoRy + 1.5);
    c.moveTo(-3, -torsoRy + 4);
    c.lineTo(3, -torsoRy + 4);
    c.moveTo(-3, torsoRy - 1.5);
    c.lineTo(3, torsoRy - 1.5);
    c.moveTo(-3, torsoRy - 4);
    c.lineTo(3, torsoRy - 4);
    c.stroke();

    // Subtle jersey collar V-trim
    c.strokeStyle = stripeCol;
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(2, 0, 7.6, -1.2, 1.2);
    c.stroke();

    // Tiny FC Bayern chest crest on Team 0 players (left chest = -Y side when facing +X)
    if (p.team === 0 && !p.keeper) {
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.arc(5.8, -6.2, 2.7, 0, TAU);
      c.fill();
      c.fillStyle = "#0066B2";
      c.beginPath();
      c.arc(5.8, -6.2, 1.8, 0, TAU);
      c.fill();
      c.fillStyle = "#ffffff";
      c.fillRect(5.1, -6.9, 1.4, 1.4);
    }

    // 4) Top-down Head, Ears & Styled Hair
    const headX = 3.2;
    const headR = 7.4;

    // ears
    c.fillStyle = skin;
    c.beginPath();
    c.ellipse(headX - 0.5, -headR + 0.3, 1.8, 1.3, 0, 0, TAU);
    c.ellipse(headX - 0.5, headR - 0.3, 1.8, 1.3, 0, 0, TAU);
    c.fill();

    // head sphere
    const hg = c.createRadialGradient(headX + 2, -1.5, 1, headX, 0, headR + 1);
    hg.addColorStop(0, skin);
    hg.addColorStop(1, "#a6704b");
    c.fillStyle = hg;
    c.beginPath();
    c.arc(headX, 0, headR, 0, TAU);
    c.fill();
    c.strokeStyle = "rgba(0,0,0,0.4)";
    c.lineWidth = 1.2;
    c.stroke();

    // styled hair cap covering back & crown of head (leaving forehead/face visible at +X)
    c.fillStyle = hair;
    c.beginPath();
    c.arc(headX - 1.1, 0, headR * 0.94, Math.PI * 0.36, Math.PI * 1.64);
    c.quadraticCurveTo(headX + 2.8, -3, headX + 3.4, 0);
    c.quadraticCurveTo(headX + 2.8, 3, headX - 1.1 + Math.cos(Math.PI * 0.36) * headR * 0.94, Math.sin(Math.PI * 0.36) * headR * 0.94);
    c.closePath();
    c.fill();

    // hair sheen highlight
    c.strokeStyle = "rgba(255,255,255,0.22)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(headX - 1.5, -1.5, headR * 0.5, Math.PI * 0.9, Math.PI * 1.45);
    c.stroke();

    c.restore();

    // ---- Crisp upright jersey number badge on back/upper shoulder ----
    const bx = p.x - Math.cos(fa) * 6.2;
    const by = p.y - Math.sin(fa) * 6.2;
    c.save();
    c.font = "9.5px 'Russo One', sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineWidth = 2.6;
    c.strokeStyle = "rgba(0,0,0,0.75)";
    c.strokeText(String(p.num), bx, by);
    c.fillStyle = isUser ? "#ffc531" : "#ffffff";
    c.fillText(String(p.num), bx, by);
    c.restore();

    // ---- User HUD above player: stamina bar + Bayern red/gold chevron ----
    if (isUser) {
      const bw = 36;
      const barX = p.x - bw / 2;
      const barY = p.y - p.r - 15;
      c.fillStyle = "rgba(4,10,22,0.75)";
      c.fillRect(barX - 1, barY - 1, bw + 2, 6);
      const hue = 15 + this.stamina * 95;
      c.fillStyle = `hsl(${hue}, 95%, 54%)`;
      c.fillRect(barX, barY, bw * this.stamina, 4);
      const bob = Math.sin(this.tGlobal * 5.5) * 3;
      c.fillStyle = "#ffc531";
      c.strokeStyle = "#DC052D";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(p.x, p.y - p.r - 20 + bob);
      c.lineTo(p.x - 7, p.y - p.r - 30 + bob);
      c.lineTo(p.x + 7, p.y - p.r - 30 + bob);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }

  private drawBall(c: CanvasRenderingContext2D) {
    const b = this.ball;
    for (const tr of b.trail) {
      const a = 1 - tr.t / 0.22;
      c.fillStyle = `rgba(125,252,255,${0.28 * a})`;
      c.beginPath();
      c.arc(tr.x, tr.y, BALL_R * (0.5 + 0.5 * a), 0, TAU);
      c.fill();
    }
    c.fillStyle = "rgba(0,0,0,0.35)";
    c.beginPath();
    c.ellipse(b.x + 2.5, b.y + 4, BALL_R * 0.95, BALL_R * 0.6, 0, 0, TAU);
    c.fill();
    const g = c.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, BALL_R + 2);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(1, "#c9d8d2");
    c.fillStyle = g;
    c.beginPath();
    c.arc(b.x, b.y, BALL_R, 0, TAU);
    c.fill();
    c.strokeStyle = "rgba(15,40,35,0.55)";
    c.lineWidth = 1.4;
    c.stroke();
    // rolling pattern
    c.strokeStyle = "rgba(20,45,40,0.8)";
    c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = b.spin + (i * TAU) / 3;
      c.beginPath();
      c.arc(b.x, b.y, BALL_R * 0.52, a, a + 1.1);
      c.stroke();
    }
    c.fillStyle = "rgba(20,45,40,0.8)";
    c.beginPath();
    c.arc(b.x + Math.cos(b.spin) * 3, b.y + Math.sin(b.spin) * 3, 2, 0, TAU);
    c.fill();

    if (this.phase === "kickoff") {
      const k = 1 - this.kickoffT / 1.15;
      c.strokeStyle = `rgba(255,197,49,${0.7 * (1 - k)})`;
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(b.x, b.y, BALL_R + 8 + k * 26, 0, TAU);
      c.stroke();
    }
  }

  private drawParticles(c: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      const k = 1 - p.t / p.life;
      if (p.kind === "spark") {
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = k;
        c.fillStyle = p.color;
        c.beginPath();
        c.arc(p.x, p.y, p.size * k + 0.4, 0, TAU);
        c.fill();
        c.globalCompositeOperation = "source-over";
      } else if (p.kind === "confetti") {
        c.globalAlpha = Math.min(1, k * 1.6);
        c.fillStyle = p.color;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        c.restore();
      } else if (p.kind === "ring") {
        c.globalAlpha = k;
        c.strokeStyle = p.color;
        c.lineWidth = 3 * k + 0.5;
        c.beginPath();
        c.arc(p.x, p.y, p.size + p.t * 320, 0, TAU);
        c.stroke();
      } else {
        c.globalAlpha = k * 0.7;
        c.fillStyle = p.color;
        c.beginPath();
        c.arc(p.x, p.y, p.size * (1.4 - k * 0.4), 0, TAU);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  private drawFloats(c: CanvasRenderingContext2D) {
    for (const f of this.floats) {
      const k = f.t / f.life;
      const pop = 1 + 0.35 * (1 - Math.min(f.t * 5, 1));
      c.save();
      c.translate(f.x, f.y - k * 46);
      c.scale(pop, pop);
      c.globalAlpha = 1 - k * k;
      c.font = "22px 'Russo One', sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.lineWidth = 5;
      c.strokeStyle = "rgba(3,8,20,0.9)";
      c.strokeText(f.txt, 0, 0);
      c.fillStyle = f.color;
      c.fillText(f.txt, 0, 0);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  private render() {
    const c = this.ctx;
    if (!this.cw || !this.ch) return;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = "#040a18";
    c.fillRect(0, 0, this.cw, this.ch);

    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    c.save();
    c.translate(this.ox + sx * this.scale, this.oy + sy * this.scale);
    c.scale(this.scale, this.scale);
    c.translate(MARGIN, MARGIN);

    if (this.pitchLayer) {
      c.drawImage(this.pitchLayer, -MARGIN, -MARGIN, TW, TH);
    }

    // Cheering spectators, scarves, waving flags & camera flashes
    this.drawCrowd(c);

    // Animated LED perimeter boards
    this.drawLed(c, -38, 1);
    this.drawLed(c, H + 28, -1);
    const pulse = 0.35 + 0.25 * Math.sin(this.tGlobal * 3.5) + this.goalGlow * 0.4;
    c.fillStyle = this.goalGlow > 0.1 && this.lastGoalTeam === 0
      ? `rgba(220,5,45,${pulse * 0.5})`
      : `rgba(220,5,45,${pulse * 0.28})`;
    c.fillRect(-44, -38, 10, H + 76);
    c.fillStyle = `rgba(46,230,255,${pulse * 0.28})`;
    c.fillRect(W + 34, -38, 10, H + 76);

    // Stadium floodlight beams & Allianz-Arena goal pulse
    this.drawStadiumLighting(c);

    this.drawNet(c, "left");
    this.drawNet(c, "right");

    // entities sorted by y
    const drawables: Array<{ y: number; fn: () => void }> = [];
    for (const p of [...this.keepers, ...this.fielders]) {
      drawables.push({ y: p.y, fn: () => this.drawPlayer(c, p) });
    }
    if (this.user) {
      const u = this.user;
      drawables.push({ y: u.y, fn: () => this.drawPlayer(c, u) });
    }
    drawables.push({ y: this.ball.y, fn: () => this.drawBall(c) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();

    this.drawParticles(c);
    this.drawFloats(c);

    c.restore();
  }
}
