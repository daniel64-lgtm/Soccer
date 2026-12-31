// World dimensions (logical units — 1 unit ≈ 10cm of pitch)
export const PITCH_W = 1050;
export const PITCH_H = 680;
export const MARGIN = 128; // stadium surround around the pitch
export const GOAL_HALF = 58; // half height of the goal mouth
export const GOAL_DEPTH = 26;
export const BALL_R = 9;
export const PLAYER_R = 16;

export interface LevelCfg {
  name: string;
  ai: number; // outfield rivals
  aiSpeed: number;
  aiAccel: number;
  kickPower: number;
  aimError: number; // 0 = perfect, 1 = wild
  keeperSpeed: number;
  target: number; // goals needed to win the match
  time: number; // seconds
}

const NAMES = [
  "SUNDAY PARK",
  "AMATEUR CUP",
  "DIVISION THREE",
  "DIVISION TWO",
  "DIVISION ONE",
  "PREMIER CUP",
  "CONTINENTAL CLASH",
  "WORLD FINAL",
];

const AI = [1, 1, 2, 2, 3, 3, 4, 4];
const SPEED = [152, 168, 180, 193, 204, 214, 224, 234];
const ACCEL = [760, 830, 900, 970, 1040, 1100, 1160, 1220];
const POWER = [500, 525, 548, 570, 592, 612, 632, 650];
const ERROR = [0.55, 0.45, 0.37, 0.3, 0.24, 0.19, 0.14, 0.1];
const KEEPER = [225, 240, 255, 268, 282, 295, 308, 320];
const TARGET = [2, 2, 3, 3, 4, 4, 5, 5];
const TIME = [75, 70, 75, 70, 75, 70, 75, 75];

export function levelCfg(n: number): LevelCfg {
  const i = Math.min(n - 1, 7);
  const extra = Math.max(0, n - 8); // endless scaling past WORLD FINAL
  return {
    name: extra === 0 ? NAMES[i] : `LEGEND LEAGUE ${extra}`,
    ai: extra === 0 ? AI[i] : Math.min(5, 4 + Math.floor(extra / 2)),
    aiSpeed: extra === 0 ? SPEED[i] : Math.min(252, SPEED[7] + extra * 3),
    aiAccel: extra === 0 ? ACCEL[i] : Math.min(1400, ACCEL[7] + extra * 30),
    kickPower: extra === 0 ? POWER[i] : Math.min(700, POWER[7] + extra * 8),
    aimError: extra === 0 ? ERROR[i] : Math.max(0.06, ERROR[7] - extra * 0.008),
    keeperSpeed: extra === 0 ? KEEPER[i] : Math.min(340, KEEPER[7] + extra * 3),
    target: extra === 0 ? TARGET[i] : Math.min(6, 5 + Math.floor(extra / 3)),
    time: extra === 0 ? TIME[i] : 70,
  };
}
