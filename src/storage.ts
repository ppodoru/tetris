import {
  DEFAULT_BINDINGS,
  DEFAULT_HANDLING,
  type KeyBindings,
  type HandlingSettings,
} from './constants';

const LOCAL_LEADERBOARD_KEY = 'tetrisLocalLeaderboard';
const BINDINGS_KEY = 'tetrisBindings';
const HANDLING_KEY = 'tetrisHandling';
const PLAYER_NAME_KEY = 'tetrisPlayerName';
const SOLO_RECORDS_KEY = 'tetrisSoloRecords';

export type LeaderboardEntry = { name: string; wins: number; losses: number };

export interface SoloRecords {
  bestSprintSec: number | null;
  bestMarathonScore: number;
  bestMarathonLines: number;
}

export function isLocalNetworkHost(): boolean {
  const host = window.location.hostname;
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('192.168.') ||
    host.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  );
}

export function loadPlayerName(): string {
  try {
    const saved = localStorage.getItem(PLAYER_NAME_KEY);
    if (saved) return saved;
    const defaultName = 'Player' + Math.floor(1000 + Math.random() * 9000);
    localStorage.setItem(PLAYER_NAME_KEY, defaultName);
    return defaultName;
  } catch {
    return 'Player';
  }
}

export function savePlayerName(name: string) {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name);
  } catch {
    // ignore
  }
}

export function loadBindings(): KeyBindings {
  try {
    const saved = localStorage.getItem(BINDINGS_KEY);
    if (!saved) return DEFAULT_BINDINGS;
    const parsed = JSON.parse(saved) as Partial<KeyBindings>;
    return {
      ...DEFAULT_BINDINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_BINDINGS;
  }
}

export function saveBindings(bindings: KeyBindings) {
  try {
    localStorage.setItem(BINDINGS_KEY, JSON.stringify(bindings));
  } catch {
    // ignore
  }
}

export function loadHandling(): HandlingSettings {
  try {
    const saved = localStorage.getItem(HANDLING_KEY);
    if (!saved) return DEFAULT_HANDLING;
    const parsed = JSON.parse(saved) as Partial<HandlingSettings>;
    return {
      das: typeof parsed.das === 'number' ? parsed.das : DEFAULT_HANDLING.das,
      arr: typeof parsed.arr === 'number' ? parsed.arr : DEFAULT_HANDLING.arr,
      sdf: typeof parsed.sdf === 'number' ? parsed.sdf : DEFAULT_HANDLING.sdf,
    };
  } catch {
    return DEFAULT_HANDLING;
  }
}

export function saveHandling(handling: HandlingSettings) {
  try {
    localStorage.setItem(HANDLING_KEY, JSON.stringify(handling));
  } catch {
    // ignore
  }
}

export function loadSoloRecords(): SoloRecords {
  try {
    const raw = localStorage.getItem(SOLO_RECORDS_KEY);
    if (!raw) {
      return { bestSprintSec: null, bestMarathonScore: 0, bestMarathonLines: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<SoloRecords>;
    return {
      bestSprintSec: typeof parsed.bestSprintSec === 'number' ? parsed.bestSprintSec : null,
      bestMarathonScore: typeof parsed.bestMarathonScore === 'number' ? parsed.bestMarathonScore : 0,
      bestMarathonLines: typeof parsed.bestMarathonLines === 'number' ? parsed.bestMarathonLines : 0,
    };
  } catch {
    return { bestSprintSec: null, bestMarathonScore: 0, bestMarathonLines: 0 };
  }
}

export function updateSoloRecords(update: {
  sprintSec?: number;
  marathonScore?: number;
  marathonLines?: number;
}): { records: SoloRecords; isNewRecord: boolean } {
  const current = loadSoloRecords();
  let isNewRecord = false;

  if (update.sprintSec !== undefined) {
    if (current.bestSprintSec === null || update.sprintSec < current.bestSprintSec) {
      current.bestSprintSec = update.sprintSec;
      isNewRecord = true;
    }
  }
  if (update.marathonScore !== undefined && update.marathonScore > current.bestMarathonScore) {
    current.bestMarathonScore = update.marathonScore;
    isNewRecord = true;
  }
  if (update.marathonLines !== undefined && update.marathonLines > current.bestMarathonLines) {
    current.bestMarathonLines = update.marathonLines;
  }

  try {
    localStorage.setItem(SOLO_RECORDS_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }

  return { records: current, isNewRecord };
}

export function loadLocalLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, { wins: number; losses: number }>;
    return Object.entries(map)
      .map(([name, stats]) => ({ name, wins: stats.wins || 0, losses: stats.losses || 0 }))
      .sort((a, b) => b.wins - a.wins || a.losses - b.losses);
  } catch {
    return [];
  }
}

export function recordLocalLeaderboard(winner: string, loser: string): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    const map: Record<string, { wins: number; losses: number }> = raw ? JSON.parse(raw) : {};
    if (winner) {
      if (!map[winner]) map[winner] = { wins: 0, losses: 0 };
      map[winner].wins++;
    }
    if (loser) {
      if (!map[loser]) map[loser] = { wins: 0, losses: 0 };
      map[loser].losses++;
    }
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
  return loadLocalLeaderboard();
}

export function clearLocalLeaderboard(): void {
  try {
    localStorage.removeItem(LOCAL_LEADERBOARD_KEY);
  } catch {
    // ignore
  }
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}

export function getKeyDisplayName(code: string): string {
  const map: Record<string, string> = {
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Space: 'Space',
    Enter: 'Enter',
    ShiftLeft: 'L-Shift',
    ShiftRight: 'R-Shift',
    ControlLeft: 'L-Ctrl',
    ControlRight: 'R-Ctrl',
    AltLeft: 'L-Alt',
    AltRight: 'R-Alt',
    Escape: 'Esc',
  };
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return map[code] || code;
}
