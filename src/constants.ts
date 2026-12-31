export const COLS = 10;
export const ROWS = 20;
export const BLOCK_SIZE = 30;

export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type GameMode =
  | 'menu'
  | 'ai'
  | 'remote'
  | 'sprint'
  | 'marathon'
  | 'tutorial'
  | 'tspin-rush'
  | 'tspin-free';
export type AIDifficulty = 'easy' | 'normal' | 'hard' | 'master';

export const SPRINT_TARGET_LINES = 40;
export const TSPIN_RUSH_TARGET = 10;
export const TSPIN_FREE_TARGET = 10;

export type TSpinRushDifficulty = 'beginner' | 'intermediate' | 'advanced';

export const TSPIN_RUSH_MODES: Record<
  TSpinRushDifficulty,
  {
    shortLabel: string;
    title: string;
    target: number;
    unitLabel: string;
    finalLabel: string;
    summary: string;
  }
> = {
  beginner: {
    shortLabel: '초급',
    title: 'T-SPIN 러시 · 초급',
    target: 10,
    unitLabel: 'PUZZLES LEFT',
    finalLabel: 'FINAL 3!',
    summary: '1~2수 TSD·지붕·TST 10문제',
  },
  intermediate: {
    shortLabel: '중급',
    title: 'T-SPIN 러시 · 중급',
    target: 10,
    unitLabel: 'PUZZLES LEFT',
    finalLabel: 'FINAL 3!',
    summary: '3~4수 DT캐논·빌드 10문제',
  },
  advanced: {
    shortLabel: '고급',
    title: 'T-SPIN 러시 · 고급',
    target: 5,
    unitLabel: 'BUILDS LEFT',
    finalLabel: 'FINAL 2!',
    summary: '빈 보드 TSD·TST 풀 빌드 5회',
  },
};

export type TSpinFreeRule = 'count10' | 'points20' | 'attack40';

export const TSPIN_FREE_RULES: Record<
  TSpinFreeRule,
  {
    shortLabel: string;
    title: string;
    target: number;
    unitLabel: string;
    finalLabel: string;
    summary: string;
  }
> = {
  count10: {
    shortLabel: '10회',
    title: 'T-SPIN 10회',
    target: 10,
    unitLabel: 'T-SPINS LEFT',
    finalLabel: 'FINAL 3!',
    summary: '정식 T-Spin 10회 달성',
  },
  points20: {
    shortLabel: '20PT',
    title: 'T-SPIN 20PT',
    target: 20,
    unitLabel: 'PTS LEFT',
    finalLabel: 'FINAL 5 PT!',
    summary: 'Mini·S +1 / D +2 / T +3',
  },
  attack40: {
    shortLabel: '40ATK',
    title: '40 ATK 챌린지',
    target: 40,
    unitLabel: 'ATK LEFT',
    finalLabel: 'FINAL 10!',
    summary: '모든 공격 합계 40줄 달성',
  },
};

export const COLORS: Record<PieceType, string> = {
  I: '#00e5ff',
  J: '#3b6cff',
  L: '#ff9500',
  O: '#ffd600',
  S: '#00e676',
  T: '#c048ff',
  Z: '#ff3355',
};

export const GLOW_COLORS: Record<PieceType, string> = {
  I: 'rgba(0, 229, 255, 0.55)',
  J: 'rgba(59, 108, 255, 0.55)',
  L: 'rgba(255, 149, 0, 0.55)',
  O: 'rgba(255, 214, 0, 0.55)',
  S: 'rgba(0, 230, 118, 0.55)',
  T: 'rgba(192, 72, 255, 0.55)',
  Z: 'rgba(255, 51, 85, 0.55)',
};

// 0: spawn, 1: R (90 deg CW), 2: 180 deg, 3: L (90 deg CCW)
export const SHAPES: Record<PieceType, number[][][]> = {
  I: [
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    [[0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0], [0, 0, 1, 0]],
    [[0, 0, 0, 0], [0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0]],
    [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]],
  ],
  J: [
    [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 1], [0, 1, 0], [0, 1, 0]],
    [[0, 0, 0], [1, 1, 1], [0, 0, 1]],
    [[0, 1, 0], [0, 1, 0], [1, 1, 0]],
  ],
  L: [
    [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 0], [0, 1, 0], [0, 1, 1]],
    [[0, 0, 0], [1, 1, 1], [1, 0, 0]],
    [[1, 1, 0], [0, 1, 0], [0, 1, 0]],
  ],
  O: [
    [[1, 1], [1, 1]],
    [[1, 1], [1, 1]],
    [[1, 1], [1, 1]],
    [[1, 1], [1, 1]],
  ],
  S: [
    [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    [[0, 1, 0], [0, 1, 1], [0, 0, 1]],
    [[0, 0, 0], [0, 1, 1], [1, 1, 0]],
    [[1, 0, 0], [1, 1, 0], [0, 1, 0]],
  ],
  T: [
    [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    [[0, 1, 0], [0, 1, 1], [0, 1, 0]],
    [[0, 0, 0], [1, 1, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 1, 0], [0, 1, 0]],
  ],
  Z: [
    [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
    [[0, 0, 1], [0, 1, 1], [0, 1, 0]],
    [[0, 0, 0], [1, 1, 0], [0, 1, 1]],
    [[0, 1, 0], [1, 1, 0], [1, 0, 0]],
  ],
};

// SRS Kick Table (x, y) - y is up in SRS, so canvas y subtracts ky
export const WALL_KICK_DATA: Record<'normal' | 'I', number[][][]> = {
  normal: [
    [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], // 0->1
    [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],     // 1->0
    [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],     // 1->2
    [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], // 2->1
    [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],    // 2->3
    [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],  // 3->2
    [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],  // 3->0
    [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],    // 0->3
  ],
  I: [
    [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],   // 0->1
    [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],   // 1->0
    [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],   // 1->2
    [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],   // 2->1
    [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],   // 2->3
    [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],   // 3->2
    [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],   // 3->0
    [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],   // 0->3
  ],
};

// SRS+ 180-degree rotation kick table (TETR.IO style)
export const WALL_KICK_180: Record<string, number[][]> = {
  '0-2': [[0, 0], [0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0]],
  '2-0': [[0, 0], [0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0]],
  '1-3': [[0, 0], [1, 0], [1, 2], [1, 1], [0, 2], [0, 1]],
  '3-1': [[0, 0], [-1, 0], [-1, 2], [-1, 1], [0, 2], [0, 1]],
};

export const KICK_MAP: Record<string, number> = {
  '0-1': 0,
  '1-0': 1,
  '1-2': 2,
  '2-1': 3,
  '2-3': 4,
  '3-2': 5,
  '3-0': 6,
  '0-3': 7,
};

export type KeyBindings = {
  left: string[];
  right: string[];
  down: string[];
  rotateCW: string[];
  rotateCCW: string[];
  rotate180: string[];
  hardDrop: string[];
  hold: string[];
  pause: string[];
};

// TETR.IO / Modern Tetris Guideline standard default bindings
export const DEFAULT_BINDINGS: KeyBindings = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  down: ['ArrowDown'],
  rotateCW: ['ArrowUp', 'KeyX'],
  rotateCCW: ['KeyZ', 'ControlLeft', 'ControlRight'],
  rotate180: ['KeyA'],
  hardDrop: ['Space', 'Enter'],
  hold: ['ShiftLeft', 'ShiftRight', 'KeyC'],
  pause: ['Escape', 'KeyP'],
};

export interface HandlingSettings {
  das: number; // ms (60 ~ 250)
  arr: number; // ms (0 ~ 80, 0 = instant)
  sdf: number; // soft drop speed multiplier (5 ~ 40, 40 = instant)
}

export const DEFAULT_HANDLING: HandlingSettings = {
  das: 135,
  arr: 25,
  sdf: 18,
};

export interface AudioSettings {
  bgmVolume: number; // 0 ~ 1
  sfxVolume: number; // 0 ~ 1
  muted: boolean;
}

export const DEFAULT_AUDIO: AudioSettings = {
  bgmVolume: 0.35,
  sfxVolume: 0.7,
  muted: false,
};

export interface AIDifficultyConfig {
  label: string;
  description: string;
  stepIntervalMs: number;
  thinkDelayMs: number;
  noise: number;
  useHold: boolean;
}

export const AI_DIFFICULTIES: Record<AIDifficulty, AIDifficultyConfig> = {
  easy: {
    label: 'Easy',
    description: '여유로운 속도 · 입문용',
    stepIntervalMs: 170,
    thinkDelayMs: 360,
    noise: 2.2,
    useHold: false,
  },
  normal: {
    label: 'Normal',
    description: '표준 배틀 속도',
    stepIntervalMs: 110,
    thinkDelayMs: 210,
    noise: 0.6,
    useHold: false,
  },
  hard: {
    label: 'Hard',
    description: '빠른 판단 · Hold 활용',
    stepIntervalMs: 65,
    thinkDelayMs: 110,
    noise: 0.12,
    useHold: true,
  },
  master: {
    label: 'Master',
    description: '초고속 · 공격적 플레이',
    stepIntervalMs: 35,
    thinkDelayMs: 55,
    noise: 0,
    useHold: true,
  },
};

export function getGravityMs(level: number): number {
  const lv = Math.max(1, Math.min(20, level));
  // Modern Tetris Guideline gravity curve (seconds per row)
  const seconds = Math.pow(0.8 - (lv - 1) * 0.007, lv - 1);
  return Math.max(30, Math.round(seconds * 1000));
}
