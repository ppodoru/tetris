import type { AIDifficulty, TSpinFreeRule, TSpinRushDifficulty } from './constants';

const UNIFIED_LEADERBOARD_KEY = 'tetrisUnifiedLeaderboard_v2';
const LEGACY_LEADERBOARD_KEY = 'tetrisLocalLeaderboard';
const LEGACY_SOLO_KEY = 'tetrisSoloRecords';
const MAX_STORED_MATCHES = 400;

export const DIFFICULTY_RANK: Record<AIDifficulty, number> = {
  easy: 1,
  normal: 2,
  hard: 3,
  master: 4,
};

export interface MatchRecord {
  id: string;
  timestamp: number;
  winner: string;
  loser: string;
  winnerLines: number;
  loserLines: number;
  winnerApm: number;
  loserApm: number;
  durationSec: number;
}

export interface PlayerSoloRecord {
  name: string;
  updatedAt: number;
  bestSprintSec: number | null;
  sprintPps: number;
  sprintAt: number | null;
  bestMarathonScore: number;
  marathonLevel: number;
  marathonLines: number;
  marathonAt: number | null;
  aiWins: number;
  aiBestDifficulty: AIDifficulty | null;
  aiBestApm: number;
  aiBestScore: number;
  aiAt: number | null;
  bestTspinRushSec: number | null;
  tspinRushMistakes: number;
  tspinRushAt: number | null;
  bestTspinRushMidSec: number | null;
  tspinRushMidMistakes: number;
  tspinRushMidAt: number | null;
  bestTspinRushAdvSec: number | null;
  tspinRushAdvMistakes: number;
  tspinRushAdvAt: number | null;
  bestTspinFreeSec: number | null;
  tspinFreePps: number;
  tspinFreeAt: number | null;
  bestTspinPtsSec: number | null;
  tspinPtsPps: number;
  tspinPtsAt: number | null;
  bestTspinAtkSec: number | null;
  tspinAtkPps: number;
  tspinAtkAt: number | null;
}

export interface LegacyBattleRecord {
  wins: number;
  losses: number;
}

export interface LeaderboardStore {
  version: 2;
  matches: Record<string, MatchRecord>;
  solo: Record<string, PlayerSoloRecord>;
  legacyBattle: Record<string, LegacyBattleRecord>;
}

export interface BattleRankingEntry {
  name: string;
  wins: number;
  losses: number;
  winRate: number;
  rating: number;
  bestApm: number;
  lastPlayed: number;
}

export interface SprintRankingEntry {
  name: string;
  bestSprintSec: number;
  sprintPps: number;
  achievedAt: number;
}

export interface MarathonRankingEntry {
  name: string;
  bestScore: number;
  level: number;
  lines: number;
  achievedAt: number;
}

export interface AIRankingEntry {
  name: string;
  aiWins: number;
  bestDifficulty: AIDifficulty;
  bestApm: number;
  bestScore: number;
  achievedAt: number;
}

export interface TSpinRushRankingEntry {
  name: string;
  bestSec: number;
  mistakes: number;
  achievedAt: number;
}

export interface TSpinFreeRankingEntry {
  name: string;
  bestSec: number;
  pps: number;
  achievedAt: number;
}

export interface MergeSummary {
  merged: LeaderboardStore;
  addedMatches: number;
  updatedPlayers: number;
}

export function createEmptyStore(): LeaderboardStore {
  return {
    version: 2,
    matches: {},
    solo: {},
    legacyBattle: {},
  };
}

export function createMatchId(winner: string, loser: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const w = winner.slice(0, 6).replace(/[^a-zA-Z0-9가-힣]/g, '');
  const l = loser.slice(0, 6).replace(/[^a-zA-Z0-9가-힣]/g, '');
  return `m_${Date.now()}_${w}_${l}_${rand}`;
}

function emptySolo(name: string): PlayerSoloRecord {
  return {
    name,
    updatedAt: 0,
    bestSprintSec: null,
    sprintPps: 0,
    sprintAt: null,
    bestMarathonScore: 0,
    marathonLevel: 1,
    marathonLines: 0,
    marathonAt: null,
    aiWins: 0,
    aiBestDifficulty: null,
    aiBestApm: 0,
    aiBestScore: 0,
    aiAt: null,
    bestTspinRushSec: null,
    tspinRushMistakes: 0,
    tspinRushAt: null,
    bestTspinRushMidSec: null,
    tspinRushMidMistakes: 0,
    tspinRushMidAt: null,
    bestTspinRushAdvSec: null,
    tspinRushAdvMistakes: 0,
    tspinRushAdvAt: null,
    bestTspinFreeSec: null,
    tspinFreePps: 0,
    tspinFreeAt: null,
    bestTspinPtsSec: null,
    tspinPtsPps: 0,
    tspinPtsAt: null,
    bestTspinAtkSec: null,
    tspinAtkPps: 0,
    tspinAtkAt: null,
  };
}

function sanitizeName(name: string): string {
  return String(name || '').trim().slice(0, 16);
}

// Coerce either a v2 store or a v1 { name: { wins, losses } } map into a clean v2 store
export function normalizeStore(raw: unknown): LeaderboardStore {
  const store = createEmptyStore();
  if (!raw || typeof raw !== 'object') return store;

  const obj = raw as Record<string, unknown>;
  if (obj.version === 2) {
    if (obj.matches && typeof obj.matches === 'object') {
      for (const [id, m] of Object.entries(obj.matches as Record<string, MatchRecord>)) {
        if (m && typeof m === 'object' && m.winner && m.loser) {
          store.matches[id] = {
            id: String(m.id || id),
            timestamp: Number(m.timestamp) || Date.now(),
            winner: sanitizeName(m.winner),
            loser: sanitizeName(m.loser),
            winnerLines: Math.max(0, Number(m.winnerLines) || 0),
            loserLines: Math.max(0, Number(m.loserLines) || 0),
            winnerApm: Math.max(0, Number(m.winnerApm) || 0),
            loserApm: Math.max(0, Number(m.loserApm) || 0),
            durationSec: Math.max(0, Number(m.durationSec) || 0),
          };
        }
      }
    }
    if (obj.solo && typeof obj.solo === 'object') {
      for (const [key, s] of Object.entries(obj.solo as Record<string, Partial<PlayerSoloRecord>>)) {
        const cleanName = sanitizeName(s?.name || key);
        if (!cleanName) continue;
        const base = emptySolo(cleanName);
        store.solo[cleanName] = {
          ...base,
          ...s,
          name: cleanName,
          updatedAt: Number(s?.updatedAt) || 0,
          bestSprintSec:
            typeof s?.bestSprintSec === 'number' && s.bestSprintSec > 0 ? s.bestSprintSec : null,
          sprintPps: Number(s?.sprintPps) || 0,
          sprintAt: typeof s?.sprintAt === 'number' ? s.sprintAt : null,
          bestMarathonScore: Math.max(0, Number(s?.bestMarathonScore) || 0),
          marathonLevel: Math.max(1, Number(s?.marathonLevel) || 1),
          marathonLines: Math.max(0, Number(s?.marathonLines) || 0),
          marathonAt: typeof s?.marathonAt === 'number' ? s.marathonAt : null,
          aiWins: Math.max(0, Number(s?.aiWins) || 0),
          aiBestDifficulty:
            s?.aiBestDifficulty && s.aiBestDifficulty in DIFFICULTY_RANK
              ? s.aiBestDifficulty
              : null,
          aiBestApm: Math.max(0, Number(s?.aiBestApm) || 0),
          aiBestScore: Math.max(0, Number(s?.aiBestScore) || 0),
          aiAt: typeof s?.aiAt === 'number' ? s.aiAt : null,
          bestTspinRushSec:
            typeof s?.bestTspinRushSec === 'number' && s.bestTspinRushSec > 0
              ? s.bestTspinRushSec
              : null,
          tspinRushMistakes: Math.max(0, Number(s?.tspinRushMistakes) || 0),
          tspinRushAt: typeof s?.tspinRushAt === 'number' ? s.tspinRushAt : null,
          bestTspinRushMidSec:
            typeof s?.bestTspinRushMidSec === 'number' && s.bestTspinRushMidSec > 0
              ? s.bestTspinRushMidSec
              : null,
          tspinRushMidMistakes: Math.max(0, Number(s?.tspinRushMidMistakes) || 0),
          tspinRushMidAt: typeof s?.tspinRushMidAt === 'number' ? s.tspinRushMidAt : null,
          bestTspinRushAdvSec:
            typeof s?.bestTspinRushAdvSec === 'number' && s.bestTspinRushAdvSec > 0
              ? s.bestTspinRushAdvSec
              : null,
          tspinRushAdvMistakes: Math.max(0, Number(s?.tspinRushAdvMistakes) || 0),
          tspinRushAdvAt: typeof s?.tspinRushAdvAt === 'number' ? s.tspinRushAdvAt : null,
          bestTspinFreeSec:
            typeof s?.bestTspinFreeSec === 'number' && s.bestTspinFreeSec > 0
              ? s.bestTspinFreeSec
              : null,
          tspinFreePps: Math.max(0, Number(s?.tspinFreePps) || 0),
          tspinFreeAt: typeof s?.tspinFreeAt === 'number' ? s.tspinFreeAt : null,
          bestTspinPtsSec:
            typeof s?.bestTspinPtsSec === 'number' && s.bestTspinPtsSec > 0
              ? s.bestTspinPtsSec
              : null,
          tspinPtsPps: Math.max(0, Number(s?.tspinPtsPps) || 0),
          tspinPtsAt: typeof s?.tspinPtsAt === 'number' ? s.tspinPtsAt : null,
          bestTspinAtkSec:
            typeof s?.bestTspinAtkSec === 'number' && s.bestTspinAtkSec > 0
              ? s.bestTspinAtkSec
              : null,
          tspinAtkPps: Math.max(0, Number(s?.tspinAtkPps) || 0),
          tspinAtkAt: typeof s?.tspinAtkAt === 'number' ? s.tspinAtkAt : null,
        };
      }
    }
    if (obj.legacyBattle && typeof obj.legacyBattle === 'object') {
      for (const [key, lb] of Object.entries(obj.legacyBattle as Record<string, LegacyBattleRecord>)) {
        const cleanName = sanitizeName(key);
        if (!cleanName || !lb) continue;
        store.legacyBattle[cleanName] = {
          wins: Math.max(0, Number(lb.wins) || 0),
          losses: Math.max(0, Number(lb.losses) || 0),
        };
      }
    }
    return store;
  }

  // Migrate legacy v1 { [playerName]: { wins, losses } }
  for (const [key, val] of Object.entries(obj)) {
    const cleanName = sanitizeName(key);
    if (!cleanName || !val || typeof val !== 'object') continue;
    const v = val as { wins?: unknown; losses?: unknown };
    const wins = Math.max(0, Number(v.wins) || 0);
    const losses = Math.max(0, Number(v.losses) || 0);
    if (wins > 0 || losses > 0) {
      store.legacyBattle[cleanName] = { wins, losses };
    }
  }
  return store;
}

function pruneMatches(matches: Record<string, MatchRecord>): Record<string, MatchRecord> {
  const entries = Object.entries(matches);
  if (entries.length <= MAX_STORED_MATCHES) return matches;
  entries.sort((a, b) => b[1].timestamp - a[1].timestamp);
  return Object.fromEntries(entries.slice(0, MAX_STORED_MATCHES));
}

// Idempotent CRDT merge: safe to call repeatedly between any pair of peers or server/client
export function mergeLeaderboardStores(
  localRaw: LeaderboardStore,
  incomingRaw: unknown
): MergeSummary {
  const local = normalizeStore(localRaw);
  const incoming = normalizeStore(incomingRaw);

  const merged: LeaderboardStore = {
    version: 2,
    matches: { ...local.matches },
    solo: { ...local.solo },
    legacyBattle: { ...local.legacyBattle },
  };

  let addedMatches = 0;
  let updatedPlayers = 0;

  // 1. Union matches by unique matchId
  for (const [id, match] of Object.entries(incoming.matches)) {
    if (!merged.matches[id]) {
      merged.matches[id] = match;
      addedMatches++;
    }
  }
  merged.matches = pruneMatches(merged.matches);

  // 2. Merge solo records by best achievement (min sprint time, max marathon/AI records)
  for (const [name, inc] of Object.entries(incoming.solo)) {
    const cur = merged.solo[name];
    if (!cur) {
      merged.solo[name] = { ...inc };
      updatedPlayers++;
      continue;
    }

    let changed = false;
    const next: PlayerSoloRecord = { ...cur };

    if (
      inc.bestSprintSec !== null &&
      (cur.bestSprintSec === null || inc.bestSprintSec < cur.bestSprintSec)
    ) {
      next.bestSprintSec = inc.bestSprintSec;
      next.sprintPps = inc.sprintPps;
      next.sprintAt = inc.sprintAt;
      changed = true;
    }

    if (inc.bestMarathonScore > cur.bestMarathonScore) {
      next.bestMarathonScore = inc.bestMarathonScore;
      next.marathonLevel = inc.marathonLevel;
      next.marathonLines = inc.marathonLines;
      next.marathonAt = inc.marathonAt;
      changed = true;
    }

    if (inc.aiWins > cur.aiWins) {
      next.aiWins = inc.aiWins;
      changed = true;
    }

    if (
      inc.aiBestDifficulty &&
      (!cur.aiBestDifficulty ||
        DIFFICULTY_RANK[inc.aiBestDifficulty] > DIFFICULTY_RANK[cur.aiBestDifficulty])
    ) {
      next.aiBestDifficulty = inc.aiBestDifficulty;
      next.aiAt = inc.aiAt;
      changed = true;
    }

    if (inc.aiBestApm > cur.aiBestApm) {
      next.aiBestApm = inc.aiBestApm;
      changed = true;
    }

    if (inc.aiBestScore > cur.aiBestScore) {
      next.aiBestScore = inc.aiBestScore;
      changed = true;
    }

    if (
      inc.bestTspinRushSec !== null &&
      (cur.bestTspinRushSec === null || inc.bestTspinRushSec < cur.bestTspinRushSec)
    ) {
      next.bestTspinRushSec = inc.bestTspinRushSec;
      next.tspinRushMistakes = inc.tspinRushMistakes;
      next.tspinRushAt = inc.tspinRushAt;
      changed = true;
    }

    if (
      inc.bestTspinRushMidSec !== null &&
      (cur.bestTspinRushMidSec === null || inc.bestTspinRushMidSec < cur.bestTspinRushMidSec)
    ) {
      next.bestTspinRushMidSec = inc.bestTspinRushMidSec;
      next.tspinRushMidMistakes = inc.tspinRushMidMistakes;
      next.tspinRushMidAt = inc.tspinRushMidAt;
      changed = true;
    }

    if (
      inc.bestTspinRushAdvSec !== null &&
      (cur.bestTspinRushAdvSec === null || inc.bestTspinRushAdvSec < cur.bestTspinRushAdvSec)
    ) {
      next.bestTspinRushAdvSec = inc.bestTspinRushAdvSec;
      next.tspinRushAdvMistakes = inc.tspinRushAdvMistakes;
      next.tspinRushAdvAt = inc.tspinRushAdvAt;
      changed = true;
    }

    if (
      inc.bestTspinFreeSec !== null &&
      (cur.bestTspinFreeSec === null || inc.bestTspinFreeSec < cur.bestTspinFreeSec)
    ) {
      next.bestTspinFreeSec = inc.bestTspinFreeSec;
      next.tspinFreePps = inc.tspinFreePps;
      next.tspinFreeAt = inc.tspinFreeAt;
      changed = true;
    }

    if (
      inc.bestTspinPtsSec !== null &&
      (cur.bestTspinPtsSec === null || inc.bestTspinPtsSec < cur.bestTspinPtsSec)
    ) {
      next.bestTspinPtsSec = inc.bestTspinPtsSec;
      next.tspinPtsPps = inc.tspinPtsPps;
      next.tspinPtsAt = inc.tspinPtsAt;
      changed = true;
    }

    if (
      inc.bestTspinAtkSec !== null &&
      (cur.bestTspinAtkSec === null || inc.bestTspinAtkSec < cur.bestTspinAtkSec)
    ) {
      next.bestTspinAtkSec = inc.bestTspinAtkSec;
      next.tspinAtkPps = inc.tspinAtkPps;
      next.tspinAtkAt = inc.tspinAtkAt;
      changed = true;
    }

    if (changed) {
      next.updatedAt = Math.max(cur.updatedAt, inc.updatedAt, Date.now());
      merged.solo[name] = next;
      updatedPlayers++;
    }
  }

  // 3. Preserve legacy battle totals via max
  for (const [name, incLb] of Object.entries(incoming.legacyBattle)) {
    const curLb = merged.legacyBattle[name];
    if (!curLb) {
      merged.legacyBattle[name] = { ...incLb };
      updatedPlayers++;
    } else if (incLb.wins > curLb.wins || incLb.losses > curLb.losses) {
      merged.legacyBattle[name] = {
        wins: Math.max(curLb.wins, incLb.wins),
        losses: Math.max(curLb.losses, incLb.losses),
      };
    }
  }

  return { merged, addedMatches, updatedPlayers };
}

export function loadLeaderboardStore(currentPlayerName?: string): LeaderboardStore {
  try {
    const rawV2 = localStorage.getItem(UNIFIED_LEADERBOARD_KEY);
    if (rawV2) {
      return normalizeStore(JSON.parse(rawV2));
    }

    // One-time migration from legacy keys
    let migrated = createEmptyStore();
    const rawLegacy = localStorage.getItem(LEGACY_LEADERBOARD_KEY);
    if (rawLegacy) {
      migrated = normalizeStore(JSON.parse(rawLegacy));
    }

    const rawSolo = localStorage.getItem(LEGACY_SOLO_KEY);
    if (rawSolo && currentPlayerName) {
      const s = JSON.parse(rawSolo) as {
        bestSprintSec?: number | null;
        bestMarathonScore?: number;
        bestMarathonLines?: number;
      };
      const clean = sanitizeName(currentPlayerName);
      if (clean && (s.bestSprintSec || s.bestMarathonScore)) {
        const rec = emptySolo(clean);
        rec.updatedAt = Date.now();
        if (typeof s.bestSprintSec === 'number' && s.bestSprintSec > 0) {
          rec.bestSprintSec = s.bestSprintSec;
          rec.sprintAt = Date.now();
        }
        if (typeof s.bestMarathonScore === 'number' && s.bestMarathonScore > 0) {
          rec.bestMarathonScore = s.bestMarathonScore;
          rec.marathonLines = Number(s.bestMarathonLines) || 0;
          rec.marathonLevel = Math.floor(rec.marathonLines / 10) + 1;
          rec.marathonAt = Date.now();
        }
        migrated.solo[clean] = rec;
      }
    }

    saveLeaderboardStore(migrated);
    return migrated;
  } catch {
    return createEmptyStore();
  }
}

export function saveLeaderboardStore(store: LeaderboardStore) {
  try {
    localStorage.setItem(UNIFIED_LEADERBOARD_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function clearLeaderboardStore(): LeaderboardStore {
  const empty = createEmptyStore();
  saveLeaderboardStore(empty);
  try {
    localStorage.removeItem(LEGACY_LEADERBOARD_KEY);
  } catch {
    // ignore
  }
  return empty;
}

export function recordBattleMatch(
  store: LeaderboardStore,
  match: MatchRecord
): LeaderboardStore {
  const cleanMatch: MatchRecord = {
    ...match,
    winner: sanitizeName(match.winner) || 'Player',
    loser: sanitizeName(match.loser) || 'Opponent',
  };
  const next: LeaderboardStore = {
    ...store,
    matches: pruneMatches({
      ...store.matches,
      [cleanMatch.id]: cleanMatch,
    }),
  };
  saveLeaderboardStore(next);
  return next;
}

export function recordSprintAchievement(
  store: LeaderboardStore,
  playerName: string,
  timeSec: number,
  pps: number
): { store: LeaderboardStore; isNewRecord: boolean } {
  const name = sanitizeName(playerName) || 'Player';
  const cur = store.solo[name] ?? emptySolo(name);
  const isNewRecord = cur.bestSprintSec === null || timeSec < cur.bestSprintSec;

  if (!isNewRecord) {
    return { store, isNewRecord: false };
  }

  const now = Date.now();
  const next: LeaderboardStore = {
    ...store,
    solo: {
      ...store.solo,
      [name]: {
        ...cur,
        name,
        updatedAt: now,
        bestSprintSec: Number(timeSec.toFixed(2)),
        sprintPps: Number(pps.toFixed(2)),
        sprintAt: now,
      },
    },
  };
  saveLeaderboardStore(next);
  return { store: next, isNewRecord: true };
}

export function recordMarathonAchievement(
  store: LeaderboardStore,
  playerName: string,
  score: number,
  level: number,
  lines: number
): { store: LeaderboardStore; isNewRecord: boolean } {
  const name = sanitizeName(playerName) || 'Player';
  const cur = store.solo[name] ?? emptySolo(name);
  const isNewRecord = score > cur.bestMarathonScore;

  if (!isNewRecord || score <= 0) {
    return { store, isNewRecord: false };
  }

  const now = Date.now();
  const next: LeaderboardStore = {
    ...store,
    solo: {
      ...store.solo,
      [name]: {
        ...cur,
        name,
        updatedAt: now,
        bestMarathonScore: score,
        marathonLevel: level,
        marathonLines: lines,
        marathonAt: now,
      },
    },
  };
  saveLeaderboardStore(next);
  return { store: next, isNewRecord: true };
}

export function recordAIVictory(
  store: LeaderboardStore,
  playerName: string,
  difficulty: AIDifficulty,
  apm: number,
  score: number
): { store: LeaderboardStore; isNewRecord: boolean } {
  const name = sanitizeName(playerName) || 'Player';
  const cur = store.solo[name] ?? emptySolo(name);
  const now = Date.now();

  const isHigherDiff =
    !cur.aiBestDifficulty || DIFFICULTY_RANK[difficulty] > DIFFICULTY_RANK[cur.aiBestDifficulty];
  const isNewRecord = isHigherDiff || apm > cur.aiBestApm || cur.aiWins === 0;

  const next: LeaderboardStore = {
    ...store,
    solo: {
      ...store.solo,
      [name]: {
        ...cur,
        name,
        updatedAt: now,
        aiWins: cur.aiWins + 1,
        aiBestDifficulty: isHigherDiff ? difficulty : cur.aiBestDifficulty,
        aiBestApm: Math.max(cur.aiBestApm, Number(apm.toFixed(1))),
        aiBestScore: Math.max(cur.aiBestScore, score),
        aiAt: now,
      },
    },
  };
  saveLeaderboardStore(next);
  return { store: next, isNewRecord };
}

export function recordTSpinRushAchievement(
  store: LeaderboardStore,
  playerName: string,
  timeSec: number,
  mistakes: number,
  difficulty: TSpinRushDifficulty = 'beginner'
): { store: LeaderboardStore; isNewRecord: boolean } {
  const name = sanitizeName(playerName) || 'Player';
  const cur = store.solo[name] ?? emptySolo(name);
  const prevBest =
    difficulty === 'intermediate'
      ? cur.bestTspinRushMidSec
      : difficulty === 'advanced'
        ? cur.bestTspinRushAdvSec
        : cur.bestTspinRushSec;
  const isNewRecord = prevBest === null || timeSec < prevBest;

  if (!isNewRecord) {
    return { store, isNewRecord: false };
  }

  const now = Date.now();
  const patch: Partial<PlayerSoloRecord> =
    difficulty === 'intermediate'
      ? {
          bestTspinRushMidSec: Number(timeSec.toFixed(2)),
          tspinRushMidMistakes: Math.max(0, mistakes),
          tspinRushMidAt: now,
        }
      : difficulty === 'advanced'
        ? {
            bestTspinRushAdvSec: Number(timeSec.toFixed(2)),
            tspinRushAdvMistakes: Math.max(0, mistakes),
            tspinRushAdvAt: now,
          }
        : {
            bestTspinRushSec: Number(timeSec.toFixed(2)),
            tspinRushMistakes: Math.max(0, mistakes),
            tspinRushAt: now,
          };

  const next: LeaderboardStore = {
    ...store,
    solo: {
      ...store.solo,
      [name]: {
        ...cur,
        ...patch,
        name,
        updatedAt: now,
      },
    },
  };
  saveLeaderboardStore(next);
  return { store: next, isNewRecord: true };
}

export function recordTSpinFreeAchievement(
  store: LeaderboardStore,
  playerName: string,
  timeSec: number,
  pps: number,
  rule: TSpinFreeRule = 'count10'
): { store: LeaderboardStore; isNewRecord: boolean } {
  const name = sanitizeName(playerName) || 'Player';
  const cur = store.solo[name] ?? emptySolo(name);

  const prevBest =
    rule === 'points20'
      ? cur.bestTspinPtsSec
      : rule === 'attack40'
        ? cur.bestTspinAtkSec
        : cur.bestTspinFreeSec;
  const isNewRecord = prevBest === null || timeSec < prevBest;

  if (!isNewRecord) {
    return { store, isNewRecord: false };
  }

  const now = Date.now();
  const patch: Partial<PlayerSoloRecord> =
    rule === 'points20'
      ? {
          bestTspinPtsSec: Number(timeSec.toFixed(2)),
          tspinPtsPps: Number(pps.toFixed(2)),
          tspinPtsAt: now,
        }
      : rule === 'attack40'
        ? {
            bestTspinAtkSec: Number(timeSec.toFixed(2)),
            tspinAtkPps: Number(pps.toFixed(2)),
            tspinAtkAt: now,
          }
        : {
            bestTspinFreeSec: Number(timeSec.toFixed(2)),
            tspinFreePps: Number(pps.toFixed(2)),
            tspinFreeAt: now,
          };

  const next: LeaderboardStore = {
    ...store,
    solo: {
      ...store.solo,
      [name]: {
        ...cur,
        ...patch,
        name,
        updatedAt: now,
      },
    },
  };
  saveLeaderboardStore(next);
  return { store: next, isNewRecord: true };
}

// Compute ELO-rated 1v1 rankings deterministically from merged matches + legacy totals
export function computeBattleRankings(store: LeaderboardStore): BattleRankingEntry[] {
  const map = new Map<
    string,
    { wins: number; losses: number; rating: number; bestApm: number; lastPlayed: number }
  >();

  const ensure = (name: string) => {
    let entry = map.get(name);
    if (!entry) {
      entry = { wins: 0, losses: 0, rating: 1000, bestApm: 0, lastPlayed: 0 };
      map.set(name, entry);
    }
    return entry;
  };

  // Seed legacy counts first
  for (const [name, lb] of Object.entries(store.legacyBattle)) {
    const e = ensure(name);
    e.wins += lb.wins;
    e.losses += lb.losses;
    e.rating += (lb.wins - lb.losses) * 14;
  }

  // Replay all match records chronologically for deterministic ELO
  const chronological = Object.values(store.matches).sort((a, b) => a.timestamp - b.timestamp);
  for (const m of chronological) {
    const w = ensure(m.winner);
    const l = ensure(m.loser);

    const expectedW = 1 / (1 + Math.pow(10, (l.rating - w.rating) / 400));
    const delta = Math.round(32 * (1 - expectedW));

    w.wins++;
    l.losses++;
    w.rating += delta;
    l.rating = Math.max(100, l.rating - delta);
    w.bestApm = Math.max(w.bestApm, m.winnerApm);
    l.bestApm = Math.max(l.bestApm, m.loserApm);
    w.lastPlayed = Math.max(w.lastPlayed, m.timestamp);
    l.lastPlayed = Math.max(l.lastPlayed, m.timestamp);
  }

  return Array.from(map.entries())
    .map(([name, s]) => {
      const total = s.wins + s.losses;
      return {
        name,
        wins: s.wins,
        losses: s.losses,
        winRate: total > 0 ? Math.round((s.wins / total) * 100) : 0,
        rating: s.rating,
        bestApm: s.bestApm,
        lastPlayed: s.lastPlayed,
      };
    })
    .sort((a, b) => b.rating - a.rating || b.wins - a.wins || a.losses - b.losses);
}

export function computeSprintRankings(store: LeaderboardStore): SprintRankingEntry[] {
  return Object.values(store.solo)
    .filter((s) => s.bestSprintSec !== null && s.bestSprintSec > 0)
    .map((s) => ({
      name: s.name,
      bestSprintSec: s.bestSprintSec!,
      sprintPps: s.sprintPps,
      achievedAt: s.sprintAt || s.updatedAt,
    }))
    .sort((a, b) => a.bestSprintSec - b.bestSprintSec);
}

export function computeMarathonRankings(store: LeaderboardStore): MarathonRankingEntry[] {
  return Object.values(store.solo)
    .filter((s) => s.bestMarathonScore > 0)
    .map((s) => ({
      name: s.name,
      bestScore: s.bestMarathonScore,
      level: s.marathonLevel,
      lines: s.marathonLines,
      achievedAt: s.marathonAt || s.updatedAt,
    }))
    .sort((a, b) => b.bestScore - a.bestScore);
}

export function computeAIRankings(store: LeaderboardStore): AIRankingEntry[] {
  return Object.values(store.solo)
    .filter((s) => s.aiWins > 0 && s.aiBestDifficulty !== null)
    .map((s) => ({
      name: s.name,
      aiWins: s.aiWins,
      bestDifficulty: s.aiBestDifficulty!,
      bestApm: s.aiBestApm,
      bestScore: s.aiBestScore,
      achievedAt: s.aiAt || s.updatedAt,
    }))
    .sort(
      (a, b) =>
        DIFFICULTY_RANK[b.bestDifficulty] - DIFFICULTY_RANK[a.bestDifficulty] ||
        b.aiWins - a.aiWins ||
        b.bestApm - a.bestApm
    );
}

export function computeTSpinRushRankings(
  store: LeaderboardStore,
  difficulty: TSpinRushDifficulty = 'beginner'
): TSpinRushRankingEntry[] {
  return Object.values(store.solo)
    .map((s) => {
      if (difficulty === 'intermediate') {
        return {
          name: s.name,
          bestSec: s.bestTspinRushMidSec,
          mistakes: s.tspinRushMidMistakes,
          achievedAt: s.tspinRushMidAt || s.updatedAt,
        };
      }
      if (difficulty === 'advanced') {
        return {
          name: s.name,
          bestSec: s.bestTspinRushAdvSec,
          mistakes: s.tspinRushAdvMistakes,
          achievedAt: s.tspinRushAdvAt || s.updatedAt,
        };
      }
      return {
        name: s.name,
        bestSec: s.bestTspinRushSec,
        mistakes: s.tspinRushMistakes,
        achievedAt: s.tspinRushAt || s.updatedAt,
      };
    })
    .filter((e): e is TSpinRushRankingEntry => e.bestSec !== null && e.bestSec > 0)
    .sort((a, b) => a.bestSec - b.bestSec);
}

export function computeTSpinFreeRankings(
  store: LeaderboardStore,
  rule: TSpinFreeRule = 'count10'
): TSpinFreeRankingEntry[] {
  return Object.values(store.solo)
    .map((s) => {
      if (rule === 'points20') {
        return {
          name: s.name,
          bestSec: s.bestTspinPtsSec,
          pps: s.tspinPtsPps,
          achievedAt: s.tspinPtsAt || s.updatedAt,
        };
      }
      if (rule === 'attack40') {
        return {
          name: s.name,
          bestSec: s.bestTspinAtkSec,
          pps: s.tspinAtkPps,
          achievedAt: s.tspinAtkAt || s.updatedAt,
        };
      }
      return {
        name: s.name,
        bestSec: s.bestTspinFreeSec,
        pps: s.tspinFreePps,
        achievedAt: s.tspinFreeAt || s.updatedAt,
      };
    })
    .filter((e): e is TSpinFreeRankingEntry => e.bestSec !== null && e.bestSec > 0)
    .sort((a, b) => a.bestSec - b.bestSec);
}

export function getRecentMatches(store: LeaderboardStore, limit = 25): MatchRecord[] {
  return Object.values(store.matches)
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, limit);
}

export type GradeTier = 's-plus' | 's' | 'a' | 'b' | 'c';

export interface GradeInfo {
  grade: string;
  tier: GradeTier;
}

export function computeSoloGrade(
  mode: 'sprint' | 'tspin-rush' | 'tspin-free' | 'marathon',
  value: number,
  rushDifficulty: TSpinRushDifficulty = 'beginner'
): GradeInfo {
  if (mode === 'sprint') {
    if (value <= 45) return { grade: 'S+', tier: 's-plus' };
    if (value <= 65) return { grade: 'S', tier: 's' };
    if (value <= 95) return { grade: 'A', tier: 'a' };
    if (value <= 130) return { grade: 'B', tier: 'b' };
    return { grade: 'C', tier: 'c' };
  }

  if (mode === 'tspin-rush') {
    const mult = rushDifficulty === 'beginner' ? 1 : 1.55;
    if (value <= 26 * mult) return { grade: 'S+', tier: 's-plus' };
    if (value <= 38 * mult) return { grade: 'S', tier: 's' };
    if (value <= 55 * mult) return { grade: 'A', tier: 'a' };
    if (value <= 80 * mult) return { grade: 'B', tier: 'b' };
    return { grade: 'C', tier: 'c' };
  }

  if (mode === 'tspin-free') {
    if (value <= 65) return { grade: 'S+', tier: 's-plus' };
    if (value <= 95) return { grade: 'S', tier: 's' };
    if (value <= 140) return { grade: 'A', tier: 'a' };
    if (value <= 200) return { grade: 'B', tier: 'b' };
    return { grade: 'C', tier: 'c' };
  }

  // marathon (score)
  if (value >= 80000) return { grade: 'S+', tier: 's-plus' };
  if (value >= 45000) return { grade: 'S', tier: 's' };
  if (value >= 22000) return { grade: 'A', tier: 'a' };
  if (value >= 8000) return { grade: 'B', tier: 'b' };
  return { grade: 'C', tier: 'c' };
}

export function countTotalUniquePlayers(store: LeaderboardStore): number {
  const names = new Set<string>();
  Object.keys(store.solo).forEach((n) => names.add(n));
  Object.keys(store.legacyBattle).forEach((n) => names.add(n));
  Object.values(store.matches).forEach((m) => {
    names.add(m.winner);
    names.add(m.loser);
  });
  return names.size;
}
