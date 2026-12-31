import {
  DEFAULT_BINDINGS,
  DEFAULT_HANDLING,
  type KeyBindings,
  type HandlingSettings,
} from './constants';

const BINDINGS_KEY = 'tetrisBindings';
const HANDLING_KEY = 'tetrisHandling';
const PLAYER_NAME_KEY = 'tetrisPlayerName';
const PLAYER_NAME_CONFIRMED_KEY = 'tetrisPlayerNameConfirmed';
const VISUAL_SETTINGS_KEY = 'tetrisVisualSettings';
const ACTIVE_ROOM_SESSION_KEY = 'tetrisActiveRoomSession';
const ROOM_SESSION_TTL_MS = 10 * 60 * 1000; // 10 minutes

export interface ActiveRoomSession {
  roomCode: string;
  role: 'host' | 'guest';
  backend: 'p2p' | 'socket';
  opponentName?: string;
  savedAt: number;
}

export function saveActiveRoomSession(session: Omit<ActiveRoomSession, 'savedAt'>) {
  try {
    const payload: ActiveRoomSession = {
      ...session,
      savedAt: Date.now(),
    };
    localStorage.setItem(ACTIVE_ROOM_SESSION_KEY, JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function loadActiveRoomSession(): ActiveRoomSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_ROOM_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveRoomSession>;
    if (
      !parsed.roomCode ||
      (parsed.role !== 'host' && parsed.role !== 'guest') ||
      (parsed.backend !== 'p2p' && parsed.backend !== 'socket') ||
      typeof parsed.savedAt !== 'number'
    ) {
      return null;
    }
    if (Date.now() - parsed.savedAt > ROOM_SESSION_TTL_MS) {
      localStorage.removeItem(ACTIVE_ROOM_SESSION_KEY);
      return null;
    }
    return parsed as ActiveRoomSession;
  } catch {
    return null;
  }
}

export function clearActiveRoomSession() {
  try {
    localStorage.removeItem(ACTIVE_ROOM_SESSION_KEY);
  } catch {
    // ignore
  }
}

export interface VisualSettings {
  animatedBg: boolean;
  mobileTwoWayRotate: boolean;
}

export const DEFAULT_VISUAL_SETTINGS: VisualSettings = {
  animatedBg: true,
  mobileTwoWayRotate: false,
};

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
    if (name.trim() && !/^Player\d{4}$/.test(name.trim())) {
      localStorage.setItem(PLAYER_NAME_CONFIRMED_KEY, '1');
    }
  } catch {
    // ignore
  }
}

export function needsPlayerNameSetup(): boolean {
  try {
    if (localStorage.getItem(PLAYER_NAME_CONFIRMED_KEY) === '1') {
      return false;
    }
    const saved = localStorage.getItem(PLAYER_NAME_KEY)?.trim() || '';
    // If user already customized a non-default name earlier, respect it without prompting
    if (saved && !/^Player\d{4}$/.test(saved)) {
      localStorage.setItem(PLAYER_NAME_CONFIRMED_KEY, '1');
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function confirmPlayerName(name: string): string {
  const clean = name.trim().slice(0, 12);
  const finalName = clean || loadPlayerName();
  try {
    localStorage.setItem(PLAYER_NAME_KEY, finalName);
    localStorage.setItem(PLAYER_NAME_CONFIRMED_KEY, '1');
  } catch {
    // ignore
  }
  return finalName;
}

export function loadBindings(): KeyBindings {
  try {
    const saved = localStorage.getItem(BINDINGS_KEY);
    if (!saved) return DEFAULT_BINDINGS;
    const parsed = JSON.parse(saved) as Partial<KeyBindings>;
    // One-time auto-migration from old WASD/Q default to TETR.IO standard (A = 180 deg)
    const isOldDefault =
      Array.isArray(parsed.left) &&
      parsed.left.includes('KeyA') &&
      Array.isArray(parsed.rotate180) &&
      parsed.rotate180.length === 1 &&
      parsed.rotate180[0] === 'KeyQ';
    if (isOldDefault) {
      saveBindings(DEFAULT_BINDINGS);
      return DEFAULT_BINDINGS;
    }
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

export function loadVisualSettings(): VisualSettings {
  try {
    const raw = localStorage.getItem(VISUAL_SETTINGS_KEY);
    if (!raw) return DEFAULT_VISUAL_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<VisualSettings>;
    return {
      animatedBg: typeof parsed.animatedBg === 'boolean' ? parsed.animatedBg : true,
      mobileTwoWayRotate:
        typeof parsed.mobileTwoWayRotate === 'boolean' ? parsed.mobileTwoWayRotate : false,
    };
  } catch {
    return DEFAULT_VISUAL_SETTINGS;
  }
}

export function saveVisualSettings(settings: VisualSettings) {
  try {
    localStorage.setItem(VISUAL_SETTINGS_KEY, JSON.stringify(settings));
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

export function formatShortDate(ts: number): string {
  if (!ts) return '-';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return '방금';
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}시간 전`;
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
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
