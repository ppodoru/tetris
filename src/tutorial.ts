import { COLS, ROWS, type PieceType, type TSpinRushDifficulty } from './constants';
import type { ClearEvent, Piece, TetrisEngine } from './engine';

const TUTORIAL_PROGRESS_KEY = 'tetrisTutorialCompletedSteps';
const DRILL_STATS_KEY = 'tetrisDrillStatsV1';

export type TrainingTrack = 'basic' | 'advanced' | 'drill';

export interface TargetCell {
  x: number;
  y: number;
}

export type CoachActionType =
  | 'left'
  | 'right'
  | 'down'
  | 'rotateCW'
  | 'rotateCCW'
  | 'hardDrop'
  | 'hold'
  | 'free';

export interface LiveCoachPrompt {
  action: CoachActionType;
  symbol: string;
  title: string;
  pcCue: string;
  mobileCue: string;
  accent: 'cyan' | 'gold' | 'purple' | 'green' | 'pink';
  highlightHold?: boolean;
  highlightTapSide?: 'left' | 'right';
}

export interface TutorialStep {
  id: string;
  track: 'basic' | 'advanced';
  stepNumber: number;
  badge: string;
  title: string;
  clearSummary: string;
  targetCells: TargetCell[];
  getTargetCells?: (engine: TetrisEngine) => TargetCell[];
  buildGrid: () => (string | null)[][];
  queue: PieceType[];
  holdPiece?: PieceType | null;
  garbageQueue?: number[];
  getLivePrompt: (engine: TetrisEngine) => LiveCoachPrompt;
  checkComplete: (engine: TetrisEngine, lastClear: ClearEvent | null) => boolean;
}

export type DrillCategory =
  | 'tsd-cw'
  | 'tsd-ccw'
  | 'setup-sz'
  | 'setup-lj'
  | 'donate-tsd'
  | 'hold-tsd'
  | 'hold-setup-tsd'
  | 'clear-then-tsd'
  | 'tspin-single'
  | 'tspin-mini'
  | 'b2b-chain'
  | 'tst'
  | 'setup-tst'
  | 'opening-tsd'
  | 'dt-cannon'
  | 'stsd-build'
  | 'double-clear-tsd'
  | 'mid-4piece-build'
  | 'hold-b2b-tsd'
  | 'triple-setup-tst'
  | 'mid-4piece-oroof'
  | 'mid-4piece-mko'
  | 'skim-tst'
  | 'full-build';

export type DrillFilter =
  | 'all'
  | 'rush-beginner'
  | 'rush-mid'
  | 'basics'
  | 'setup'
  | 'b2b-dt'
  | 'tst'
  | 'build-tsd'
  | 'build-tst';

export const DRILL_FILTERS: Array<{
  id: DrillFilter;
  label: string;
  categories: DrillCategory[];
  buildGoalType?: 'tsd' | 'tst';
}> = [
  {
    id: 'all',
    label: '전체',
    categories: [
      'tsd-cw',
      'tsd-ccw',
      'setup-sz',
      'setup-lj',
      'donate-tsd',
      'hold-tsd',
      'hold-setup-tsd',
      'clear-then-tsd',
      'tspin-single',
      'tspin-mini',
      'b2b-chain',
      'tst',
      'setup-tst',
      'opening-tsd',
      'dt-cannon',
      'stsd-build',
      'double-clear-tsd',
      'mid-4piece-build',
      'hold-b2b-tsd',
      'triple-setup-tst',
      'mid-4piece-oroof',
      'mid-4piece-mko',
      'skim-tst',
      'full-build',
    ],
  },
  {
    id: 'rush-beginner',
    label: '러시 초급',
    categories: [
      'tsd-cw',
      'tsd-ccw',
      'hold-tsd',
      'tspin-single',
      'tspin-mini',
      'setup-sz',
      'setup-lj',
      'donate-tsd',
      'clear-then-tsd',
      'hold-setup-tsd',
      'tst',
      'setup-tst',
      'b2b-chain',
    ],
  },
  {
    id: 'rush-mid',
    label: '러시 중급',
    categories: [
      'dt-cannon',
      'stsd-build',
      'double-clear-tsd',
      'opening-tsd',
      'mid-4piece-build',
      'hold-b2b-tsd',
      'triple-setup-tst',
      'mid-4piece-oroof',
      'mid-4piece-mko',
      'skim-tst',
    ],
  },
  {
    id: 'basics',
    label: '기본·Mini',
    categories: ['tsd-cw', 'tsd-ccw', 'hold-tsd', 'tspin-single', 'tspin-mini'],
  },
  {
    id: 'setup',
    label: '지붕·스킴',
    categories: [
      'setup-sz',
      'setup-lj',
      'donate-tsd',
      'clear-then-tsd',
      'hold-setup-tsd',
      'double-clear-tsd',
      'skim-tst',
    ],
  },
  {
    id: 'b2b-dt',
    label: 'B2B·DT캐논',
    categories: ['b2b-chain', 'dt-cannon', 'stsd-build', 'hold-b2b-tsd'],
  },
  {
    id: 'tst',
    label: 'TST 6줄',
    categories: ['tst', 'setup-tst', 'triple-setup-tst', 'skim-tst', 'dt-cannon'],
  },
  {
    id: 'build-tsd',
    label: '빈보드 TSD',
    categories: ['full-build'],
    buildGoalType: 'tsd',
  },
  {
    id: 'build-tst',
    label: '빈보드 TST',
    categories: ['full-build'],
    buildGoalType: 'tst',
  },
];

export interface DrillScenario {
  uid: number;
  category: DrillCategory;
  variantKey?: string;
  badge: string;
  title: string;
  subtitle: string;
  goalLabel: string;
  buildGrid: () => (string | null)[][];
  queue: PieceType[];
  holdPiece?: PieceType | null;
  getTargetCells: (engine: TetrisEngine) => TargetCell[];
  getLivePrompt: (engine: TetrisEngine) => LiveCoachPrompt;
  checkComplete: (engine: TetrisEngine, lastClear: ClearEvent | null) => boolean;
  checkFailed: (engine: TetrisEngine, lastClear: ClearEvent | null) => boolean;
}

export interface DrillStats {
  bestStreak: number;
  totalSolved: number;
  totalSec: number;
}

export interface AttackTableRow {
  move: string;
  lines: string;
  attack: string;
  note: string;
  highlight?: 'cyan' | 'purple' | 'gold' | 'green';
}

export const ATTACK_TABLE: AttackTableRow[] = [
  { move: 'Single', lines: '1줄', attack: '0줄', note: '단독 공격 없음 (콤보·서지 발동용)' },
  { move: 'Double', lines: '2줄', attack: '1줄', note: '기본 견제 공격' },
  { move: 'Triple', lines: '3줄', attack: '2줄', note: '중간 공격' },
  { move: 'Tetris', lines: '4줄', attack: '4줄', note: 'I 블록 4줄 동시 클리어 · B2B 유지', highlight: 'cyan' },
  { move: 'All-Spin (Z/S/L/J/I)', lines: '1~3줄', attack: '0~2줄', note: '4방향 막힌 회전 클리어 · B2B 유지!', highlight: 'cyan' },
  { move: 'T-Spin Mini', lines: '1~2줄', attack: '0~1줄', note: '얕은 T 회전 · B2B 유지', highlight: 'purple' },
  { move: 'T-Spin Single', lines: '1줄', attack: '2줄', note: '1줄로 2줄 공격! · B2B 유지', highlight: 'purple' },
  { move: 'T-Spin Double', lines: '2줄', attack: '4줄', note: '2줄로 테트리스급 4줄 공격!', highlight: 'purple' },
  { move: 'T-Spin Triple', lines: '3줄', attack: '6줄', note: '최강 T-Spin 6줄 공격!', highlight: 'purple' },
  { move: 'B2B / Surge', lines: '연속', attack: '+1 / +4↑', note: '연속 시 +1줄 · 4연속↑ 후 일반 클리어 시 서지 폭딜!', highlight: 'gold' },
  { move: 'Combo (곱연산)', lines: '연속', attack: '×1.25↑', note: 'TETR.IO 방식: T-Spin·Tetris 콤보 시 배수 폭발', highlight: 'green' },
  { move: 'Perfect Clear', lines: '전부 비움', attack: '+10줄', note: '보드 블록 0개 달성 시 초대형 공격!', highlight: 'gold' },
  { move: 'Margin Time', lines: '1:30↑', attack: '×1.5~3.0', note: '1v1 90초 이후 30초마다 모든 공격 배율 상승!', highlight: 'gold' },
];

function makeGrid(bottomRows: string[]): (string | null)[][] {
  const grid: (string | null)[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const startRow = ROWS - bottomRows.length;
  bottomRows.forEach((pattern, idx) => {
    const y = startRow + idx;
    if (y < 0 || y >= ROWS) return;
    for (let x = 0; x < COLS; x++) {
      const ch = pattern[x];
      grid[y][x] = ch && ch !== '.' ? ch : null;
    }
  });
  return grid;
}

// Actual occupied column bounds of a piece (independent of rotation matrix padding)
function getPieceColBounds(piece: Piece): { minCol: number; maxCol: number } {
  let minCol = COLS;
  let maxCol = -1;
  piece.shape.forEach((row) => {
    row.forEach((cell, cIdx) => {
      if (cell) {
        const col = piece.x + cIdx;
        if (col < minCol) minCol = col;
        if (col > maxCol) maxCol = col;
      }
    });
  });
  return { minCol, maxCol };
}

function guideVerticalIToRightWell(piece: Piece, dropTitle: string): LiveCoachPrompt {
  const isVertical = piece.rotation === 1 || piece.rotation === 3;
  if (!isVertical) {
    return {
      action: 'rotateCW',
      symbol: '↻',
      title: '세로로 회전!',
      pcCue: '↑ 키 1번',
      mobileCue: '오른쪽 화면 탭',
      accent: 'cyan',
      highlightTapSide: 'right',
    };
  }
  const { maxCol } = getPieceColBounds(piece);
  if (maxCol < 9) {
    return {
      action: 'right',
      symbol: '→',
      title: '오른쪽 끝까지 이동!',
      pcCue: '→ 키로 끝까지',
      mobileCue: '오른쪽으로 드래그',
      accent: 'cyan',
    };
  }
  return {
    action: 'hardDrop',
    symbol: '⤓',
    title: dropTitle,
    pcCue: 'Space 키',
    mobileCue: '아래로 빠르게 플릭 ↓',
    accent: 'gold',
  };
}

// Guide a standard hard-drop placement for a setup piece (exact rotation + exact minCol)
function guideSetupPlacement(
  piece: Piece,
  targetRotations: number[],
  targetMinCol: number,
  rotTitle: string,
  dropTitle: string,
  preferCCW = false
): LiveCoachPrompt {
  if (!targetRotations.includes(piece.rotation)) {
    return preferCCW
      ? {
          action: 'rotateCCW',
          symbol: '↺',
          title: rotTitle,
          pcCue: 'Z 키 1번',
          mobileCue: '왼쪽 화면 탭',
          accent: 'cyan',
          highlightTapSide: 'left',
        }
      : {
          action: 'rotateCW',
          symbol: '↻',
          title: rotTitle,
          pcCue: '↑ 키로 회전',
          mobileCue: '오른쪽 화면 탭',
          accent: 'cyan',
          highlightTapSide: 'right',
        };
  }

  const { minCol } = getPieceColBounds(piece);
  if (minCol < targetMinCol) {
    return {
      action: 'right',
      symbol: '→',
      title: '반짝이는 칸으로 오른쪽 이동',
      pcCue: '→ 키',
      mobileCue: '오른쪽으로 드래그',
      accent: 'cyan',
    };
  }
  if (minCol > targetMinCol) {
    return {
      action: 'left',
      symbol: '←',
      title: '반짝이는 칸으로 왼쪽 이동',
      pcCue: '← 키',
      mobileCue: '왼쪽으로 드래그',
      accent: 'cyan',
    };
  }
  return {
    action: 'hardDrop',
    symbol: '⤓',
    title: dropTitle,
    pcCue: 'Space 키',
    mobileCue: '아래로 빠르게 플릭 ↓',
    accent: 'gold',
  };
}

// Reusable live coach for T-Spin Double (CW for left overhang, CCW for right overhang)
function guideTSpinDouble(
  engine: TetrisEngine,
  cx: number,
  bottomY: number,
  spinDir: 'cw' | 'ccw',
  stepLabel?: string
): LiveCoachPrompt {
  const p = engine.currentPiece;
  const prefix = stepLabel ? `[${stepLabel}] ` : '';
  if (!p || p.type !== 'T') {
    return {
      action: 'free',
      symbol: '↻',
      title: '상단 ↻ 버튼으로 다시 시도!',
      pcCue: '상단 ↻ 버튼',
      mobileCue: '상단 ↻ 버튼',
      accent: 'pink',
    };
  }

  const targetX = cx - 1;
  const targetY = bottomY - 2;

  // Already rotated into the TSD pocket -> lock it!
  if (p.rotation === 2 && p.x === targetX && p.y >= targetY) {
    return {
      action: 'hardDrop',
      symbol: '⤓',
      title: `${prefix}성공! 지금 내려놓기!`,
      pcCue: 'Space 키',
      mobileCue: '아래로 플릭 ↓',
      accent: 'green',
    };
  }

  const entryRot = spinDir === 'cw' ? 1 : 3;
  if (p.rotation !== entryRot) {
    return spinDir === 'cw'
      ? {
          action: 'rotateCW',
          symbol: '↻',
          title: `${prefix}먼저 세로(ㅏ)로 회전!`,
          pcCue: '↑ 키 1번',
          mobileCue: '오른쪽 화면 탭',
          accent: 'purple',
          highlightTapSide: 'right',
        }
      : {
          action: 'rotateCCW',
          symbol: '↺',
          title: `${prefix}먼저 세로(ㅓ)로 회전!`,
          pcCue: 'Z 키 1번 (반시계)',
          mobileCue: '왼쪽 화면 탭',
          accent: 'purple',
          highlightTapSide: 'left',
        };
  }

  if (p.x < targetX) {
    return {
      action: 'right',
      symbol: '→',
      title: `${prefix}홈 입구로 오른쪽 이동`,
      pcCue: '→ 키',
      mobileCue: '오른쪽으로 드래그',
      accent: 'cyan',
    };
  }
  if (p.x > targetX) {
    return {
      action: 'left',
      symbol: '←',
      title: `${prefix}홈 입구로 왼쪽 이동`,
      pcCue: '← 키',
      mobileCue: '왼쪽으로 드래그',
      accent: 'cyan',
    };
  }

  if (!engine.isTouchingGround()) {
    return {
      action: 'down',
      symbol: '↓',
      title: `${prefix}바닥까지 천천히 내리기!`,
      pcCue: '↓ 키 꾹 (Space 금지!)',
      mobileCue: '천천히 아래로 드래그 (플릭 금지!)',
      accent: 'gold',
    };
  }

  return spinDir === 'cw'
    ? {
        action: 'rotateCW',
        symbol: '↻',
        title: `${prefix}지금 시계 회전으로 쏙 끼우기!`,
        pcCue: '↑ 키 1번!',
        mobileCue: '오른쪽 화면 1번 탭!',
        accent: 'purple',
        highlightTapSide: 'right',
      }
    : {
        action: 'rotateCCW',
        symbol: '↺',
        title: `${prefix}지금 반시계 회전으로 쏙 끼우기!`,
        pcCue: 'Z 키 1번!',
        mobileCue: '왼쪽 화면 1번 탭!',
        accent: 'purple',
        highlightTapSide: 'left',
      };
}

// Reusable live coach for T-Spin Triple (SRS Kick #4: 0->1 CW or 0->3 CCW)
// For spinDir === 'cw': final T is rot 1 at (cx - 1, 17); pre-kick T is rot 0 at (cx, 15); entry drop x = cx + 1
// For spinDir === 'ccw': final T is rot 3 at (cx - 1, 17); pre-kick T is rot 0 at (cx - 2, 15); entry drop x = cx - 3
function guideTSpinTriple(
  engine: TetrisEngine,
  cx: number,
  spinDir: 'cw' | 'ccw'
): LiveCoachPrompt {
  const p = engine.currentPiece;
  if (!p || p.type !== 'T') {
    return {
      action: 'free',
      symbol: '↻',
      title: '상단 ↻ 버튼으로 다시 시도!',
      pcCue: '상단 ↻ 버튼',
      mobileCue: '상단 ↻ 버튼',
      accent: 'pink',
    };
  }

  const finalRot = spinDir === 'cw' ? 1 : 3;
  const finalX = cx - 1;
  // Already kicked down into the 3-row pocket!
  if (p.rotation === finalRot && p.x === finalX && p.y >= 17) {
    return {
      action: 'hardDrop',
      symbol: '⤓',
      title: 'TST 워프 킥 성공! 내려놓기!',
      pcCue: 'Space 키',
      mobileCue: '아래로 플릭 ↓',
      accent: 'green',
    };
  }

  // Must be flat (rotation 0) for the classic TST 0->1 / 0->3 Kick #4
  if (p.rotation !== 0) {
    return {
      action: 'rotateCW',
      symbol: '↻',
      title: 'T를 기본(ㅗ) 모양으로 맞추기!',
      pcCue: '↑ / Z 키로 ㅗ 모양',
      mobileCue: '화면 탭으로 ㅗ 모양',
      accent: 'purple',
    };
  }

  const preKickX = spinDir === 'cw' ? cx : cx - 2;
  const entryX = spinDir === 'cw' ? cx + 1 : cx - 3;

  // Step 1: When still high above the overhang (y < 15), align over the open shaft (entryX)
  if (p.y < 15) {
    if (p.x < entryX) {
      return {
        action: 'right',
        symbol: '→',
        title: '입구 쪽으로 오른쪽 이동',
        pcCue: '→ 키',
        mobileCue: '오른쪽으로 드래그',
        accent: 'cyan',
      };
    }
    if (p.x > entryX) {
      return {
        action: 'left',
        symbol: '←',
        title: '입구 쪽으로 왼쪽 이동',
        pcCue: '← 키',
        mobileCue: '왼쪽으로 드래그',
        accent: 'cyan',
      };
    }
    return {
      action: 'down',
      symbol: '↓',
      title: '지붕 높이까지 천천히 내리기!',
      pcCue: '↓ 키 꾹 (Space 금지!)',
      mobileCue: '천천히 아래로 드래그',
      accent: 'gold',
    };
  }

  // Step 2: At floor height (y === 15), slide 1 cell under the TST overhang!
  if (p.x > preKickX) {
    return {
      action: 'left',
      symbol: '←',
      title: '지붕 밑으로 왼쪽 1칸 쓱 밀기!',
      pcCue: '← 키 1번',
      mobileCue: '왼쪽으로 1칸 드래그',
      accent: 'gold',
    };
  }
  if (p.x < preKickX) {
    return {
      action: 'right',
      symbol: '→',
      title: '지붕 밑으로 오른쪽 1칸 쓱 밀기!',
      pcCue: '→ 키 1번',
      mobileCue: '오른쪽으로 1칸 드래그',
      accent: 'gold',
    };
  }

  // Step 3: Trigger the magical SRS Kick #4!
  return spinDir === 'cw'
    ? {
        action: 'rotateCW',
        symbol: '↻',
        title: '지금 시계 회전! (아래로 2칸 쏙!)',
        pcCue: '↑ 키 1번!',
        mobileCue: '오른쪽 화면 1번 탭!',
        accent: 'purple',
        highlightTapSide: 'right',
      }
    : {
        action: 'rotateCCW',
        symbol: '↺',
        title: '지금 반시계 회전! (아래로 2칸 쏙!)',
        pcCue: 'Z 키 1번!',
        mobileCue: '왼쪽 화면 1번 탭!',
        accent: 'purple',
        highlightTapSide: 'left',
      };
}

function getTsdTargetCells(cx: number, bottomY: number): TargetCell[] {
  return [
    { x: cx - 1, y: bottomY - 1 },
    { x: cx, y: bottomY - 1 },
    { x: cx + 1, y: bottomY - 1 },
    { x: cx, y: bottomY },
  ];
}

function getTstTargetCells(cx: number, spinDir: 'cw' | 'ccw'): TargetCell[] {
  return spinDir === 'cw'
    ? [
        { x: cx, y: 17 },
        { x: cx, y: 18 },
        { x: cx + 1, y: 18 },
        { x: cx, y: 19 },
      ]
    : [
        { x: cx, y: 17 },
        { x: cx - 1, y: 18 },
        { x: cx, y: 18 },
        { x: cx, y: 19 },
      ];
}

/* ============================================================================
 * TRACK 1: BASIC TUTORIAL STEPS (1 ~ 6)
 * ============================================================================ */
export const BASIC_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'basics',
    track: 'basic',
    stepNumber: 1,
    badge: 'BASIC 1',
    title: '이동 & 하드드롭',
    clearSummary: '좋아요! 하드드롭을 쓰면 고스트 위치로 즉시 꽂혀 속도가 훨씬 빨라집니다.',
    targetCells: [
      { x: 3, y: 19 },
      { x: 4, y: 19 },
      { x: 5, y: 19 },
      { x: 6, y: 19 },
    ],
    buildGrid: () => makeGrid(['GGG....GGG']),
    queue: ['I', 'O', 'J', 'L', 'T', 'S'],
    getLivePrompt: (engine) => {
      const p = engine.currentPiece;
      if (!p) {
        return {
          action: 'free',
          symbol: '★',
          title: '반짝이는 칸을 채우세요',
          pcCue: '← → / Space',
          mobileCue: '드래그 / ↓플릭',
          accent: 'cyan',
        };
      }
      if (p.type === 'I' && (p.rotation === 1 || p.rotation === 3)) {
        return {
          action: 'rotateCW',
          symbol: '↻',
          title: '가로로 눕히세요!',
          pcCue: '↑ 키 1번',
          mobileCue: '오른쪽 화면 탭',
          accent: 'cyan',
          highlightTapSide: 'right',
        };
      }
      const { minCol } = getPieceColBounds(p);
      if (minCol < 3) {
        return {
          action: 'right',
          symbol: '→',
          title: '오른쪽으로 맞추기',
          pcCue: '→ 키',
          mobileCue: '오른쪽으로 드래그',
          accent: 'cyan',
        };
      }
      if (minCol > 3) {
        return {
          action: 'left',
          symbol: '←',
          title: '왼쪽으로 맞추기',
          pcCue: '← 키',
          mobileCue: '왼쪽으로 드래그',
          accent: 'cyan',
        };
      }
      return {
        action: 'hardDrop',
        symbol: '⤓',
        title: '지금 하드드롭!',
        pcCue: 'Space 키',
        mobileCue: '아래로 빠르게 플릭 ↓',
        accent: 'gold',
      };
    },
    checkComplete: (engine) => engine.linesCleared >= 1,
  },
  {
    id: 'hold-tetris',
    track: 'basic',
    stepNumber: 2,
    badge: 'BASIC 2',
    title: '홀드(Hold) & 테트리스',
    clearSummary: 'TETRIS (+4줄 공격)! Hold로 지금 필요한 블록을 바로 꺼내 쓰는 게 핵심입니다.',
    targetCells: [
      { x: 9, y: 16 },
      { x: 9, y: 17 },
      { x: 9, y: 18 },
      { x: 9, y: 19 },
    ],
    buildGrid: () =>
      makeGrid([
        'GGGGGGGGG.',
        'GGGGGGGGG.',
        'GGGGGGGGG.',
        'GGGGGGGGG.',
      ]),
    queue: ['O', 'I', 'T', 'L', 'J', 'S'],
    holdPiece: null,
    getLivePrompt: (engine) => {
      const p = engine.currentPiece;
      if (!p) {
        return {
          action: 'free',
          symbol: '★',
          title: 'I 블록으로 4줄 지우기',
          pcCue: 'Shift / Space',
          mobileCue: '↑스와이프 / ↓플릭',
          accent: 'gold',
        };
      }
      if (p.type !== 'I' && engine.canHold) {
        return {
          action: 'hold',
          symbol: '↑',
          title: 'Hold로 I 블록 꺼내기!',
          pcCue: 'Shift 또는 C 키',
          mobileCue: '위로 스와이프 ↑',
          accent: 'gold',
          highlightHold: true,
        };
      }
      if (p.type === 'I') {
        return guideVerticalIToRightWell(p, '지금 4줄 테트리스!');
      }
      return {
        action: 'free',
        symbol: '↻',
        title: '다시하기를 눌러 I 블록으로 도전!',
        pcCue: '상단 ↻ 버튼',
        mobileCue: '상단 ↻ 버튼',
        accent: 'pink',
      };
    },
    checkComplete: (_engine, lastClear) => Boolean(lastClear && lastClear.lines === 4),
  },
  {
    id: 'garbage-cancel',
    track: 'basic',
    stepNumber: 3,
    badge: 'BASIC 3',
    title: '상대 공격 막기 (상쇄)',
    clearSummary: '방어 성공! 줄을 지운 턴에는 빨간 공격이 올라오지 않고 내 공격만큼 깎입니다.',
    targetCells: [
      { x: 9, y: 16 },
      { x: 9, y: 17 },
      { x: 9, y: 18 },
      { x: 9, y: 19 },
    ],
    buildGrid: () =>
      makeGrid([
        'JJJLLLSSS.',
        'JJJLLLSSS.',
        'JJJLLLSSS.',
        'JJJLLLSSS.',
      ]),
    queue: ['I', 'T', 'O', 'L', 'J', 'Z'],
    garbageQueue: [4],
    getLivePrompt: (engine) => {
      const p = engine.currentPiece;
      if (p && p.type === 'I') {
        return guideVerticalIToRightWell(p, '4줄 지워 빨간 공격 상쇄!');
      }
      return {
        action: 'free',
        symbol: '⚔',
        title: '줄을 지워 빨간 게이지를 막으세요!',
        pcCue: 'Space',
        mobileCue: '↓플릭',
        accent: 'pink',
      };
    },
    checkComplete: (engine, lastClear) =>
      Boolean(lastClear && lastClear.lines >= 4 && engine.getTotalPendingGarbage() === 0),
  },
  {
    id: 'combo',
    track: 'basic',
    stepNumber: 4,
    badge: 'BASIC 4',
    title: '연속 콤보(Combo)',
    clearSummary: '콤보 폭발! 2-COMBO(3연속 클리어)부터 추가 공격이 붙고 이어질수록 폭증합니다.',
    targetCells: [
      { x: 8, y: 18 },
      { x: 9, y: 18 },
      { x: 8, y: 19 },
      { x: 9, y: 19 },
    ],
    buildGrid: () =>
      makeGrid([
        'GGGGGGGG..',
        'GGGGGGGG..',
        'GGGGGGGG..',
        'GGGGGGGG..',
        'GGGGGGGG..',
        'GGGGGGGG..',
      ]),
    queue: ['O', 'O', 'O', 'O', 'I', 'L'],
    getLivePrompt: (engine) => {
      const p = engine.currentPiece;
      const doneCount = Math.min(3, Math.max(0, engine.combo + 1));
      if (!p) {
        return {
          action: 'free',
          symbol: '★',
          title: '3번 연속 클리어!',
          pcCue: '→ / Space',
          mobileCue: '드래그 / ↓플릭',
          accent: 'green',
        };
      }
      const { maxCol } = getPieceColBounds(p);
      if (maxCol < 9) {
        return {
          action: 'right',
          symbol: '→',
          title: `오른쪽 끝으로! (${doneCount}/3)`,
          pcCue: '→ 키로 끝까지',
          mobileCue: '오른쪽으로 드래그',
          accent: 'cyan',
        };
      }
      return {
        action: 'hardDrop',
        symbol: '⤓',
        title: `연속 드롭! (${doneCount + 1}/3)`,
        pcCue: 'Space 키',
        mobileCue: '아래로 빠르게 플릭 ↓',
        accent: 'green',
      };
    },
    checkComplete: (engine) => engine.maxCombo >= 2,
  },
  {
    id: 'tspin-double',
    track: 'basic',
    stepNumber: 5,
    badge: 'BASIC 5',
    title: 'T-Spin Double 입문',
    clearSummary: 'T-SPIN DOUBLE! 2줄만 지웠는데 테트리스와 같은 4줄 공격이 터졌습니다!',
    targetCells: getTsdTargetCells(4, 19),
    buildGrid: () =>
      makeGrid([
        'GGGG...GGG',
        'GGG...GGGG',
        'GGGG.GGGGG',
      ]),
    queue: ['T', 'T', 'T', 'I', 'O', 'J'],
    getLivePrompt: (engine) => guideTSpinDouble(engine, 4, 19, 'cw'),
    checkComplete: (_engine, lastClear) =>
      Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
  },
  {
    id: 'b2b',
    track: 'basic',
    stepNumber: 6,
    badge: 'BASIC 6',
    title: 'Back-to-Back (연속 필살기)',
    clearSummary: '입문 코스 완료! 이제 중·고급 코스에서 직접 T-Spin을 만들고 활용하는 법을 익혀보세요!',
    targetCells: [
      { x: 9, y: 16 },
      { x: 9, y: 17 },
      { x: 9, y: 18 },
      { x: 9, y: 19 },
    ],
    buildGrid: () =>
      makeGrid([
        'GGGGGGGGG.',
        'GGGGGGGGG.',
        'GGGGGGGGG.',
        'GGGGGGGGG.',
        'GGGGGGGGG.',
        'GGGGGGGGG.',
        'GGGGGGGGG.',
        'GGGGGGGGG.',
      ]),
    queue: ['I', 'I', 'I', 'T', 'O', 'L'],
    getLivePrompt: (engine) => {
      const p = engine.currentPiece;
      if (p && p.type === 'I') {
        return guideVerticalIToRightWell(
          p,
          engine.b2b ? '2차 연속 테트리스 (B2B 발동!)' : '1차 테트리스 드롭! (1/2)'
        );
      }
      return {
        action: 'free',
        symbol: '↻',
        title: '상단 ↻ 버튼으로 다시 시도!',
        pcCue: '상단 ↻ 버튼',
        mobileCue: '상단 ↻ 버튼',
        accent: 'gold',
      };
    },
    checkComplete: (_engine, lastClear) => Boolean(lastClear && lastClear.isB2B),
  },
];

/* ============================================================================
 * TRACK 2: ADVANCED T-SPIN & PRO TECHNIQUE STEPS (ADV 1 ~ 6)
 * ============================================================================ */
export const ADVANCED_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'adv-setup-tsd',
    track: 'advanced',
    stepNumber: 1,
    badge: 'ADV 1',
    title: 'T-Spin 지붕 직접 만들기',
    clearSummary:
      '실전 T-Spin의 비밀! Z/S 블록으로 홈 위에 지붕을 딱 1칸만 덮으면 언제든 T-Spin 4줄 공격이 열립니다.',
    targetCells: getTsdTargetCells(4, 19),
    getTargetCells: (engine) =>
      engine.currentPiece?.type === 'Z'
        ? [
            { x: 1, y: 16 },
            { x: 2, y: 16 },
            { x: 2, y: 17 },
            { x: 3, y: 17 },
          ]
        : getTsdTargetCells(4, 19),
    buildGrid: () =>
      makeGrid([
        'GG.....GGG',
        'GGG...GGGG',
        'GGGG.GGGGG',
      ]),
    queue: ['Z', 'T', 'T', 'I', 'O', 'L'],
    getLivePrompt: (engine) => {
      const p = engine.currentPiece;
      if (p?.type === 'Z') {
        return guideSetupPlacement(
          p,
          [0, 2],
          1,
          'Z를 가로 모양으로!',
          '[1/2] Z로 지붕(오버행) 씌우기!'
        );
      }
      return guideTSpinDouble(engine, 4, 19, 'cw', '2/2');
    },
    checkComplete: (_engine, lastClear) =>
      Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
  },
  {
    id: 'adv-ccw-tsd',
    track: 'advanced',
    stepNumber: 2,
    badge: 'ADV 2',
    title: '반대쪽 지붕 T-Spin (↺)',
    clearSummary:
      '완벽해요! 지붕이 오른쪽에 있으면 반시계(Z / 모바일 왼쪽 탭)로 끼웁니다. 양쪽 방향을 모두 쓰면 기회가 2배!',
    targetCells: getTsdTargetCells(5, 19),
    buildGrid: () =>
      makeGrid([
        'GGG...GGGG',
        'GGGG...GGG',
        'GGGGG.GGGG',
      ]),
    queue: ['T', 'T', 'T', 'I', 'O', 'L'],
    getLivePrompt: (engine) => guideTSpinDouble(engine, 5, 19, 'ccw'),
    checkComplete: (_engine, lastClear) =>
      Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
  },
  {
    id: 'adv-tst',
    track: 'advanced',
    stepNumber: 3,
    badge: 'ADV 3',
    title: 'T-Spin Triple (6줄 폭딜!)',
    clearSummary:
      'T-SPIN TRIPLE (+6줄 공격)! SRS 5번째 벽차기 킥으로 T 블록이 아래로 2칸 워프하며 최강 6줄 폭딜이 터집니다!',
    targetCells: getTstTargetCells(5, 'cw'),
    buildGrid: () =>
      makeGrid([
        'GGGGGG....',
        'GGGGG.....',
        'GGGGG.GGGG',
        'GGGGG..GGG',
        'GGGGG.GGGG',
      ]),
    queue: ['T', 'T', 'T', 'I', 'O', 'L'],
    getLivePrompt: (engine) => guideTSpinTriple(engine, 5, 'cw'),
    checkComplete: (_engine, lastClear) =>
      Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3),
  },
  {
    id: 'adv-b2b-tsd',
    track: 'advanced',
    stepNumber: 4,
    badge: 'ADV 4',
    title: '연속 T-Spin (B2B × 2)',
    clearSummary:
      '총 9줄 연속 폭격(4줄 + B2B 5줄)! 1차 TSD로 윗층을 지우면 남은 지붕이 자동으로 아래층 TSD 지붕이 됩니다.',
    targetCells: getTsdTargetCells(4, 17),
    getTargetCells: (engine) =>
      engine.tSpins === 0 ? getTsdTargetCells(4, 17) : getTsdTargetCells(6, 19),
    buildGrid: () =>
      makeGrid([
        'GGGG...GGG',
        'GGG...GGGG',
        'GGGG.GGGGG',
        'GGGGG...GG',
        'GGGGGG.GGG',
      ]),
    queue: ['T', 'T', 'T', 'I', 'O', 'L'],
    getLivePrompt: (engine) =>
      engine.tSpins === 0
        ? guideTSpinDouble(engine, 4, 17, 'cw', '1차 ↻')
        : guideTSpinDouble(engine, 6, 19, 'ccw', '2차 ↺ B2B'),
    checkComplete: (engine, lastClear) =>
      Boolean(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2),
  },
  {
    id: 'adv-tki3',
    track: 'advanced',
    stepNumber: 5,
    badge: 'ADV 5',
    title: '국민 오프닝 TKI-3 선공',
    clearSummary:
      'TKI-3 완성! 시작 직후 첫 7블록만으로 5초 만에 4줄 T-Spin 선공을 날리는 1v1 프로 표준 오프닝입니다.',
    targetCells: getTsdTargetCells(4, 19),
    getTargetCells: (engine) => {
      if (engine.currentPiece?.type === 'J') {
        return [
          { x: 0, y: 16 },
          { x: 1, y: 16 },
          { x: 0, y: 17 },
          { x: 0, y: 18 },
        ];
      }
      if (engine.currentPiece?.type === 'S') {
        return [
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 1, y: 18 },
          { x: 2, y: 18 },
        ];
      }
      return getTsdTargetCells(4, 19);
    },
    buildGrid: () =>
      makeGrid([
        '.......Z..',
        '......ZZ..',
        '......ZLOO',
        'IIII.LLLOO',
      ]),
    queue: ['S', 'J', 'T', 'T', 'I', 'O'],
    getLivePrompt: (engine) => {
      const p = engine.currentPiece;
      if (p?.type === 'S') {
        return guideSetupPlacement(
          p,
          [0, 2],
          1,
          '[1/3] S를 가로로 맞추기!',
          '[1/3] S로 T-Spin 지붕 덮기!'
        );
      }
      if (p?.type === 'J') {
        return guideSetupPlacement(
          p,
          [1],
          0,
          '[2/3] J를 세로(┌)로 1번 회전!',
          '[2/3] 왼쪽 벽에 J 기둥 세우기!'
        );
      }
      return guideTSpinDouble(engine, 4, 19, 'cw', '3/3 TSD');
    },
    checkComplete: (_engine, lastClear) =>
      Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
  },
  {
    id: 'adv-perfect-clear',
    track: 'advanced',
    stepNumber: 6,
    badge: 'ADV 6',
    title: '퍼펙트 클리어 (+10줄)',
    clearSummary:
      'PERFECT CLEAR (+14줄 총공격)! 보드 블록을 0개로 만들면 상대를 한 방에 끝내는 초대형 공격이 날아갑니다!',
    targetCells: [
      { x: 6, y: 16 },
      { x: 7, y: 16 },
      { x: 8, y: 16 },
      { x: 6, y: 17 },
    ],
    getTargetCells: (engine) =>
      engine.currentPiece?.type === 'L'
        ? [
            { x: 6, y: 16 },
            { x: 7, y: 16 },
            { x: 8, y: 16 },
            { x: 6, y: 17 },
          ]
        : [
            { x: 9, y: 16 },
            { x: 9, y: 17 },
            { x: 9, y: 18 },
            { x: 9, y: 19 },
          ],
    buildGrid: () =>
      makeGrid([
        'GGGGGG....',
        'GGGGGG.GG.',
        'GGGGGGGGG.',
        'GGGGGGGGG.',
      ]),
    queue: ['L', 'I', 'O', 'T', 'J', 'S'],
    getLivePrompt: (engine) => {
      const p = engine.currentPiece;
      if (p?.type === 'L') {
        return guideSetupPlacement(
          p,
          [2],
          6,
          '[1/2] L을 180°(2번) 회전!',
          '[1/2] 빈 홈에 L 끼워 맞추기!'
        );
      }
      if (p?.type === 'I') {
        return guideVerticalIToRightWell(p, '[2/2] I로 퍼펙트 클리어!');
      }
      return {
        action: 'free',
        symbol: '↻',
        title: '상단 ↻ 버튼으로 다시 시도!',
        pcCue: '상단 ↻ 버튼',
        mobileCue: '상단 ↻ 버튼',
        accent: 'gold',
      };
    },
    checkComplete: (_engine, lastClear) => Boolean(lastClear && lastClear.isPerfectClear),
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  ...BASIC_TUTORIAL_STEPS,
  ...ADVANCED_TUTORIAL_STEPS,
];

export function getStepsForTrack(track: 'basic' | 'advanced'): TutorialStep[] {
  return track === 'basic' ? BASIC_TUTORIAL_STEPS : ADVANCED_TUTORIAL_STEPS;
}

/* ============================================================================
 * TRACK 3: INFINITE T-SPIN PRACTICE DRILL GENERATOR (10 REALISTIC ARCHETYPES)
 * ============================================================================ */
let drillUidCounter = 1;

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

const TERRAIN_PALETTE = ['J', 'L', 'S', 'Z', 'I', 'O', 'G'];

// Paint a realistic multicolored battle board row while preserving exact holes
function makeRealisticRow(holes: number[], seed: number, mixColors = true): string {
  const holeSet = new Set(holes);
  let row = '';
  for (let x = 0; x < COLS; x++) {
    if (holeSet.has(x)) {
      row += '.';
    } else if (!mixColors) {
      row += 'G';
    } else {
      // Group adjacent 2-3 blocks with same piece color to look like real stacked pieces
      const bucket = Math.floor((x + seed) / 2);
      row += TERRAIN_PALETTE[(bucket + seed * 3) % TERRAIN_PALETTE.length];
    }
  }
  return row;
}

// Build an optional rugged top-layer terrain row strictly outside safeCols (never blocks entry!)
function makeTopDecorationRow(safeCols: number[], seed: number): string {
  const safeSet = new Set(safeCols);
  let row = '';
  let placed = 0;
  for (let x = 0; x < COLS; x++) {
    if (!safeSet.has(x) && (x + seed) % 3 !== 0 && placed < 4) {
      row += TERRAIN_PALETTE[(x + seed) % TERRAIN_PALETTE.length];
      placed++;
    } else {
      row += '.';
    }
  }
  return row;
}

// Reusable live coach for Wall T-Spin Mini Single (left wall: rot 1 -> CCW; right wall: rot 3 -> CW)
function guideWallTSpinMini(engine: TetrisEngine, wall: 'left' | 'right'): LiveCoachPrompt {
  const p = engine.currentPiece;
  if (!p || p.type !== 'T') {
    return {
      action: 'free',
      symbol: '↻',
      title: '상단 ↻ 버튼으로 다시 시도!',
      pcCue: '상단 ↻ 버튼',
      mobileCue: '상단 ↻ 버튼',
      accent: 'pink',
    };
  }

  const finalX = wall === 'left' ? 0 : 7;
  // Already wall-kicked into rot 0 at y = 18 -> lock it!
  if (p.rotation === 0 && p.x === finalX && p.y >= 18) {
    return {
      action: 'hardDrop',
      symbol: '⤓',
      title: '벽차기 성공! 내려놓기!',
      pcCue: 'Space 키',
      mobileCue: '아래로 플릭 ↓',
      accent: 'green',
    };
  }

  const entryRot = wall === 'left' ? 1 : 3;
  if (p.rotation !== entryRot) {
    return wall === 'left'
      ? {
          action: 'rotateCW',
          symbol: '↻',
          title: '먼저 세로(ㅏ)로 회전!',
          pcCue: '↑ 키 1번',
          mobileCue: '오른쪽 화면 탭',
          accent: 'purple',
          highlightTapSide: 'right',
        }
      : {
          action: 'rotateCCW',
          symbol: '↺',
          title: '먼저 세로(ㅓ)로 회전!',
          pcCue: 'Z 키 1번',
          mobileCue: '왼쪽 화면 탭',
          accent: 'purple',
          highlightTapSide: 'left',
        };
  }

  const { minCol, maxCol } = getPieceColBounds(p);
  if (wall === 'left' && minCol > 0) {
    return {
      action: 'left',
      symbol: '←',
      title: '왼쪽 벽 끝까지 밀착!',
      pcCue: '← 키로 끝까지',
      mobileCue: '왼쪽 끝으로 드래그',
      accent: 'cyan',
    };
  }
  if (wall === 'right' && maxCol < 9) {
    return {
      action: 'right',
      symbol: '→',
      title: '오른쪽 벽 끝까지 밀착!',
      pcCue: '→ 키로 끝까지',
      mobileCue: '오른쪽 끝으로 드래그',
      accent: 'cyan',
    };
  }

  if (!engine.isTouchingGround()) {
    return {
      action: 'down',
      symbol: '↓',
      title: '바닥까지 천천히 내리기!',
      pcCue: '↓ 키 꾹 (Space 금지!)',
      mobileCue: '천천히 아래로 드래그',
      accent: 'gold',
    };
  }

  return wall === 'left'
    ? {
        action: 'rotateCCW',
        symbol: '↺',
        title: '지금 반시계 회전! (벽차기 Mini!)',
        pcCue: 'Z 키 1번!',
        mobileCue: '왼쪽 화면 1번 탭!',
        accent: 'purple',
        highlightTapSide: 'left',
      }
    : {
        action: 'rotateCW',
        symbol: '↻',
        title: '지금 시계 회전! (벽차기 Mini!)',
        pcCue: '↑ 키 1번!',
        mobileCue: '오른쪽 화면 1번 탭!',
        accent: 'purple',
        highlightTapSide: 'right',
      };
}

// Reusable live coach for Field-Step T-Spin Mini Single (left/right mid-board step kick)
function guideFieldStepTSpinMini(
  engine: TetrisEngine,
  cx: number,
  bumpSide: 'right' | 'left'
): LiveCoachPrompt {
  const p = engine.currentPiece;
  if (!p || p.type !== 'T') {
    return {
      action: 'free',
      symbol: '↻',
      title: '상단 ↻ 버튼으로 다시 시도!',
      pcCue: '상단 ↻ 버튼',
      mobileCue: '상단 ↻ 버튼',
      accent: 'pink',
    };
  }

  const finalX = cx - 1;
  if (p.rotation === 0 && p.x === finalX && p.y >= 18) {
    return {
      action: 'hardDrop',
      symbol: '⤓',
      title: '계단 킥 성공! 내려놓기!',
      pcCue: 'Space 키',
      mobileCue: '아래로 플릭 ↓',
      accent: 'green',
    };
  }

  const entryRot = bumpSide === 'right' ? 1 : 3;
  if (p.rotation !== entryRot) {
    return bumpSide === 'right'
      ? {
          action: 'rotateCW',
          symbol: '↻',
          title: '먼저 세로(ㅏ)로 회전!',
          pcCue: '↑ 키 1번',
          mobileCue: '화면 탭 (↻)',
          accent: 'purple',
          highlightTapSide: 'right',
        }
      : {
          action: 'rotateCCW',
          symbol: '↺',
          title: '먼저 세로(ㅓ)로 회전!',
          pcCue: 'Z 키 1번',
          mobileCue: '두 손가락 탭 (↺)',
          accent: 'purple',
          highlightTapSide: 'left',
        };
  }

  const targetX = bumpSide === 'right' ? cx - 2 : cx;
  if (p.x < targetX) {
    return {
      action: 'right',
      symbol: '→',
      title: '계단 홈 입구로 오른쪽 이동',
      pcCue: '→ 키',
      mobileCue: '오른쪽으로 드래그',
      accent: 'cyan',
    };
  }
  if (p.x > targetX) {
    return {
      action: 'left',
      symbol: '←',
      title: '계단 홈 입구로 왼쪽 이동',
      pcCue: '← 키',
      mobileCue: '왼쪽으로 드래그',
      accent: 'cyan',
    };
  }

  if (!engine.isTouchingGround()) {
    return {
      action: 'down',
      symbol: '↓',
      title: '바닥까지 천천히 내리기!',
      pcCue: '↓ 키 꾹 (Space 금지!)',
      mobileCue: '천천히 아래로 드래그',
      accent: 'gold',
    };
  }

  return bumpSide === 'right'
    ? {
        action: 'rotateCCW',
        symbol: '↺',
        title: '지금 반시계 회전! (필드 Mini!)',
        pcCue: 'Z 키 1번!',
        mobileCue: '두 손가락 탭 (↺)!',
        accent: 'purple',
        highlightTapSide: 'left',
      }
    : {
        action: 'rotateCW',
        symbol: '↻',
        title: '지금 시계 회전! (필드 Mini!)',
        pcCue: '↑ 키 1번!',
        mobileCue: '화면 탭 (↻)!',
        accent: 'purple',
        highlightTapSide: 'right',
      };
}

export function generateDrillScenario(
  lastCategory?: DrillCategory,
  filter: DrillFilter = 'all',
  lastVariantKey?: string
): DrillScenario {
  const filterDef = DRILL_FILTERS.find((f) => f.id === filter) ?? DRILL_FILTERS[0];
  const categories = filterDef.categories;
  const pool =
    lastCategory && categories.length > 1
      ? categories.filter((c) => c !== lastCategory)
      : categories;
  const category = pickRandom(pool);
  if (category === 'full-build') {
    const typed = filterDef.buildGoalType
      ? FULL_BUILD_OPENINGS.filter((o) => o.goalType === filterDef.buildGoalType)
      : FULL_BUILD_OPENINGS;
    const candidates =
      lastVariantKey && typed.length > 1
        ? typed.filter((o) => o.key !== lastVariantKey)
        : typed;
    const picked = pickRandom(candidates);
    return createDrillScenarioBySpec('full-build', { buildKey: picked.key });
  }
  return createDrillScenarioBySpec(category);
}

// Empty-board full-build openings: 8 TSD (7-piece) + 6 TST (9-piece) = 14 full builds!
interface FullBuildStepSpec {
  piece: PieceType;
  rotations: number[];
  minCol: number;
  rotTitle: string;
  dropTitle: string;
  preferCCW?: boolean;
  cells: TargetCell[];
}

interface FullBuildOpeningSpec {
  key: string;
  archetype: string;
  goalType: 'tsd' | 'tst';
  badge: string;
  title: string;
  subtitle: string;
  tsdCx: number;
  spinDir: 'cw' | 'ccw';
  steps: FullBuildStepSpec[];
}

export const FULL_BUILD_OPENINGS: FullBuildOpeningSpec[] = [
  // 1A. TKI-3 Flat Top (Left Roof -> CW TSD at cx=4)
  {
    key: 'tki3-cw',
    archetype: 'tki3',
    goalType: 'tsd',
    badge: '빌드 · TKI-3 ↻',
    title: 'TKI-3 풀 빌드 (좌측 ↻)',
    subtitle: '빈 보드에서 I→L→O→Z→S→J→T 순서로 7수 TSD 완성!',
    tsdCx: 4,
    spinDir: 'cw',
    steps: [
      {
        piece: 'I',
        rotations: [0, 2],
        minCol: 0,
        rotTitle: '[1/7] I를 가로로!',
        dropTitle: '[1/7] 왼쪽 바닥에 I 깔기!',
        cells: [
          { x: 0, y: 19 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
          { x: 3, y: 19 },
        ],
      },
      {
        piece: 'L',
        rotations: [0],
        minCol: 5,
        rotTitle: '[2/7] L을 기본(──┘) 모양으로!',
        dropTitle: '[2/7] 1칸 비우고 L 바닥 배치!',
        cells: [
          { x: 7, y: 18 },
          { x: 5, y: 19 },
          { x: 6, y: 19 },
          { x: 7, y: 19 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 8,
        rotTitle: '[3/7] O 이동',
        dropTitle: '[3/7] 오른쪽 벽에 O 붙이기!',
        cells: [
          { x: 8, y: 18 },
          { x: 9, y: 18 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'Z',
        rotations: [1, 3],
        minCol: 6,
        rotTitle: '[4/7] Z를 세로로 회전!',
        dropTitle: '[4/7] L 위 빈칸에 Z 세우기!',
        cells: [
          { x: 7, y: 16 },
          { x: 6, y: 17 },
          { x: 7, y: 17 },
          { x: 6, y: 18 },
        ],
      },
      {
        piece: 'S',
        rotations: [0, 2],
        minCol: 1,
        rotTitle: '[5/7] S를 가로로!',
        dropTitle: '[5/7] S로 T-Spin 지붕 덮기!',
        cells: [
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 1, y: 18 },
          { x: 2, y: 18 },
        ],
      },
      {
        piece: 'J',
        rotations: [1],
        minCol: 0,
        rotTitle: '[6/7] J를 세로(┌)로 1번 회전!',
        dropTitle: '[6/7] 왼쪽 벽에 J 기둥 세우기!',
        cells: [
          { x: 0, y: 16 },
          { x: 1, y: 16 },
          { x: 0, y: 17 },
          { x: 0, y: 18 },
        ],
      },
    ],
  },
  // 1B. TKI-3 Mirror (Right Roof -> CCW TSD at cx=5)
  {
    key: 'tki3-ccw',
    archetype: 'tki3',
    goalType: 'tsd',
    badge: '빌드 · TKI-3 ↺',
    title: 'TKI-3 풀 빌드 (우측 ↺)',
    subtitle: '빈 보드에서 I→J→O→S→Z→L→T 순서로 7수 반시계 TSD!',
    tsdCx: 5,
    spinDir: 'ccw',
    steps: [
      {
        piece: 'I',
        rotations: [0, 2],
        minCol: 6,
        rotTitle: '[1/7] I를 가로로!',
        dropTitle: '[1/7] 오른쪽 바닥에 I 깔기!',
        cells: [
          { x: 6, y: 19 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'J',
        rotations: [0],
        minCol: 2,
        rotTitle: '[2/7] J를 기본(└──) 모양으로!',
        dropTitle: '[2/7] 1칸 비우고 J 바닥 배치!',
        cells: [
          { x: 2, y: 18 },
          { x: 2, y: 19 },
          { x: 3, y: 19 },
          { x: 4, y: 19 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 0,
        rotTitle: '[3/7] O 이동',
        dropTitle: '[3/7] 왼쪽 벽에 O 붙이기!',
        cells: [
          { x: 0, y: 18 },
          { x: 1, y: 18 },
          { x: 0, y: 19 },
          { x: 1, y: 19 },
        ],
      },
      {
        piece: 'S',
        rotations: [1, 3],
        minCol: 2,
        rotTitle: '[4/7] S를 세로로 회전!',
        dropTitle: '[4/7] J 위 빈칸에 S 세우기!',
        cells: [
          { x: 2, y: 16 },
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 3, y: 18 },
        ],
      },
      {
        piece: 'Z',
        rotations: [0, 2],
        minCol: 6,
        rotTitle: '[5/7] Z를 가로로!',
        dropTitle: '[5/7] Z로 오른쪽 지붕 덮기!',
        cells: [
          { x: 6, y: 17 },
          { x: 7, y: 17 },
          { x: 7, y: 18 },
          { x: 8, y: 18 },
        ],
      },
      {
        piece: 'L',
        rotations: [3],
        minCol: 8,
        rotTitle: '[6/7] L을 세로(┐)로 반시계 회전!',
        dropTitle: '[6/7] 오른쪽 벽에 L 기둥 세우기!',
        preferCCW: true,
        cells: [
          { x: 8, y: 16 },
          { x: 9, y: 16 },
          { x: 9, y: 17 },
          { x: 9, y: 18 },
        ],
      },
    ],
  },
  // 2A. O-Roof Donation Full Build (Left Roof by O -> CW TSD at cx=4)
  {
    key: 'oroof-cw',
    archetype: 'oroof',
    goalType: 'tsd',
    badge: '빌드 · O지붕 ↻',
    title: 'O-지붕 풀 빌드 (좌측 ↻)',
    subtitle: '빈 보드에서 I→J→L→S→Z→O(지붕)→T 순서로 7수 TSD!',
    tsdCx: 4,
    spinDir: 'cw',
    steps: [
      {
        piece: 'I',
        rotations: [0, 2],
        minCol: 0,
        rotTitle: '[1/7] I를 가로로!',
        dropTitle: '[1/7] 왼쪽 바닥에 I 깔기!',
        cells: [
          { x: 0, y: 19 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
          { x: 3, y: 19 },
        ],
      },
      {
        piece: 'J',
        rotations: [0],
        minCol: 0,
        rotTitle: '[2/7] J를 기본 모양으로!',
        dropTitle: '[2/7] I 위 왼쪽에 J 올리기!',
        cells: [
          { x: 0, y: 17 },
          { x: 0, y: 18 },
          { x: 1, y: 18 },
          { x: 2, y: 18 },
        ],
      },
      {
        piece: 'L',
        rotations: [0],
        minCol: 7,
        rotTitle: '[3/7] L을 기본 모양으로!',
        dropTitle: '[3/7] 오른쪽 벽 바닥에 L 배치!',
        cells: [
          { x: 9, y: 18 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'S',
        rotations: [0, 2],
        minCol: 5,
        rotTitle: '[4/7] S를 가로로!',
        dropTitle: '[4/7] 1칸 비우고 L에 걸쳐 S 배치!',
        cells: [
          { x: 6, y: 18 },
          { x: 7, y: 18 },
          { x: 5, y: 19 },
          { x: 6, y: 19 },
        ],
      },
      {
        piece: 'Z',
        rotations: [1, 3],
        minCol: 8,
        rotTitle: '[5/7] Z를 세로로 회전!',
        dropTitle: '[5/7] 오른쪽 빈칸에 Z 세우기!',
        cells: [
          { x: 9, y: 16 },
          { x: 8, y: 17 },
          { x: 9, y: 17 },
          { x: 8, y: 18 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 2,
        rotTitle: '[6/7] O 이동',
        dropTitle: '[6/7] J 끝에 O 걸쳐 지붕 완성!',
        cells: [
          { x: 2, y: 16 },
          { x: 3, y: 16 },
          { x: 2, y: 17 },
          { x: 3, y: 17 },
        ],
      },
    ],
  },
  // 2B. O-Roof Donation Mirror (Right Roof by O -> CCW TSD at cx=5)
  {
    key: 'oroof-ccw',
    archetype: 'oroof',
    goalType: 'tsd',
    badge: '빌드 · O지붕 ↺',
    title: 'O-지붕 풀 빌드 (우측 ↺)',
    subtitle: '빈 보드에서 I→L→J→Z→S→O(지붕)→T 순서로 7수 반시계 TSD!',
    tsdCx: 5,
    spinDir: 'ccw',
    steps: [
      {
        piece: 'I',
        rotations: [0, 2],
        minCol: 6,
        rotTitle: '[1/7] I를 가로로!',
        dropTitle: '[1/7] 오른쪽 바닥에 I 깔기!',
        cells: [
          { x: 6, y: 19 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'L',
        rotations: [0],
        minCol: 7,
        rotTitle: '[2/7] L을 기본 모양으로!',
        dropTitle: '[2/7] I 위 오른쪽에 L 올리기!',
        cells: [
          { x: 9, y: 17 },
          { x: 7, y: 18 },
          { x: 8, y: 18 },
          { x: 9, y: 18 },
        ],
      },
      {
        piece: 'J',
        rotations: [0],
        minCol: 0,
        rotTitle: '[3/7] J를 기본 모양으로!',
        dropTitle: '[3/7] 왼쪽 벽 바닥에 J 배치!',
        cells: [
          { x: 0, y: 18 },
          { x: 0, y: 19 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
        ],
      },
      {
        piece: 'Z',
        rotations: [0, 2],
        minCol: 2,
        rotTitle: '[4/7] Z를 가로로!',
        dropTitle: '[4/7] 1칸 비우고 J에 걸쳐 Z 배치!',
        cells: [
          { x: 2, y: 18 },
          { x: 3, y: 18 },
          { x: 3, y: 19 },
          { x: 4, y: 19 },
        ],
      },
      {
        piece: 'S',
        rotations: [1, 3],
        minCol: 0,
        rotTitle: '[5/7] S를 세로로 회전!',
        dropTitle: '[5/7] 왼쪽 빈칸에 S 세우기!',
        cells: [
          { x: 0, y: 16 },
          { x: 0, y: 17 },
          { x: 1, y: 17 },
          { x: 1, y: 18 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 6,
        rotTitle: '[6/7] O 이동',
        dropTitle: '[6/7] L 끝에 O 걸쳐 오른쪽 지붕 완성!',
        cells: [
          { x: 6, y: 16 },
          { x: 7, y: 16 },
          { x: 6, y: 17 },
          { x: 7, y: 17 },
        ],
      },
    ],
  },
  // 3A. MKO Stack (J-Start -> Right Roof by Z -> CCW TSD at cx=3)
  {
    key: 'mko-ccw',
    archetype: 'mko',
    goalType: 'tsd',
    badge: '빌드 · MKO ↺',
    title: 'MKO 풀 빌드 (좌홈 ↺)',
    subtitle: '빈 보드에서 J→I→O→Z→S→L→T 순서로 7수 반시계 TSD!',
    tsdCx: 3,
    spinDir: 'ccw',
    steps: [
      {
        piece: 'J',
        rotations: [0],
        minCol: 0,
        rotTitle: '[1/7] J를 기본 모양으로!',
        dropTitle: '[1/7] 왼쪽 바닥에 J 배치!',
        cells: [
          { x: 0, y: 18 },
          { x: 0, y: 19 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
        ],
      },
      {
        piece: 'I',
        rotations: [0, 2],
        minCol: 4,
        rotTitle: '[2/7] I를 가로로!',
        dropTitle: '[2/7] 1칸 비우고 중앙 바닥에 I!',
        cells: [
          { x: 4, y: 19 },
          { x: 5, y: 19 },
          { x: 6, y: 19 },
          { x: 7, y: 19 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 8,
        rotTitle: '[3/7] O 이동',
        dropTitle: '[3/7] 오른쪽 벽에 O 붙이기!',
        cells: [
          { x: 8, y: 18 },
          { x: 9, y: 18 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'Z',
        rotations: [0, 2],
        minCol: 4,
        rotTitle: '[4/7] Z를 가로로!',
        dropTitle: '[4/7] Z로 오른쪽 지붕 덮기!',
        cells: [
          { x: 4, y: 17 },
          { x: 5, y: 17 },
          { x: 5, y: 18 },
          { x: 6, y: 18 },
        ],
      },
      {
        piece: 'S',
        rotations: [1, 3],
        minCol: 6,
        rotTitle: '[5/7] S를 세로로 회전!',
        dropTitle: '[5/7] O 옆 빈칸에 S 세우기!',
        cells: [
          { x: 6, y: 16 },
          { x: 6, y: 17 },
          { x: 7, y: 17 },
          { x: 7, y: 18 },
        ],
      },
      {
        piece: 'L',
        rotations: [3],
        minCol: 0,
        rotTitle: '[6/7] L을 세로(┐)로 반시계 회전!',
        dropTitle: '[6/7] J 위 왼쪽 빈칸에 L 세우기!',
        preferCCW: true,
        cells: [
          { x: 0, y: 16 },
          { x: 1, y: 16 },
          { x: 1, y: 17 },
          { x: 1, y: 18 },
        ],
      },
    ],
  },
  // 3B. MKO Stack Mirror (L-Start -> Left Roof by S -> CW TSD at cx=6)
  {
    key: 'mko-cw',
    archetype: 'mko',
    goalType: 'tsd',
    badge: '빌드 · MKO ↻',
    title: 'MKO 풀 빌드 (우홈 ↻)',
    subtitle: '빈 보드에서 L→I→O→S→Z→J→T 순서로 7수 시계 TSD!',
    tsdCx: 6,
    spinDir: 'cw',
    steps: [
      {
        piece: 'L',
        rotations: [0],
        minCol: 7,
        rotTitle: '[1/7] L을 기본 모양으로!',
        dropTitle: '[1/7] 오른쪽 바닥에 L 배치!',
        cells: [
          { x: 9, y: 18 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'I',
        rotations: [0, 2],
        minCol: 2,
        rotTitle: '[2/7] I를 가로로!',
        dropTitle: '[2/7] 1칸 비우고 중앙 바닥에 I!',
        cells: [
          { x: 2, y: 19 },
          { x: 3, y: 19 },
          { x: 4, y: 19 },
          { x: 5, y: 19 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 0,
        rotTitle: '[3/7] O 이동',
        dropTitle: '[3/7] 왼쪽 벽에 O 붙이기!',
        cells: [
          { x: 0, y: 18 },
          { x: 1, y: 18 },
          { x: 0, y: 19 },
          { x: 1, y: 19 },
        ],
      },
      {
        piece: 'S',
        rotations: [0, 2],
        minCol: 3,
        rotTitle: '[4/7] S를 가로로!',
        dropTitle: '[4/7] S로 왼쪽 지붕 덮기!',
        cells: [
          { x: 4, y: 17 },
          { x: 5, y: 17 },
          { x: 3, y: 18 },
          { x: 4, y: 18 },
        ],
      },
      {
        piece: 'Z',
        rotations: [1, 3],
        minCol: 2,
        rotTitle: '[5/7] Z를 세로로 회전!',
        dropTitle: '[5/7] O 옆 빈칸에 Z 세우기!',
        cells: [
          { x: 3, y: 16 },
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 2, y: 18 },
        ],
      },
      {
        piece: 'J',
        rotations: [1],
        minCol: 8,
        rotTitle: '[6/7] J를 세로(┌)로 1번 회전!',
        dropTitle: '[6/7] L 위 오른쪽 빈칸에 J 세우기!',
        cells: [
          { x: 8, y: 16 },
          { x: 9, y: 16 },
          { x: 8, y: 17 },
          { x: 8, y: 18 },
        ],
      },
    ],
  },
  // 4A. O-Corner Side Build (O-Start -> CW TSD at cx=6)
  {
    key: 'ocorner-cw',
    archetype: 'ocorner',
    goalType: 'tsd',
    badge: '빌드 · O스타트 ↻',
    title: 'O-스타트 풀 빌드 (우홈 ↻)',
    subtitle: 'O가 먼저 나올 때! O→I→L→J→S→Z→T 7수 시계 TSD!',
    tsdCx: 6,
    spinDir: 'cw',
    steps: [
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 0,
        rotTitle: '[1/7] O 이동',
        dropTitle: '[1/7] 왼쪽 벽에 O 배치!',
        cells: [
          { x: 0, y: 18 },
          { x: 1, y: 18 },
          { x: 0, y: 19 },
          { x: 1, y: 19 },
        ],
      },
      {
        piece: 'I',
        rotations: [0, 2],
        minCol: 2,
        rotTitle: '[2/7] I를 가로로!',
        dropTitle: '[2/7] O 옆 바닥에 I 깔기!',
        cells: [
          { x: 2, y: 19 },
          { x: 3, y: 19 },
          { x: 4, y: 19 },
          { x: 5, y: 19 },
        ],
      },
      {
        piece: 'L',
        rotations: [0],
        minCol: 7,
        rotTitle: '[3/7] L을 기본 모양으로!',
        dropTitle: '[3/7] 1칸 비우고 오른쪽 벽에 L!',
        cells: [
          { x: 9, y: 18 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'J',
        rotations: [1],
        minCol: 8,
        rotTitle: '[4/7] J를 세로(┌)로 회전!',
        dropTitle: '[4/7] L 위 빈칸에 J 세우기!',
        cells: [
          { x: 8, y: 16 },
          { x: 9, y: 16 },
          { x: 8, y: 17 },
          { x: 8, y: 18 },
        ],
      },
      {
        piece: 'S',
        rotations: [0, 2],
        minCol: 3,
        rotTitle: '[5/7] S를 가로로!',
        dropTitle: '[5/7] S로 왼쪽 지붕 덮기!',
        cells: [
          { x: 4, y: 17 },
          { x: 5, y: 17 },
          { x: 3, y: 18 },
          { x: 4, y: 18 },
        ],
      },
      {
        piece: 'Z',
        rotations: [1, 3],
        minCol: 2,
        rotTitle: '[6/7] Z를 세로로 회전!',
        dropTitle: '[6/7] O 옆 빈칸에 Z 채우기!',
        cells: [
          { x: 3, y: 16 },
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 2, y: 18 },
        ],
      },
    ],
  },
  // 4B. O-Corner Side Build Mirror (O-Start -> CCW TSD at cx=3)
  {
    key: 'ocorner-ccw',
    archetype: 'ocorner',
    goalType: 'tsd',
    badge: '빌드 · O스타트 ↺',
    title: 'O-스타트 풀 빌드 (좌홈 ↺)',
    subtitle: 'O가 먼저 나올 때! O→I→J→L→Z→S→T 7수 반시계 TSD!',
    tsdCx: 3,
    spinDir: 'ccw',
    steps: [
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 8,
        rotTitle: '[1/7] O 이동',
        dropTitle: '[1/7] 오른쪽 벽에 O 배치!',
        cells: [
          { x: 8, y: 18 },
          { x: 9, y: 18 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'I',
        rotations: [0, 2],
        minCol: 4,
        rotTitle: '[2/7] I를 가로로!',
        dropTitle: '[2/7] O 옆 바닥에 I 깔기!',
        cells: [
          { x: 4, y: 19 },
          { x: 5, y: 19 },
          { x: 6, y: 19 },
          { x: 7, y: 19 },
        ],
      },
      {
        piece: 'J',
        rotations: [0],
        minCol: 0,
        rotTitle: '[3/7] J를 기본 모양으로!',
        dropTitle: '[3/7] 1칸 비우고 왼쪽 벽에 J!',
        cells: [
          { x: 0, y: 18 },
          { x: 0, y: 19 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
        ],
      },
      {
        piece: 'L',
        rotations: [3],
        minCol: 0,
        rotTitle: '[4/7] L을 세로(┐)로 반시계 회전!',
        dropTitle: '[4/7] J 위 빈칸에 L 세우기!',
        preferCCW: true,
        cells: [
          { x: 0, y: 16 },
          { x: 1, y: 16 },
          { x: 1, y: 17 },
          { x: 1, y: 18 },
        ],
      },
      {
        piece: 'Z',
        rotations: [0, 2],
        minCol: 4,
        rotTitle: '[5/7] Z를 가로로!',
        dropTitle: '[5/7] Z로 오른쪽 지붕 덮기!',
        cells: [
          { x: 4, y: 17 },
          { x: 5, y: 17 },
          { x: 5, y: 18 },
          { x: 6, y: 18 },
        ],
      },
      {
        piece: 'S',
        rotations: [1, 3],
        minCol: 6,
        rotTitle: '[6/7] S를 세로로 회전!',
        dropTitle: '[6/7] O 옆 빈칸에 S 채우기!',
        cells: [
          { x: 6, y: 16 },
          { x: 6, y: 17 },
          { x: 7, y: 17 },
          { x: 7, y: 18 },
        ],
      },
    ],
  },
  // 5A. Empty-Board TST Tower: J-Overhang (9 pieces -> CW TST +6 Attack at cx=5)
  {
    key: 'tst-jtower-cw',
    archetype: 'tst-jtower',
    goalType: 'tst',
    badge: '빌드 · TST J타워 ↻',
    title: 'TST J-타워 풀 빌드 (우측 ↻)',
    subtitle: '빈 보드 9수 빌드! 1차 T로 홈을 만들고 J 지붕 → 6줄 TST!',
    tsdCx: 5,
    spinDir: 'cw',
    steps: [
      {
        piece: 'L',
        rotations: [0],
        minCol: 6,
        rotTitle: '[1/9] L을 기본(──┘) 모양으로!',
        dropTitle: '[1/9] 오른쪽 바닥(7열)에 L 배치!',
        cells: [
          { x: 8, y: 18 },
          { x: 6, y: 19 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
        ],
      },
      {
        piece: 'I',
        rotations: [1, 3],
        minCol: 9,
        rotTitle: '[2/9] I를 세로로 회전!',
        dropTitle: '[2/9] 오른쪽 벽 끝(10열)에 I 기둥!',
        cells: [
          { x: 9, y: 16 },
          { x: 9, y: 17 },
          { x: 9, y: 18 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'T',
        rotations: [2],
        minCol: 6,
        rotTitle: '[3/9] 1차 T를 180°(ㅜ) 회전!',
        dropTitle: '[3/9] L 위에 T를 얹어 TST 노치 제작!',
        cells: [
          { x: 6, y: 17 },
          { x: 7, y: 17 },
          { x: 8, y: 17 },
          { x: 7, y: 18 },
        ],
      },
      {
        piece: 'J',
        rotations: [0],
        minCol: 0,
        rotTitle: '[4/9] J를 기본(└──) 모양으로!',
        dropTitle: '[4/9] 왼쪽 바닥(1열)에 J 배치!',
        cells: [
          { x: 0, y: 18 },
          { x: 0, y: 19 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 3,
        rotTitle: '[5/9] O 이동',
        dropTitle: '[5/9] J 바로 옆 바닥에 O 배치!',
        cells: [
          { x: 3, y: 18 },
          { x: 4, y: 18 },
          { x: 3, y: 19 },
          { x: 4, y: 19 },
        ],
      },
      {
        piece: 'S',
        rotations: [1, 3],
        minCol: 0,
        rotTitle: '[6/9] S를 세로로 회전!',
        dropTitle: '[6/9] 왼쪽 벽 J 위에 S 세우기!',
        cells: [
          { x: 0, y: 16 },
          { x: 0, y: 17 },
          { x: 1, y: 17 },
          { x: 1, y: 18 },
        ],
      },
      {
        piece: 'Z',
        rotations: [1, 3],
        minCol: 2,
        rotTitle: '[7/9] Z를 세로로 회전!',
        dropTitle: '[7/9] 중앙 빈칸에 Z 세우기!',
        cells: [
          { x: 3, y: 16 },
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 2, y: 18 },
        ],
      },
      {
        piece: 'J',
        rotations: [1],
        minCol: 4,
        rotTitle: '[8/9] J를 세로(┌)로 시계 회전!',
        dropTitle: '[8/9] J로 TST 지붕(오버행) 완성!',
        cells: [
          { x: 4, y: 15 },
          { x: 5, y: 15 },
          { x: 4, y: 16 },
          { x: 4, y: 17 },
        ],
      },
    ],
  },
  // 5B. Empty-Board TST Tower Mirror: L-Overhang (9 pieces -> CCW TST +6 Attack at cx=4)
  {
    key: 'tst-ltower-ccw',
    archetype: 'tst-jtower',
    goalType: 'tst',
    badge: '빌드 · TST L타워 ↺',
    title: 'TST L-타워 풀 빌드 (좌측 ↺)',
    subtitle: '빈 보드 9수 빌드! 1차 T로 홈을 만들고 L 지붕 → 6줄 반시계 TST!',
    tsdCx: 4,
    spinDir: 'ccw',
    steps: [
      {
        piece: 'J',
        rotations: [0],
        minCol: 1,
        rotTitle: '[1/9] J를 기본(└──) 모양으로!',
        dropTitle: '[1/9] 왼쪽 1칸 띄우고 J 바닥 배치!',
        cells: [
          { x: 1, y: 18 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
          { x: 3, y: 19 },
        ],
      },
      {
        piece: 'I',
        rotations: [1, 3],
        minCol: 0,
        rotTitle: '[2/9] I를 세로로 회전!',
        dropTitle: '[2/9] 왼쪽 벽 끝(1열)에 I 기둥!',
        cells: [
          { x: 0, y: 16 },
          { x: 0, y: 17 },
          { x: 0, y: 18 },
          { x: 0, y: 19 },
        ],
      },
      {
        piece: 'T',
        rotations: [2],
        minCol: 1,
        rotTitle: '[3/9] 1차 T를 180°(ㅜ) 회전!',
        dropTitle: '[3/9] J 위에 T를 얹어 TST 노치 제작!',
        cells: [
          { x: 1, y: 17 },
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 2, y: 18 },
        ],
      },
      {
        piece: 'L',
        rotations: [0],
        minCol: 7,
        rotTitle: '[4/9] L을 기본(──┘) 모양으로!',
        dropTitle: '[4/9] 오른쪽 바닥에 L 배치!',
        cells: [
          { x: 9, y: 18 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 5,
        rotTitle: '[5/9] O 이동',
        dropTitle: '[5/9] L 바로 옆 바닥에 O 배치!',
        cells: [
          { x: 5, y: 18 },
          { x: 6, y: 18 },
          { x: 5, y: 19 },
          { x: 6, y: 19 },
        ],
      },
      {
        piece: 'Z',
        rotations: [1, 3],
        minCol: 8,
        rotTitle: '[6/9] Z를 세로로 회전!',
        dropTitle: '[6/9] 오른쪽 벽 L 위에 Z 세우기!',
        cells: [
          { x: 9, y: 16 },
          { x: 8, y: 17 },
          { x: 9, y: 17 },
          { x: 8, y: 18 },
        ],
      },
      {
        piece: 'S',
        rotations: [1, 3],
        minCol: 6,
        rotTitle: '[7/9] S를 세로로 회전!',
        dropTitle: '[7/9] 중앙 빈칸에 S 세우기!',
        cells: [
          { x: 6, y: 16 },
          { x: 6, y: 17 },
          { x: 7, y: 17 },
          { x: 7, y: 18 },
        ],
      },
      {
        piece: 'L',
        rotations: [3],
        minCol: 4,
        rotTitle: '[8/9] L을 세로(┐)로 반시계 회전!',
        dropTitle: '[8/9] L로 오른쪽 TST 지붕 완성!',
        preferCCW: true,
        cells: [
          { x: 4, y: 15 },
          { x: 5, y: 15 },
          { x: 5, y: 16 },
          { x: 5, y: 17 },
        ],
      },
    ],
  },
  // 6A. Empty-Board TST Tower: Z-Overhang (9 pieces -> CW TST +6 Attack at cx=5)
  {
    key: 'tst-ztower-cw',
    archetype: 'tst-ztower',
    goalType: 'tst',
    badge: '빌드 · TST Z타워 ↻',
    title: 'TST Z-지붕 풀 빌드 (우측 ↻)',
    subtitle: '빈 보드 9수 빌드! L 받침 위 세로 Z 지붕 → 6줄 TST!',
    tsdCx: 5,
    spinDir: 'cw',
    steps: [
      {
        piece: 'L',
        rotations: [0],
        minCol: 6,
        rotTitle: '[1/9] L을 기본(──┘) 모양으로!',
        dropTitle: '[1/9] 오른쪽 바닥(7열)에 L 배치!',
        cells: [
          { x: 8, y: 18 },
          { x: 6, y: 19 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
        ],
      },
      {
        piece: 'I',
        rotations: [1, 3],
        minCol: 9,
        rotTitle: '[2/9] I를 세로로 회전!',
        dropTitle: '[2/9] 오른쪽 벽 끝(10열)에 I 기둥!',
        cells: [
          { x: 9, y: 16 },
          { x: 9, y: 17 },
          { x: 9, y: 18 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'T',
        rotations: [2],
        minCol: 6,
        rotTitle: '[3/9] 1차 T를 180°(ㅜ) 회전!',
        dropTitle: '[3/9] L 위에 T를 얹어 TST 노치 제작!',
        cells: [
          { x: 6, y: 17 },
          { x: 7, y: 17 },
          { x: 8, y: 17 },
          { x: 7, y: 18 },
        ],
      },
      {
        piece: 'J',
        rotations: [0],
        minCol: 0,
        rotTitle: '[4/9] J를 기본(└──) 모양으로!',
        dropTitle: '[4/9] 왼쪽 바닥(1열)에 J 배치!',
        cells: [
          { x: 0, y: 18 },
          { x: 0, y: 19 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 3,
        rotTitle: '[5/9] O 이동',
        dropTitle: '[5/9] J 바로 옆 바닥에 O 배치!',
        cells: [
          { x: 3, y: 18 },
          { x: 4, y: 18 },
          { x: 3, y: 19 },
          { x: 4, y: 19 },
        ],
      },
      {
        piece: 'S',
        rotations: [1, 3],
        minCol: 0,
        rotTitle: '[6/9] S를 세로로 회전!',
        dropTitle: '[6/9] 왼쪽 벽 J 위에 S 세우기!',
        cells: [
          { x: 0, y: 16 },
          { x: 0, y: 17 },
          { x: 1, y: 17 },
          { x: 1, y: 18 },
        ],
      },
      {
        piece: 'L',
        rotations: [2],
        minCol: 2,
        rotTitle: '[7/9] L을 180°(┌──) 회전!',
        dropTitle: '[7/9] O 위에 평평하게 L 덮기!',
        cells: [
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 4, y: 17 },
          { x: 2, y: 18 },
        ],
      },
      {
        piece: 'Z',
        rotations: [1, 3],
        minCol: 4,
        rotTitle: '[8/9] Z를 세로로 회전!',
        dropTitle: '[8/9] L 끝에 세로 Z 걸쳐 TST 지붕!',
        cells: [
          { x: 5, y: 14 },
          { x: 4, y: 15 },
          { x: 5, y: 15 },
          { x: 4, y: 16 },
        ],
      },
    ],
  },
  // 6B. Empty-Board TST Tower Mirror: S-Overhang (9 pieces -> CCW TST +6 Attack at cx=4)
  {
    key: 'tst-stower-ccw',
    archetype: 'tst-ztower',
    goalType: 'tst',
    badge: '빌드 · TST S타워 ↺',
    title: 'TST S-지붕 풀 빌드 (좌측 ↺)',
    subtitle: '빈 보드 9수 빌드! J 받침 위 세로 S 지붕 → 6줄 반시계 TST!',
    tsdCx: 4,
    spinDir: 'ccw',
    steps: [
      {
        piece: 'J',
        rotations: [0],
        minCol: 1,
        rotTitle: '[1/9] J를 기본(└──) 모양으로!',
        dropTitle: '[1/9] 왼쪽 1칸 띄우고 J 바닥 배치!',
        cells: [
          { x: 1, y: 18 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
          { x: 3, y: 19 },
        ],
      },
      {
        piece: 'I',
        rotations: [1, 3],
        minCol: 0,
        rotTitle: '[2/9] I를 세로로 회전!',
        dropTitle: '[2/9] 왼쪽 벽 끝(1열)에 I 기둥!',
        cells: [
          { x: 0, y: 16 },
          { x: 0, y: 17 },
          { x: 0, y: 18 },
          { x: 0, y: 19 },
        ],
      },
      {
        piece: 'T',
        rotations: [2],
        minCol: 1,
        rotTitle: '[3/9] 1차 T를 180°(ㅜ) 회전!',
        dropTitle: '[3/9] J 위에 T를 얹어 TST 노치 제작!',
        cells: [
          { x: 1, y: 17 },
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 2, y: 18 },
        ],
      },
      {
        piece: 'L',
        rotations: [0],
        minCol: 7,
        rotTitle: '[4/9] L을 기본(──┘) 모양으로!',
        dropTitle: '[4/9] 오른쪽 바닥에 L 배치!',
        cells: [
          { x: 9, y: 18 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 5,
        rotTitle: '[5/9] O 이동',
        dropTitle: '[5/9] L 바로 옆 바닥에 O 배치!',
        cells: [
          { x: 5, y: 18 },
          { x: 6, y: 18 },
          { x: 5, y: 19 },
          { x: 6, y: 19 },
        ],
      },
      {
        piece: 'Z',
        rotations: [1, 3],
        minCol: 8,
        rotTitle: '[6/9] Z를 세로로 회전!',
        dropTitle: '[6/9] 오른쪽 벽 L 위에 Z 세우기!',
        cells: [
          { x: 9, y: 16 },
          { x: 8, y: 17 },
          { x: 9, y: 17 },
          { x: 8, y: 18 },
        ],
      },
      {
        piece: 'J',
        rotations: [2],
        minCol: 5,
        rotTitle: '[7/9] J를 180°(──┐) 회전!',
        dropTitle: '[7/9] O 위에 평평하게 J 덮기!',
        cells: [
          { x: 5, y: 17 },
          { x: 6, y: 17 },
          { x: 7, y: 17 },
          { x: 7, y: 18 },
        ],
      },
      {
        piece: 'S',
        rotations: [1, 3],
        minCol: 4,
        rotTitle: '[8/9] S를 세로로 회전!',
        dropTitle: '[8/9] J 끝에 세로 S 걸쳐 TST 지붕!',
        cells: [
          { x: 4, y: 14 },
          { x: 4, y: 15 },
          { x: 5, y: 15 },
          { x: 5, y: 16 },
        ],
      },
    ],
  },
  // 7A. Empty-Board TST Flat-I Start (9 pieces -> CW TST +6 Attack at cx=5)
  {
    key: 'tst-flati-cw',
    archetype: 'tst-flati',
    goalType: 'tst',
    badge: '빌드 · TST 플랫I ↻',
    title: 'TST 플랫-I 풀 빌드 (우측 ↻)',
    subtitle: 'I가 먼저 나올 때! 가로 I 바닥 + J·T 홈 → J 지붕 6줄 TST!',
    tsdCx: 5,
    spinDir: 'cw',
    steps: [
      {
        piece: 'I',
        rotations: [0, 2],
        minCol: 6,
        rotTitle: '[1/9] I를 가로로!',
        dropTitle: '[1/9] 오른쪽 바닥(7~10열)에 I 깔기!',
        cells: [
          { x: 6, y: 19 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'J',
        rotations: [3],
        minCol: 8,
        rotTitle: '[2/9] J를 세로(┘)로 반시계 회전!',
        dropTitle: '[2/9] 오른쪽 벽 끝 I 위에 J 세우기!',
        preferCCW: true,
        cells: [
          { x: 9, y: 16 },
          { x: 9, y: 17 },
          { x: 8, y: 18 },
          { x: 9, y: 18 },
        ],
      },
      {
        piece: 'T',
        rotations: [2],
        minCol: 6,
        rotTitle: '[3/9] 1차 T를 180°(ㅜ) 회전!',
        dropTitle: '[3/9] J 옆 I 위에 T를 얹어 TST 노치!',
        cells: [
          { x: 6, y: 17 },
          { x: 7, y: 17 },
          { x: 8, y: 17 },
          { x: 7, y: 18 },
        ],
      },
      {
        piece: 'J',
        rotations: [0],
        minCol: 0,
        rotTitle: '[4/9] J를 기본(└──) 모양으로!',
        dropTitle: '[4/9] 왼쪽 바닥(1열)에 J 배치!',
        cells: [
          { x: 0, y: 18 },
          { x: 0, y: 19 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 3,
        rotTitle: '[5/9] O 이동',
        dropTitle: '[5/9] J 바로 옆 바닥에 O 배치!',
        cells: [
          { x: 3, y: 18 },
          { x: 4, y: 18 },
          { x: 3, y: 19 },
          { x: 4, y: 19 },
        ],
      },
      {
        piece: 'S',
        rotations: [1, 3],
        minCol: 0,
        rotTitle: '[6/9] S를 세로로 회전!',
        dropTitle: '[6/9] 왼쪽 벽 J 위에 S 세우기!',
        cells: [
          { x: 0, y: 16 },
          { x: 0, y: 17 },
          { x: 1, y: 17 },
          { x: 1, y: 18 },
        ],
      },
      {
        piece: 'Z',
        rotations: [1, 3],
        minCol: 2,
        rotTitle: '[7/9] Z를 세로로 회전!',
        dropTitle: '[7/9] 중앙 빈칸에 Z 세우기!',
        cells: [
          { x: 3, y: 16 },
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 2, y: 18 },
        ],
      },
      {
        piece: 'J',
        rotations: [1],
        minCol: 4,
        rotTitle: '[8/9] J를 세로(┌)로 시계 회전!',
        dropTitle: '[8/9] J로 TST 지붕 완성!',
        cells: [
          { x: 4, y: 15 },
          { x: 5, y: 15 },
          { x: 4, y: 16 },
          { x: 4, y: 17 },
        ],
      },
    ],
  },
  // 7B. Empty-Board TST Flat-I Mirror (9 pieces -> CCW TST +6 Attack at cx=4)
  {
    key: 'tst-flati-ccw',
    archetype: 'tst-flati',
    goalType: 'tst',
    badge: '빌드 · TST 플랫I ↺',
    title: 'TST 플랫-I 풀 빌드 (좌측 ↺)',
    subtitle: 'I가 먼저 나올 때! 가로 I 바닥 + L·T 홈 → L 지붕 6줄 반시계 TST!',
    tsdCx: 4,
    spinDir: 'ccw',
    steps: [
      {
        piece: 'I',
        rotations: [0, 2],
        minCol: 0,
        rotTitle: '[1/9] I를 가로로!',
        dropTitle: '[1/9] 왼쪽 바닥(1~4열)에 I 깔기!',
        cells: [
          { x: 0, y: 19 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
          { x: 3, y: 19 },
        ],
      },
      {
        piece: 'L',
        rotations: [1],
        minCol: 0,
        rotTitle: '[2/9] L을 세로(└)로 시계 회전!',
        dropTitle: '[2/9] 왼쪽 벽 끝 I 위에 L 세우기!',
        cells: [
          { x: 0, y: 16 },
          { x: 0, y: 17 },
          { x: 0, y: 18 },
          { x: 1, y: 18 },
        ],
      },
      {
        piece: 'T',
        rotations: [2],
        minCol: 1,
        rotTitle: '[3/9] 1차 T를 180°(ㅜ) 회전!',
        dropTitle: '[3/9] L 옆 I 위에 T를 얹어 TST 노치!',
        cells: [
          { x: 1, y: 17 },
          { x: 2, y: 17 },
          { x: 3, y: 17 },
          { x: 2, y: 18 },
        ],
      },
      {
        piece: 'L',
        rotations: [0],
        minCol: 7,
        rotTitle: '[4/9] L을 기본(──┘) 모양으로!',
        dropTitle: '[4/9] 오른쪽 바닥에 L 배치!',
        cells: [
          { x: 9, y: 18 },
          { x: 7, y: 19 },
          { x: 8, y: 19 },
          { x: 9, y: 19 },
        ],
      },
      {
        piece: 'O',
        rotations: [0, 1, 2, 3],
        minCol: 5,
        rotTitle: '[5/9] O 이동',
        dropTitle: '[5/9] L 바로 옆 바닥에 O 배치!',
        cells: [
          { x: 5, y: 18 },
          { x: 6, y: 18 },
          { x: 5, y: 19 },
          { x: 6, y: 19 },
        ],
      },
      {
        piece: 'Z',
        rotations: [1, 3],
        minCol: 8,
        rotTitle: '[6/9] Z를 세로로 회전!',
        dropTitle: '[6/9] 오른쪽 벽 L 위에 Z 세우기!',
        cells: [
          { x: 9, y: 16 },
          { x: 8, y: 17 },
          { x: 9, y: 17 },
          { x: 8, y: 18 },
        ],
      },
      {
        piece: 'S',
        rotations: [1, 3],
        minCol: 6,
        rotTitle: '[7/9] S를 세로로 회전!',
        dropTitle: '[7/9] 중앙 빈칸에 S 세우기!',
        cells: [
          { x: 6, y: 16 },
          { x: 6, y: 17 },
          { x: 7, y: 17 },
          { x: 7, y: 18 },
        ],
      },
      {
        piece: 'L',
        rotations: [3],
        minCol: 4,
        rotTitle: '[8/9] L을 세로(┐)로 반시계 회전!',
        dropTitle: '[8/9] L로 오른쪽 TST 지붕 완성!',
        preferCCW: true,
        cells: [
          { x: 4, y: 15 },
          { x: 5, y: 15 },
          { x: 5, y: 16 },
          { x: 5, y: 17 },
        ],
      },
    ],
  },
];

// Multi-difficulty Rush scenario generator with deck-style non-repeating selection per run!
export function generateRushWaveScenario(
  stageIndex: number,
  lastCategory?: DrillCategory,
  difficulty: TSpinRushDifficulty = 'beginner',
  lastVariantKey?: string,
  usedCategories?: ReadonlySet<DrillCategory>,
  usedVariantKeys?: ReadonlySet<string>
): DrillScenario {
  if (difficulty === 'advanced') {
    // Advanced (5 builds): stages 0..2 = 3 distinct Empty-Board TSD builds, stages 3..4 = 2 distinct Empty-Board TST builds!
    const wantType: 'tsd' | 'tst' = stageIndex >= 3 ? 'tst' : 'tsd';
    const typedPool = FULL_BUILD_OPENINGS.filter((o) => o.goalType === wantType);
    const usedArchetypes = new Set<string>();
    if (usedVariantKeys) {
      for (const k of usedVariantKeys) {
        const match = FULL_BUILD_OPENINGS.find((o) => o.key === k);
        if (match) usedArchetypes.add(match.archetype);
      }
    }
    // Priority 1: unseen archetype + unseen key; Priority 2: unseen key; Priority 3: not same as last
    let pool = typedPool.filter(
      (o) => !usedArchetypes.has(o.archetype) && !(usedVariantKeys?.has(o.key) ?? false)
    );
    if (pool.length === 0 && usedVariantKeys) {
      pool = typedPool.filter((o) => !usedVariantKeys.has(o.key));
    }
    if (pool.length === 0 && lastVariantKey) {
      pool = typedPool.filter((o) => o.key !== lastVariantKey);
    }
    const picked = pickRandom(pool.length > 0 ? pool : typedPool);
    return createDrillScenarioBySpec('full-build', { buildKey: picked.key });
  }

  // Intermediate (10 stages): 10 distinct 3~4-piece advanced patterns — ZERO category repeats in a 10-stage run!
  if (difficulty === 'intermediate') {
    const midPool: DrillCategory[] = [
      'dt-cannon',
      'stsd-build',
      'double-clear-tsd',
      'opening-tsd',
      'mid-4piece-build',
      'hold-b2b-tsd',
      'triple-setup-tst',
      'mid-4piece-oroof',
      'mid-4piece-mko',
      'skim-tst',
    ];
    let pool = usedCategories ? midPool.filter((c) => !usedCategories.has(c)) : midPool;
    if (pool.length === 0) {
      pool = lastCategory ? midPool.filter((c) => c !== lastCategory) : midPool;
    }
    return createDrillScenarioBySpec(pickRandom(pool));
  }

  // Beginner (10 stages): full 1~2 piece progression (13 total categories -> zero repeats per run!)
  const wave1: DrillCategory[] = ['tsd-cw', 'tsd-ccw', 'hold-tsd', 'tspin-single', 'tspin-mini'];
  const wave2: DrillCategory[] = [
    'setup-sz',
    'setup-lj',
    'donate-tsd',
    'clear-then-tsd',
    'hold-setup-tsd',
  ];
  const wave3: DrillCategory[] = ['tst', 'setup-tst', 'b2b-chain'];

  const categories = stageIndex < 3 ? wave1 : stageIndex < 7 ? wave2 : wave3;
  let pool = usedCategories ? categories.filter((c) => !usedCategories.has(c)) : categories;
  if (pool.length === 0) {
    pool =
      lastCategory && categories.length > 1
        ? categories.filter((c) => c !== lastCategory)
        : categories;
  }
  return createDrillScenarioBySpec(pickRandom(pool));
}

// Deterministic builder (also verifies every archetype & mirror in automated tests!)
export function createDrillScenarioBySpec(
  category: DrillCategory,
  forcedVariant?: { cx?: number; mirror?: boolean; variant?: 'wall' | 'field'; buildKey?: string }
): DrillScenario {
  const uid = drillUidCounter++;
  const seed = uid;

  // 1. TSD CW (Left Overhang + Rugged Real Battle Terrain)
  if (category === 'tsd-cw') {
    const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5, 6]);
    const topHoles = [cx, cx + 1];
    if (cx + 2 < COLS) topHoles.push(cx + 2);
    const deco = makeTopDecorationRow([cx - 1, cx, cx + 1, cx + 2], seed);
    const buildGrid = () =>
      makeGrid([
        deco,
        makeRealisticRow(topHoles, seed + 1),
        makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
        makeRealisticRow([cx], seed + 3),
      ]);
    return {
      uid,
      category,
      badge: 'TSD · 시계 ↻',
      title: 'T-Spin Double (시계 ↻)',
      subtitle: '왼쪽 지붕 아래로 T를 끼워 2줄 클리어',
      goalLabel: 'T-SPIN DOUBLE',
      buildGrid,
      queue: ['T', 'I', 'O', 'L', 'J', 'S'],
      getTargetCells: () => getTsdTargetCells(cx, 19),
      getLivePrompt: (engine) => guideTSpinDouble(engine, cx, 19, 'cw'),
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 1 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 2. TSD CCW (Right Overhang + Rugged Real Battle Terrain)
  if (category === 'tsd-ccw') {
    const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5, 6]);
    const topHoles = [cx - 1, cx];
    if (cx - 2 >= 0) topHoles.push(cx - 2);
    const deco = makeTopDecorationRow([cx - 2, cx - 1, cx, cx + 1], seed);
    const buildGrid = () =>
      makeGrid([
        deco,
        makeRealisticRow(topHoles, seed + 1),
        makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
        makeRealisticRow([cx], seed + 3),
      ]);
    return {
      uid,
      category,
      badge: 'TSD · 반시계 ↺',
      title: 'T-Spin Double (반시계 ↺)',
      subtitle: '오른쪽 지붕 아래로 T를 반시계 회전',
      goalLabel: 'T-SPIN DOUBLE',
      buildGrid,
      queue: ['T', 'I', 'O', 'L', 'J', 'S'],
      getTargetCells: () => getTsdTargetCells(cx, 19),
      getLivePrompt: (engine) => guideTSpinDouble(engine, cx, 19, 'ccw'),
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 1 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 3. Setup Roof with Z/S -> TSD (2-piece)
  if (category === 'setup-sz') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      const cx = forcedVariant?.cx ?? pickRandom([4, 5, 6]);
      const zMinCol = cx - 3;
      const topHoles = [cx - 2, cx - 1, cx, cx + 1];
      if (cx + 2 < COLS) topHoles.push(cx + 2);
      const buildGrid = () =>
        makeGrid([
          makeRealisticRow(topHoles, seed + 1),
          makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
          makeRealisticRow([cx], seed + 3),
        ]);
      return {
        uid,
        category,
        badge: '지붕 · Z+T',
        title: 'Z 지붕 제작 → TSD',
        subtitle: 'Z로 왼쪽 지붕을 1칸 덮은 뒤 시계 TSD!',
        goalLabel: 'Z SETUP + TSD',
        buildGrid,
        queue: ['Z', 'T', 'I', 'O', 'L', 'J'],
        getTargetCells: (engine) =>
          engine.currentPiece?.type === 'Z'
            ? [
                { x: zMinCol, y: 16 },
                { x: zMinCol + 1, y: 16 },
                { x: zMinCol + 1, y: 17 },
                { x: zMinCol + 2, y: 17 },
              ]
            : getTsdTargetCells(cx, 19),
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'Z') {
            return guideSetupPlacement(
              p,
              [0, 2],
              zMinCol,
              'Z를 가로로 맞추기!',
              '[1/2] Z로 왼쪽 지붕 덮기!'
            );
          }
          return guideTSpinDouble(engine, cx, 19, 'cw', '2/2');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
      };
    }

    const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5]);
    const sMinCol = cx + 1;
    const topHoles = [cx - 1, cx, cx + 1, cx + 2];
    if (cx - 2 >= 0) topHoles.push(cx - 2);
    const buildGrid = () =>
      makeGrid([
        makeRealisticRow(topHoles, seed + 1),
        makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
        makeRealisticRow([cx], seed + 3),
      ]);
    return {
      uid,
      category,
      badge: '지붕 · S+T',
      title: 'S 지붕 제작 → TSD',
      subtitle: 'S로 오른쪽 지붕을 1칸 덮은 뒤 반시계 TSD!',
      goalLabel: 'S SETUP + TSD',
      buildGrid,
      queue: ['S', 'T', 'I', 'O', 'L', 'J'],
      getTargetCells: (engine) =>
        engine.currentPiece?.type === 'S'
          ? [
              { x: sMinCol + 1, y: 16 },
              { x: sMinCol + 2, y: 16 },
              { x: sMinCol, y: 17 },
              { x: sMinCol + 1, y: 17 },
            ]
          : getTsdTargetCells(cx, 19),
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'S') {
          return guideSetupPlacement(
            p,
            [0, 2],
            sMinCol,
            'S를 가로로 맞추기!',
            '[1/2] S로 오른쪽 지붕 덮기!'
          );
        }
        return guideTSpinDouble(engine, cx, 19, 'ccw', '2/2');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 4. Setup Roof with L/J (rot 2) -> TSD (Most common real-match roof!)
  if (category === 'setup-lj') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      // L (rot 2: ┌──) at minCol = cx - 3 creates left overhang at (cx - 1, 17)
      const cx = forcedVariant?.cx ?? pickRandom([4, 5, 6]);
      const lMinCol = cx - 3;
      const topHoles = [cx - 3, cx - 2, cx - 1, cx, cx + 1];
      if (cx + 2 < COLS) topHoles.push(cx + 2);
      const buildGrid = () =>
        makeGrid([
          makeRealisticRow(topHoles, seed + 1),
          makeRealisticRow([cx - 3, cx - 1, cx, cx + 1], seed + 2),
          makeRealisticRow([cx], seed + 3),
        ]);
      return {
        uid,
        category,
        badge: '지붕 · L+T',
        title: 'L 눕혀 지붕 제작 → TSD',
        subtitle: 'L을 180° 돌려 왼쪽 지붕을 덮고 시계 TSD!',
        goalLabel: 'L SETUP + TSD',
        buildGrid,
        queue: ['L', 'T', 'I', 'O', 'J', 'S'],
        getTargetCells: (engine) =>
          engine.currentPiece?.type === 'L'
            ? [
                { x: lMinCol, y: 17 },
                { x: lMinCol + 1, y: 17 },
                { x: lMinCol + 2, y: 17 },
                { x: lMinCol, y: 18 },
              ]
            : getTsdTargetCells(cx, 19),
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'L') {
            return guideSetupPlacement(
              p,
              [2],
              lMinCol,
              '[1/2] L을 180°(┌──) 회전!',
              '[1/2] L로 왼쪽 지붕 씌우기!'
            );
          }
          return guideTSpinDouble(engine, cx, 19, 'cw', '2/2');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
      };
    }

    // J (rot 2: ──┐) at minCol = cx + 1 creates right overhang at (cx + 1, 17)
    const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5]);
    const jMinCol = cx + 1;
    const topHoles = [cx - 1, cx, cx + 1, cx + 2, cx + 3];
    if (cx - 2 >= 0) topHoles.push(cx - 2);
    const buildGrid = () =>
      makeGrid([
        makeRealisticRow(topHoles, seed + 1),
        makeRealisticRow([cx - 1, cx, cx + 1, cx + 3], seed + 2),
        makeRealisticRow([cx], seed + 3),
      ]);
    return {
      uid,
      category,
      badge: '지붕 · J+T',
      title: 'J 눕혀 지붕 제작 → TSD',
      subtitle: 'J를 180° 돌려 오른쪽 지붕을 덮고 반시계 TSD!',
      goalLabel: 'J SETUP + TSD',
      buildGrid,
      queue: ['J', 'T', 'I', 'O', 'L', 'S'],
      getTargetCells: (engine) =>
        engine.currentPiece?.type === 'J'
          ? [
              { x: jMinCol, y: 17 },
              { x: jMinCol + 1, y: 17 },
              { x: jMinCol + 2, y: 17 },
              { x: jMinCol + 2, y: 18 },
            ]
          : getTsdTargetCells(cx, 19),
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'J') {
          return guideSetupPlacement(
            p,
            [2],
            jMinCol,
            '[1/2] J를 180°(──┐) 회전!',
            '[1/2] J로 오른쪽 지붕 씌우기!'
          );
        }
        return guideTSpinDouble(engine, cx, 19, 'ccw', '2/2');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 5. O-Block Roof Donation -> TSD (No rotation needed for O!)
  if (category === 'donate-tsd') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5, 6]);
      const oMinCol = cx - 2;
      const topHoles = [cx - 2, cx - 1, cx, cx + 1];
      if (cx + 2 < COLS) topHoles.push(cx + 2);
      const buildGrid = () =>
        makeGrid([
          makeRealisticRow(topHoles, seed + 1),
          makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
          makeRealisticRow([cx], seed + 3),
        ]);
      return {
        uid,
        category,
        badge: '지붕 · O도네',
        title: 'O 블록 지붕 도네이션 → TSD',
        subtitle: 'O를 턱에 1칸 걸쳐 지붕을 만든 뒤 시계 TSD!',
        goalLabel: 'O DONATE + TSD',
        buildGrid,
        queue: ['O', 'T', 'I', 'L', 'J', 'S'],
        getTargetCells: (engine) =>
          engine.currentPiece?.type === 'O'
            ? [
                { x: oMinCol, y: 16 },
                { x: oMinCol + 1, y: 16 },
                { x: oMinCol, y: 17 },
                { x: oMinCol + 1, y: 17 },
              ]
            : getTsdTargetCells(cx, 19),
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'O') {
            return guideSetupPlacement(
              p,
              [0, 1, 2, 3],
              oMinCol,
              'O 이동',
              '[1/2] O로 왼쪽 지붕 얹기!'
            );
          }
          return guideTSpinDouble(engine, cx, 19, 'cw', '2/2');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
      };
    }

    const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5, 6]);
    const oMinCol = cx + 1;
    const topHoles = [cx - 1, cx, cx + 1, cx + 2];
    if (cx - 2 >= 0) topHoles.push(cx - 2);
    const buildGrid = () =>
      makeGrid([
        makeRealisticRow(topHoles, seed + 1),
        makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
        makeRealisticRow([cx], seed + 3),
      ]);
    return {
      uid,
      category,
      badge: '지붕 · O도네',
      title: 'O 블록 지붕 도네이션 → TSD',
      subtitle: 'O를 오른쪽 턱에 걸쳐 지붕을 만든 뒤 반시계 TSD!',
      goalLabel: 'O DONATE + TSD',
      buildGrid,
      queue: ['O', 'T', 'I', 'L', 'J', 'S'],
      getTargetCells: (engine) =>
        engine.currentPiece?.type === 'O'
          ? [
              { x: oMinCol, y: 16 },
              { x: oMinCol + 1, y: 16 },
              { x: oMinCol, y: 17 },
              { x: oMinCol + 1, y: 17 },
            ]
          : getTsdTargetCells(cx, 19),
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'O') {
          return guideSetupPlacement(
            p,
            [0, 1, 2, 3],
            oMinCol,
            'O 이동',
            '[1/2] O로 오른쪽 지붕 얹기!'
          );
        }
        return guideTSpinDouble(engine, cx, 19, 'ccw', '2/2');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 6. Hold T Swap -> TSD (Realistic Hold Judgment)
  if (category === 'hold-tsd') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5, 6]);
    const spinDir: 'cw' | 'ccw' = mirror ? 'ccw' : 'cw';
    const topHoles = mirror
      ? [cx - 1, cx, ...(cx - 2 >= 0 ? [cx - 2] : [])]
      : [cx, cx + 1, ...(cx + 2 < COLS ? [cx + 2] : [])];
    const deco = makeTopDecorationRow(
      mirror ? [cx - 2, cx - 1, cx, cx + 1] : [cx - 1, cx, cx + 1, cx + 2],
      seed
    );
    const buildGrid = () =>
      makeGrid([
        deco,
        makeRealisticRow(topHoles, seed + 1),
        makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
        makeRealisticRow([cx], seed + 3),
      ]);
    return {
      uid,
      category,
      badge: `HOLD · TSD ${mirror ? '↺' : '↻'}`,
      title: `Hold로 T 꺼내 TSD (${mirror ? '↺' : '↻'})`,
      subtitle: 'Hold 칸에 대기 중인 T를 즉시 꺼내 4줄 공격!',
      goalLabel: 'HOLD + TSD',
      buildGrid,
      queue: ['O', 'I', 'L', 'J', 'S', 'Z'],
      holdPiece: 'T',
      getTargetCells: () => getTsdTargetCells(cx, 19),
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p && p.type !== 'T' && engine.canHold) {
          return {
            action: 'hold',
            symbol: '↑',
            title: '[1/2] Hold로 T 블록 꺼내기!',
            pcCue: 'Shift 또는 C 키',
            mobileCue: '위로 스와이프 ↑',
            accent: 'gold',
            highlightHold: true,
          };
        }
        return guideTSpinDouble(engine, cx, 19, spinDir, '2/2');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 1 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 7. Realistic T-Spin Single (+2 Attack with 1-line clear + B2B!)
  if (category === 'tspin-single') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5, 6]);
    const spinDir: 'cw' | 'ccw' = mirror ? 'ccw' : 'cw';
    const extraBottomHole = cx <= 4 ? 9 : 0;
    const topHoles = mirror
      ? [cx - 1, cx, ...(cx - 2 >= 0 ? [cx - 2] : [])]
      : [cx, cx + 1, ...(cx + 2 < COLS ? [cx + 2] : [])];
    const buildGrid = () =>
      makeGrid([
        makeRealisticRow(topHoles, seed + 1),
        makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
        makeRealisticRow([cx, extraBottomHole], seed + 3),
      ]);
    return {
      uid,
      category,
      badge: `TSS · ${mirror ? '↺' : '↻'}`,
      title: `T-Spin Single (${mirror ? '↺' : '↻'} · 2공격)`,
      subtitle: '1줄만 지워도 2줄 공격 + B2B가 유지되는 실전 틈!',
      goalLabel: 'T-SPIN SINGLE',
      buildGrid,
      queue: ['T', 'I', 'O', 'L', 'J', 'S'],
      getTargetCells: () => getTsdTargetCells(cx, 19),
      getLivePrompt: (engine) => guideTSpinDouble(engine, cx, 19, spinDir),
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines === 1),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 1 && !(lastClear && lastClear.isTSpin && lastClear.lines === 1)),
    };
  }

  // 8. Real T-Spin Mini Single (Wall Left/Right + Mid-Board Field Step Left/Right!)
  if (category === 'tspin-mini') {
    const mode = forcedVariant?.variant ?? (Math.random() < 0.5 ? 'wall' : 'field');
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;

    if (mode === 'field') {
      const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5, 6]);
      if (!mirror) {
        // Right bump at (cx+1, 18), left pillar at (cx-2, 18); T (rot 1 ㅏ) at (cx-2, 17) -> CCW kick [+1,-1] -> (cx-1, 18)
        const row18Holes = [cx - 1, cx];
        // Ensure row 18 doesn't clear by keeping at least one extra distant hole
        const extraHole = cx <= 4 ? 9 : 0;
        if (!row18Holes.includes(extraHole) && extraHole !== cx - 2 && extraHole !== cx + 1) {
          row18Holes.push(extraHole);
        }
        const buildGrid = () =>
          makeGrid([
            makeRealisticRow(row18Holes, seed + 1),
            makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
          ]);
        return {
          uid,
          category,
          badge: 'MINI · 필드 ↺',
          title: '필드 계단 T-Spin Mini (↺)',
          subtitle: '중앙 계단 옆에 세로(ㅏ)로 내린 뒤 반시계 꺾기! (B2B 유지)',
          goalLabel: 'FIELD T-SPIN MINI',
          buildGrid,
          queue: ['T', 'I', 'O', 'L', 'J', 'S'],
          getTargetCells: () => [
            { x: cx, y: 18 },
            { x: cx - 1, y: 19 },
            { x: cx, y: 19 },
            { x: cx + 1, y: 19 },
          ],
          getLivePrompt: (engine) => guideFieldStepTSpinMini(engine, cx, 'right'),
          checkComplete: (_engine, lastClear) =>
            Boolean(lastClear && (lastClear.isTSpinMini || lastClear.isTSpin) && lastClear.lines >= 1),
          checkFailed: (engine, lastClear) =>
            engine.isGameOver ||
            (engine.piecesPlaced >= 1 &&
              !(lastClear && (lastClear.isTSpinMini || lastClear.isTSpin) && lastClear.lines >= 1)),
        };
      }

      // Left bump at (cx-1, 18), right pillar at (cx+2, 18); T (rot 3 ㅓ) at (cx, 17) -> CW kick [-1,-1] -> (cx-1, 18)
      const row18Holes = [cx, cx + 1];
      const extraHole = cx <= 4 ? 9 : 0;
      if (!row18Holes.includes(extraHole) && extraHole !== cx - 1 && extraHole !== cx + 2) {
        row18Holes.push(extraHole);
      }
      const buildGrid = () =>
        makeGrid([
          makeRealisticRow(row18Holes, seed + 1),
          makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
        ]);
      return {
        uid,
        category,
        badge: 'MINI · 필드 ↻',
        title: '필드 계단 T-Spin Mini (↻)',
        subtitle: '중앙 계단 옆에 세로(ㅓ)로 내린 뒤 시계 꺾기! (B2B 유지)',
        goalLabel: 'FIELD T-SPIN MINI',
        buildGrid,
        queue: ['T', 'I', 'O', 'L', 'J', 'S'],
        getTargetCells: () => [
          { x: cx, y: 18 },
          { x: cx - 1, y: 19 },
          { x: cx, y: 19 },
          { x: cx + 1, y: 19 },
        ],
        getLivePrompt: (engine) => guideFieldStepTSpinMini(engine, cx, 'left'),
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && (lastClear.isTSpinMini || lastClear.isTSpin) && lastClear.lines >= 1),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 1 &&
            !(lastClear && (lastClear.isTSpinMini || lastClear.isTSpin) && lastClear.lines >= 1)),
      };
    }

    if (!mirror) {
      // Left wall: T (rot 1 ㅏ) at x=-1, y=17 -> CCW (1->0 kick #2 [+1,-1]) -> rot 0 at (0, 18)
      const buildGrid = () =>
        makeGrid([
          makeRealisticRow([0, 1, 5, 6, 7, 8, 9], seed + 1),
          makeRealisticRow([0, 1, 2], seed + 2),
        ]);
      return {
        uid,
        category,
        badge: 'MINI · 왼쪽 벽',
        title: '벽 T-Spin Mini (왼쪽 벽 ↺)',
        subtitle: '왼쪽 벽에 세로 밀착 후 반시계 회전! (B2B 유지)',
        goalLabel: 'T-SPIN MINI',
        buildGrid,
        queue: ['T', 'I', 'O', 'L', 'J', 'S'],
        getTargetCells: () => [
          { x: 1, y: 18 },
          { x: 0, y: 19 },
          { x: 1, y: 19 },
          { x: 2, y: 19 },
        ],
        getLivePrompt: (engine) => guideWallTSpinMini(engine, 'left'),
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && (lastClear.isTSpinMini || lastClear.isTSpin) && lastClear.lines >= 1),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 1 &&
            !(lastClear && (lastClear.isTSpinMini || lastClear.isTSpin) && lastClear.lines >= 1)),
      };
    }

    // Right wall: T (rot 3 ㅓ) at x=8, y=17 -> CW (3->0 kick #2 [-1,-1]) -> rot 0 at (7, 18)
    const buildGrid = () =>
      makeGrid([
        makeRealisticRow([0, 1, 2, 3, 4, 8, 9], seed + 1),
        makeRealisticRow([7, 8, 9], seed + 2),
      ]);
    return {
      uid,
      category,
      badge: 'MINI · 오른쪽 벽',
      title: '벽 T-Spin Mini (오른쪽 벽 ↻)',
      subtitle: '오른쪽 벽에 세로 밀착 후 시계 회전! (B2B 유지)',
      goalLabel: 'T-SPIN MINI',
      buildGrid,
      queue: ['T', 'I', 'O', 'L', 'J', 'S'],
      getTargetCells: () => [
        { x: 8, y: 18 },
        { x: 7, y: 19 },
        { x: 8, y: 19 },
        { x: 9, y: 19 },
      ],
      getLivePrompt: (engine) => guideWallTSpinMini(engine, 'right'),
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && (lastClear.isTSpinMini || lastClear.isTSpin) && lastClear.lines >= 1),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 1 &&
          !(lastClear && (lastClear.isTSpinMini || lastClear.isTSpin) && lastClear.lines >= 1)),
    };
  }

  // 9. Back-to-Back 2-Tier T-Spin Chain (9 Attack!)
  if (category === 'b2b-chain') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      // Tier 1: cx1 (CW ↻), Tier 2: cx2 = cx1 + 2 (CCW ↺)
      const cx1 = forcedVariant?.cx ?? pickRandom([3, 4]);
      const cx2 = cx1 + 2;
      const buildGrid = () =>
        makeGrid([
          makeRealisticRow([cx1, cx1 + 1, cx1 + 2], seed + 1),
          makeRealisticRow([cx1 - 1, cx1, cx1 + 1], seed + 2),
          makeRealisticRow([cx1], seed + 3),
          makeRealisticRow([cx2 - 1, cx2, cx2 + 1], seed + 4),
          makeRealisticRow([cx2], seed + 5),
        ]);
      return {
        uid,
        category,
        badge: '연속 B2B · 9줄',
        title: '연속 T-Spin (↻ → ↺)',
        subtitle: '1차 시계 TSD(4줄) → 바로 2차 반시계 B2B(5줄)!',
        goalLabel: 'B2B TSD × 2',
        buildGrid,
        queue: ['T', 'T', 'I', 'O', 'L', 'J'],
        getTargetCells: (engine) =>
          engine.tSpins === 0 ? getTsdTargetCells(cx1, 17) : getTsdTargetCells(cx2, 19),
        getLivePrompt: (engine) =>
          engine.tSpins === 0
            ? guideTSpinDouble(engine, cx1, 17, 'cw', '1차 ↻')
            : guideTSpinDouble(engine, cx2, 19, 'ccw', '2차 ↺ B2B'),
        checkComplete: (engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced === 1 && engine.tSpins === 0) ||
          (engine.piecesPlaced >= 2 &&
            !(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2)),
      };
    }

    // Tier 1: cx1 (CCW ↺), Tier 2: cx2 = cx1 - 2 (CW ↻)
    const cx1 = forcedVariant?.cx ?? pickRandom([5, 6]);
    const cx2 = cx1 - 2;
    const buildGrid = () =>
      makeGrid([
        makeRealisticRow([cx1 - 2, cx1 - 1, cx1], seed + 1),
        makeRealisticRow([cx1 - 1, cx1, cx1 + 1], seed + 2),
        makeRealisticRow([cx1], seed + 3),
        makeRealisticRow([cx2 - 1, cx2, cx2 + 1], seed + 4),
        makeRealisticRow([cx2], seed + 5),
      ]);
    return {
      uid,
      category,
      badge: '연속 B2B · 9줄',
      title: '연속 T-Spin (↺ → ↻)',
      subtitle: '1차 반시계 TSD(4줄) → 바로 2차 시계 B2B(5줄)!',
      goalLabel: 'B2B TSD × 2',
      buildGrid,
      queue: ['T', 'T', 'I', 'O', 'L', 'J'],
      getTargetCells: (engine) =>
        engine.tSpins === 0 ? getTsdTargetCells(cx1, 17) : getTsdTargetCells(cx2, 19),
      getLivePrompt: (engine) =>
        engine.tSpins === 0
          ? guideTSpinDouble(engine, cx1, 17, 'ccw', '1차 ↺')
          : guideTSpinDouble(engine, cx2, 19, 'cw', '2차 ↻ B2B'),
      checkComplete: (engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced === 1 && engine.tSpins === 0) ||
        (engine.piecesPlaced >= 2 &&
          !(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2)),
    };
  }

  // 10. Hold T Away -> Build Roof -> Swap Back TSD (Real-Match Hold Sequencing!)
  if (category === 'hold-setup-tsd') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      const cx = forcedVariant?.cx ?? pickRandom([4, 5, 6]);
      const zMinCol = cx - 3;
      const topHoles = [cx - 2, cx - 1, cx, cx + 1];
      if (cx + 2 < COLS) topHoles.push(cx + 2);
      const buildGrid = () =>
        makeGrid([
          makeRealisticRow(topHoles, seed + 1),
          makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
          makeRealisticRow([cx], seed + 3),
        ]);
      return {
        uid,
        category,
        badge: '응용 · HOLD+지붕',
        title: 'Hold 보관 → Z 지붕 → TSD',
        subtitle: '먼저 나온 T를 Hold에 보관하고 Z로 지붕 덮은 뒤 TSD!',
        goalLabel: 'HOLD SETUP TSD',
        buildGrid,
        queue: ['T', 'O', 'I', 'L', 'J', 'S'],
        holdPiece: 'Z',
        getTargetCells: (engine) =>
          engine.piecesPlaced === 0
            ? [
                { x: zMinCol, y: 16 },
                { x: zMinCol + 1, y: 16 },
                { x: zMinCol + 1, y: 17 },
                { x: zMinCol + 2, y: 17 },
              ]
            : getTsdTargetCells(cx, 19),
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (engine.piecesPlaced === 0) {
            if (p?.type !== 'Z' && engine.canHold) {
              return {
                action: 'hold',
                symbol: '↑',
                title: '[1/3] T를 Hold에 맡기고 Z 꺼내기!',
                pcCue: 'Shift 또는 C 키',
                mobileCue: '위로 스와이프 ↑',
                accent: 'gold',
                highlightHold: true,
              };
            }
            if (p?.type === 'Z') {
              return guideSetupPlacement(
                p,
                [0, 2],
                zMinCol,
                'Z를 가로로 맞추기!',
                '[2/3] Z로 왼쪽 지붕 씌우기!'
              );
            }
          }
          if (p && p.type !== 'T' && engine.canHold) {
            return {
              action: 'hold',
              symbol: '↑',
              title: '[3/3] Hold에서 T 꺼내기!',
              pcCue: 'Shift 또는 C 키',
              mobileCue: '위로 스와이프 ↑',
              accent: 'gold',
              highlightHold: true,
            };
          }
          return guideTSpinDouble(engine, cx, 19, 'cw', '3/3');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
      };
    }

    const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5]);
    const sMinCol = cx + 1;
    const topHoles = [cx - 1, cx, cx + 1, cx + 2];
    if (cx - 2 >= 0) topHoles.push(cx - 2);
    const buildGrid = () =>
      makeGrid([
        makeRealisticRow(topHoles, seed + 1),
        makeRealisticRow([cx - 1, cx, cx + 1], seed + 2),
        makeRealisticRow([cx], seed + 3),
      ]);
    return {
      uid,
      category,
      badge: '응용 · HOLD+지붕',
      title: 'Hold 보관 → S 지붕 → TSD',
      subtitle: '먼저 나온 T를 Hold에 보관하고 S로 지붕 덮은 뒤 반시계 TSD!',
      goalLabel: 'HOLD SETUP TSD',
      buildGrid,
      queue: ['T', 'O', 'I', 'L', 'J', 'Z'],
      holdPiece: 'S',
      getTargetCells: (engine) =>
        engine.piecesPlaced === 0
          ? [
              { x: sMinCol + 1, y: 16 },
              { x: sMinCol + 2, y: 16 },
              { x: sMinCol, y: 17 },
              { x: sMinCol + 1, y: 17 },
            ]
          : getTsdTargetCells(cx, 19),
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (engine.piecesPlaced === 0) {
          if (p?.type !== 'S' && engine.canHold) {
            return {
              action: 'hold',
              symbol: '↑',
              title: '[1/3] T를 Hold에 맡기고 S 꺼내기!',
              pcCue: 'Shift 또는 C 키',
              mobileCue: '위로 스와이프 ↑',
              accent: 'gold',
              highlightHold: true,
            };
          }
          if (p?.type === 'S') {
            return guideSetupPlacement(
              p,
              [0, 2],
              sMinCol,
              'S를 가로로 맞추기!',
              '[2/3] S로 오른쪽 지붕 씌우기!'
            );
          }
        }
        if (p && p.type !== 'T' && engine.canHold) {
          return {
            action: 'hold',
            symbol: '↑',
            title: '[3/3] Hold에서 T 꺼내기!',
            pcCue: 'Shift 또는 C 키',
            mobileCue: '위로 스와이프 ↑',
            accent: 'gold',
            highlightHold: true,
          };
        }
        return guideTSpinDouble(engine, cx, 19, 'ccw', '3/3');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 11. Clear Blocking Skim Row with I -> Uncover TSD! (2-piece)
  if (category === 'clear-then-tsd') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      const cx = forcedVariant?.cx ?? pickRandom([4, 5]);
      const iMinCol = cx - 1;
      const buildGrid = () =>
        makeGrid([
          makeRealisticRow([cx - 1, cx, cx + 1, cx + 2], seed + 1),
          makeRealisticRow([cx, cx + 1, cx + 2], seed + 2),
          makeRealisticRow([cx - 1, cx, cx + 1], seed + 3),
          makeRealisticRow([cx], seed + 4),
        ]);
      return {
        uid,
        category,
        badge: '응용 · 정리→TSD',
        title: '방해줄 정리 → 시계 TSD',
        subtitle: 'I 블록으로 위 방해줄을 지워 입구를 연 뒤 TSD!',
        goalLabel: 'SKIM + TSD',
        buildGrid,
        queue: ['I', 'T', 'O', 'L', 'J', 'S'],
        getTargetCells: (engine) =>
          engine.currentPiece?.type === 'I'
            ? [
                { x: iMinCol, y: 16 },
                { x: iMinCol + 1, y: 16 },
                { x: iMinCol + 2, y: 16 },
                { x: iMinCol + 3, y: 16 },
              ]
            : getTsdTargetCells(cx, 19),
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'I') {
            return guideSetupPlacement(
              p,
              [0, 2],
              iMinCol,
              'I를 가로로 맞추기!',
              '[1/2] I로 방해 1줄 정리!'
            );
          }
          return guideTSpinDouble(engine, cx, 19, 'cw', '2/2');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
      };
    }

    const cx = forcedVariant?.cx ?? pickRandom([4, 5]);
    const iMinCol = cx - 2;
    const buildGrid = () =>
      makeGrid([
        makeRealisticRow([cx - 2, cx - 1, cx, cx + 1], seed + 1),
        makeRealisticRow([cx - 2, cx - 1, cx], seed + 2),
        makeRealisticRow([cx - 1, cx, cx + 1], seed + 3),
        makeRealisticRow([cx], seed + 4),
      ]);
    return {
      uid,
      category,
      badge: '응용 · 정리→TSD',
      title: '방해줄 정리 → 반시계 TSD',
      subtitle: 'I 블록으로 위 방해줄을 지워 입구를 연 뒤 반시계 TSD!',
      goalLabel: 'SKIM + TSD',
      buildGrid,
      queue: ['I', 'T', 'O', 'L', 'J', 'S'],
      getTargetCells: (engine) =>
        engine.currentPiece?.type === 'I'
          ? [
              { x: iMinCol, y: 16 },
              { x: iMinCol + 1, y: 16 },
              { x: iMinCol + 2, y: 16 },
              { x: iMinCol + 3, y: 16 },
            ]
          : getTsdTargetCells(cx, 19),
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'I') {
          return guideSetupPlacement(
            p,
            [0, 2],
            iMinCol,
            'I를 가로로 맞추기!',
            '[1/2] I로 방해 1줄 정리!'
          );
        }
        return guideTSpinDouble(engine, cx, 19, 'ccw', '2/2');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 12. Build TST Overhang with O -> 6-Attack T-Spin Triple! (Pro 2-piece!)
  if (category === 'setup-tst') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      const cx = forcedVariant?.cx ?? pickRandom([4, 5, 6]);
      const oMinCol = cx - 1;
      const row15Holes: number[] = [];
      for (let x = cx - 1; x < COLS; x++) row15Holes.push(x);
      const row16Holes: number[] = [];
      for (let x = cx; x < COLS; x++) row16Holes.push(x);
      const buildGrid = () =>
        makeGrid([
          makeRealisticRow(row15Holes, seed + 1),
          makeRealisticRow(row16Holes, seed + 2),
          makeRealisticRow([cx], seed + 3),
          makeRealisticRow([cx, cx + 1], seed + 4),
          makeRealisticRow([cx], seed + 5),
        ]);
      return {
        uid,
        category,
        badge: '고급 · 지붕→TST',
        title: 'O 지붕 제작 → TST (6줄 ↻)',
        subtitle: 'O로 TST 지붕을 직접 씌운 뒤 시계 워프 킥 6줄 폭딜!',
        goalLabel: 'SETUP + TST',
        buildGrid,
        queue: ['O', 'T', 'I', 'L', 'J', 'S'],
        getTargetCells: (engine) =>
          engine.currentPiece?.type === 'O'
            ? [
                { x: oMinCol, y: 14 },
                { x: oMinCol + 1, y: 14 },
                { x: oMinCol, y: 15 },
                { x: oMinCol + 1, y: 15 },
              ]
            : getTstTargetCells(cx, 'cw'),
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'O') {
            return guideSetupPlacement(
              p,
              [0, 1, 2, 3],
              oMinCol,
              'O 이동',
              '[1/2] O로 TST 지붕 씌우기!'
            );
          }
          return guideTSpinTriple(engine, cx, 'cw');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 3)),
      };
    }

    const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5]);
    const oMinCol = cx;
    const row15Holes: number[] = [];
    for (let x = 0; x <= cx + 1; x++) row15Holes.push(x);
    const row16Holes: number[] = [];
    for (let x = 0; x <= cx; x++) row16Holes.push(x);
    const buildGrid = () =>
      makeGrid([
        makeRealisticRow(row15Holes, seed + 1),
        makeRealisticRow(row16Holes, seed + 2),
        makeRealisticRow([cx], seed + 3),
        makeRealisticRow([cx - 1, cx], seed + 4),
        makeRealisticRow([cx], seed + 5),
      ]);
    return {
      uid,
      category,
      badge: '고급 · 지붕→TST',
      title: 'O 지붕 제작 → TST (6줄 ↺)',
      subtitle: 'O로 TST 지붕을 직접 씌운 뒤 반시계 워프 킥 6줄 폭딜!',
      goalLabel: 'SETUP + TST',
      buildGrid,
      queue: ['O', 'T', 'I', 'L', 'J', 'S'],
      getTargetCells: (engine) =>
        engine.currentPiece?.type === 'O'
          ? [
              { x: oMinCol, y: 14 },
              { x: oMinCol + 1, y: 14 },
              { x: oMinCol, y: 15 },
              { x: oMinCol + 1, y: 15 },
            ]
          : getTstTargetCells(cx, 'ccw'),
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'O') {
          return guideSetupPlacement(
            p,
            [0, 1, 2, 3],
            oMinCol,
            'O 이동',
            '[1/2] O로 TST 지붕 씌우기!'
          );
        }
        return guideTSpinTriple(engine, cx, 'ccw');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 2 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 3)),
    };
  }

  // 13. 3-Piece Real Opening Build -> TSD (TKI-3 Left / Right Mirror!)
  if (category === 'opening-tsd') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      return {
        uid,
        category,
        badge: '고급 · 3수 TKI-3',
        title: 'TKI-3 3수 빌드 → TSD (↻)',
        subtitle: 'S(지붕) → J(벽기둥) → T(시계 TSD) 3수 완성!',
        goalLabel: 'TKI-3 FINISH',
        buildGrid: () =>
          makeGrid([
            '.......Z..',
            '......ZZ..',
            '......ZLOO',
            'IIII.LLLOO',
          ]),
        queue: ['S', 'J', 'T', 'I', 'O', 'L'],
        getTargetCells: (engine) => {
          if (engine.currentPiece?.type === 'S') {
            return [
              { x: 2, y: 17 },
              { x: 3, y: 17 },
              { x: 1, y: 18 },
              { x: 2, y: 18 },
            ];
          }
          if (engine.currentPiece?.type === 'J') {
            return [
              { x: 0, y: 16 },
              { x: 1, y: 16 },
              { x: 0, y: 17 },
              { x: 0, y: 18 },
            ];
          }
          return getTsdTargetCells(4, 19);
        },
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'S') {
            return guideSetupPlacement(
              p,
              [0, 2],
              1,
              '[1/3] S를 가로로 맞추기!',
              '[1/3] S로 T-Spin 지붕 덮기!'
            );
          }
          if (p?.type === 'J') {
            return guideSetupPlacement(
              p,
              [1],
              0,
              '[2/3] J를 세로(┌)로 1번 회전!',
              '[2/3] 왼쪽 벽에 J 기둥 세우기!'
            );
          }
          return guideTSpinDouble(engine, 4, 19, 'cw', '3/3 TSD');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 3 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
      };
    }

    // Mirror TKI-3 (Z -> L -> T CCW)
    return {
      uid,
      category,
      badge: '고급 · 3수 TKI-3',
      title: 'TKI-3 3수 빌드 → TSD (↺)',
      subtitle: 'Z(지붕) → L(벽기둥) → T(반시계 TSD) 3수 완성!',
      goalLabel: 'TKI-3 FINISH',
      buildGrid: () =>
        makeGrid([
          '..S.......',
          '..SS......',
          'OOJS......',
          'OOJJJ.IIII',
        ]),
      queue: ['Z', 'L', 'T', 'I', 'O', 'J'],
      getTargetCells: (engine) => {
        if (engine.currentPiece?.type === 'Z') {
          return [
            { x: 6, y: 17 },
            { x: 7, y: 17 },
            { x: 7, y: 18 },
            { x: 8, y: 18 },
          ];
        }
        if (engine.currentPiece?.type === 'L') {
          return [
            { x: 8, y: 16 },
            { x: 9, y: 16 },
            { x: 9, y: 17 },
            { x: 9, y: 18 },
          ];
        }
        return getTsdTargetCells(5, 19);
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'Z') {
          return guideSetupPlacement(
            p,
            [0, 2],
            6,
            '[1/3] Z를 가로로 맞추기!',
            '[1/3] Z로 오른쪽 지붕 덮기!'
          );
        }
        if (p?.type === 'L') {
          return guideSetupPlacement(
            p,
            [3],
            8,
            '[2/3] L을 세로(┐)로 반시계 회전!',
            '[2/3] 오른쪽 벽에 L 기둥 세우기!',
            true
          );
        }
        return guideTSpinDouble(engine, 5, 19, 'ccw', '3/3 TSD');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 3 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 16. 3-Piece DT Cannon Finish: 1st TSD (+4) -> Z/S Roof -> 2nd B2B TST (+7) = 11 Attack!
  if (category === 'dt-cannon') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      return {
        uid,
        category,
        badge: '3수 · DT캐논 ↻',
        title: 'DT 캐논 3수 (TSD→Z→TST 11줄!)',
        subtitle: '1차 TSD(4줄) → Z로 TST 지붕 → 2차 B2B TST(7줄) 폭격!',
        goalLabel: 'DT CANNON (11 ATK)',
        buildGrid: () =>
          makeGrid([
            '...G......',
            'GGGG......',
            'GGG...GGGG',
            'GGGG.GGGGG',
            'GGGGG.GGGG',
            'GGGGG..GGG',
            'GGGGG.GGGG',
          ]),
        queue: ['T', 'Z', 'T', 'I', 'O', 'L'],
        getTargetCells: (engine) => {
          if (engine.piecesPlaced === 0) return getTsdTargetCells(4, 16);
          if (engine.currentPiece?.type === 'Z') {
            return [
              { x: 3, y: 14 },
              { x: 4, y: 14 },
              { x: 4, y: 15 },
              { x: 5, y: 15 },
            ];
          }
          return getTstTargetCells(5, 'cw');
        },
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (engine.piecesPlaced === 0) {
            return guideTSpinDouble(engine, 4, 16, 'cw', '1/3 TSD');
          }
          if (p?.type === 'Z') {
            return guideSetupPlacement(
              p,
              [0, 2],
              3,
              '[2/3] Z를 가로로 맞추기!',
              '[2/3] Z로 TST 지붕 씌우기!'
            );
          }
          return guideTSpinTriple(engine, 5, 'cw');
        },
        checkComplete: (engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3 && engine.tSpins >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced === 1 && engine.tSpins === 0) ||
          (engine.piecesPlaced >= 3 &&
            !(lastClear && lastClear.isTSpin && lastClear.lines >= 3 && engine.tSpins >= 2)),
      };
    }

    // Mirror DT Cannon: 1st TSD (CCW at cx=5) -> S Roof -> 2nd B2B TST (CCW at cx=4)
    return {
      uid,
      category,
      badge: '3수 · DT캐논 ↺',
      title: 'DT 캐논 3수 (TSD→S→TST 11줄!)',
      subtitle: '1차 반시계 TSD(4줄) → S로 TST 지붕 → 2차 B2B TST(7줄)!',
      goalLabel: 'DT CANNON (11 ATK)',
      buildGrid: () =>
        makeGrid([
          '......G...',
          '......GGGG',
          'GGGG...GGG',
          'GGGGG.GGGG',
          'GGGG.GGGGG',
          'GGG..GGGGG',
          'GGGG.GGGGG',
        ]),
      queue: ['T', 'S', 'T', 'I', 'O', 'J'],
      getTargetCells: (engine) => {
        if (engine.piecesPlaced === 0) return getTsdTargetCells(5, 16);
        if (engine.currentPiece?.type === 'S') {
          return [
            { x: 5, y: 14 },
            { x: 6, y: 14 },
            { x: 4, y: 15 },
            { x: 5, y: 15 },
          ];
        }
        return getTstTargetCells(4, 'ccw');
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (engine.piecesPlaced === 0) {
          return guideTSpinDouble(engine, 5, 16, 'ccw', '1/3 TSD');
        }
        if (p?.type === 'S') {
          return guideSetupPlacement(
            p,
            [0, 2],
            4,
            '[2/3] S를 가로로 맞추기!',
            '[2/3] S로 TST 지붕 씌우기!'
          );
        }
        return guideTSpinTriple(engine, 4, 'ccw');
      },
      checkComplete: (engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3 && engine.tSpins >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced === 1 && engine.tSpins === 0) ||
        (engine.piecesPlaced >= 3 &&
          !(lastClear && lastClear.isTSpin && lastClear.lines >= 3 && engine.tSpins >= 2)),
    };
  }

  // 17. 3-Piece STSD Roof Build -> Double B2B T-Spin Chain (9 Attack!)
  if (category === 'stsd-build') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      return {
        uid,
        category,
        badge: '3수 · 2단 지붕',
        title: 'Z 지붕 제작 → 연속 2단 B2B TSD',
        subtitle: 'Z로 1차 지붕을 덮고 → TSD(↻) → 바로 2차 B2B TSD(↺)!',
        goalLabel: '3-STEP B2B × 2',
        buildGrid: () =>
          makeGrid([
            makeRealisticRow([2, 3, 4, 5, 6], seed + 1),
            makeRealisticRow([3, 4, 5], seed + 2),
            makeRealisticRow([4], seed + 3),
            makeRealisticRow([5, 6, 7], seed + 4),
            makeRealisticRow([6], seed + 5),
          ]),
        queue: ['Z', 'T', 'T', 'I', 'O', 'L'],
        getTargetCells: (engine) => {
          if (engine.currentPiece?.type === 'Z') {
            return [
              { x: 1, y: 14 },
              { x: 2, y: 14 },
              { x: 2, y: 15 },
              { x: 3, y: 15 },
            ];
          }
          return engine.tSpins === 0 ? getTsdTargetCells(4, 17) : getTsdTargetCells(6, 19);
        },
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'Z') {
            return guideSetupPlacement(
              p,
              [0, 2],
              1,
              '[1/3] Z를 가로로 맞추기!',
              '[1/3] Z로 1차 지붕 덮기!'
            );
          }
          return engine.tSpins === 0
            ? guideTSpinDouble(engine, 4, 17, 'cw', '2/3 ↻')
            : guideTSpinDouble(engine, 6, 19, 'ccw', '3/3 ↺ B2B');
        },
        checkComplete: (engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced === 2 && engine.tSpins === 0) ||
          (engine.piecesPlaced >= 3 &&
            !(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2)),
      };
    }

    return {
      uid,
      category,
      badge: '3수 · 2단 지붕',
      title: 'S 지붕 제작 → 연속 2단 B2B TSD',
      subtitle: 'S로 1차 지붕을 덮고 → TSD(↺) → 바로 2차 B2B TSD(↻)!',
      goalLabel: '3-STEP B2B × 2',
      buildGrid: () =>
        makeGrid([
          makeRealisticRow([3, 4, 5, 6, 7], seed + 1),
          makeRealisticRow([4, 5, 6], seed + 2),
          makeRealisticRow([5], seed + 3),
          makeRealisticRow([2, 3, 4], seed + 4),
          makeRealisticRow([3], seed + 5),
        ]),
      queue: ['S', 'T', 'T', 'I', 'O', 'J'],
      getTargetCells: (engine) => {
        if (engine.currentPiece?.type === 'S') {
          return [
            { x: 7, y: 14 },
            { x: 8, y: 14 },
            { x: 6, y: 15 },
            { x: 7, y: 15 },
          ];
        }
        return engine.tSpins === 0 ? getTsdTargetCells(5, 17) : getTsdTargetCells(3, 19);
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'S') {
          return guideSetupPlacement(
            p,
            [0, 2],
            6,
            '[1/3] S를 가로로 맞추기!',
            '[1/3] S로 1차 지붕 덮기!'
          );
        }
        return engine.tSpins === 0
          ? guideTSpinDouble(engine, 5, 17, 'ccw', '2/3 ↺')
          : guideTSpinDouble(engine, 3, 19, 'cw', '3/3 ↻ B2B');
      },
      checkComplete: (engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced === 2 && engine.tSpins === 0) ||
        (engine.piecesPlaced >= 3 &&
          !(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2)),
    };
  }

  // 18. 3-Piece Clear Skim Row + O Roof Donation -> TSD!
  if (category === 'double-clear-tsd') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      const cx = forcedVariant?.cx ?? pickRandom([4, 5]);
      const iMinCol = cx - 1;
      const oMinCol = cx - 2;
      return {
        uid,
        category,
        badge: '3수 · 정리+지붕',
        title: '방해줄 정리 → O 지붕 → TSD (↻)',
        subtitle: 'I로 방해 1줄 정리 → O로 지붕 덮기 → 시계 TSD 3수!',
        goalLabel: 'SKIM + ROOF + TSD',
        buildGrid: () =>
          makeGrid([
            makeRealisticRow([cx - 1, cx, cx + 1, cx + 2], seed + 1),
            makeRealisticRow([cx - 2, cx - 1, cx, cx + 1], seed + 2),
            makeRealisticRow([cx - 1, cx, cx + 1], seed + 3),
            makeRealisticRow([cx], seed + 4),
          ]),
        queue: ['I', 'O', 'T', 'L', 'J', 'S'],
        getTargetCells: (engine) => {
          if (engine.currentPiece?.type === 'I') {
            return [
              { x: iMinCol, y: 16 },
              { x: iMinCol + 1, y: 16 },
              { x: iMinCol + 2, y: 16 },
              { x: iMinCol + 3, y: 16 },
            ];
          }
          if (engine.currentPiece?.type === 'O') {
            return [
              { x: oMinCol, y: 16 },
              { x: oMinCol + 1, y: 16 },
              { x: oMinCol, y: 17 },
              { x: oMinCol + 1, y: 17 },
            ];
          }
          return getTsdTargetCells(cx, 19);
        },
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'I') {
            return guideSetupPlacement(
              p,
              [0, 2],
              iMinCol,
              '[1/3] I를 가로로!',
              '[1/3] I로 방해 1줄 정리!'
            );
          }
          if (p?.type === 'O') {
            return guideSetupPlacement(
              p,
              [0, 1, 2, 3],
              oMinCol,
              '[2/3] O 이동',
              '[2/3] O로 왼쪽 지붕 덮기!'
            );
          }
          return guideTSpinDouble(engine, cx, 19, 'cw', '3/3 TSD');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 3 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
      };
    }

    const cx = forcedVariant?.cx ?? pickRandom([4, 5]);
    const iMinCol = cx - 2;
    const oMinCol = cx + 1;
    return {
      uid,
      category,
      badge: '3수 · 정리+지붕',
      title: '방해줄 정리 → O 지붕 → TSD (↺)',
      subtitle: 'I로 방해 1줄 정리 → O로 오른쪽 지붕 → 반시계 TSD 3수!',
      goalLabel: 'SKIM + ROOF + TSD',
      buildGrid: () =>
        makeGrid([
          makeRealisticRow([cx - 2, cx - 1, cx, cx + 1], seed + 1),
          makeRealisticRow([cx - 1, cx, cx + 1, cx + 2], seed + 2),
          makeRealisticRow([cx - 1, cx, cx + 1], seed + 3),
          makeRealisticRow([cx], seed + 4),
        ]),
      queue: ['I', 'O', 'T', 'L', 'J', 'S'],
      getTargetCells: (engine) => {
        if (engine.currentPiece?.type === 'I') {
          return [
            { x: iMinCol, y: 16 },
            { x: iMinCol + 1, y: 16 },
            { x: iMinCol + 2, y: 16 },
            { x: iMinCol + 3, y: 16 },
          ];
        }
        if (engine.currentPiece?.type === 'O') {
          return [
            { x: oMinCol, y: 16 },
            { x: oMinCol + 1, y: 16 },
            { x: oMinCol, y: 17 },
            { x: oMinCol + 1, y: 17 },
          ];
        }
        return getTsdTargetCells(cx, 19);
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'I') {
          return guideSetupPlacement(
            p,
            [0, 2],
            iMinCol,
            '[1/3] I를 가로로!',
            '[1/3] I로 방해 1줄 정리!'
          );
        }
        if (p?.type === 'O') {
          return guideSetupPlacement(
            p,
            [0, 1, 2, 3],
            oMinCol,
            '[2/3] O 이동',
            '[2/3] O로 오른쪽 지붕 덮기!'
          );
        }
        return guideTSpinDouble(engine, cx, 19, 'ccw', '3/3 TSD');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 3 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 19. 4-Piece Half-Board Build -> TSD! (Bridge between 3-step and Full 7-Bag!)
  if (category === 'mid-4piece-build') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      return {
        uid,
        category,
        badge: '4수 · 하프빌드 ↻',
        title: '4수 하프 보드 빌드 → TSD (↻)',
        subtitle: '빈 왼쪽 절반을 I→S→J 3수로 직접 쌓고 TSD 완성!',
        goalLabel: '4-STEP BUILD TSD',
        buildGrid: () =>
          makeGrid([
            '.......Z..',
            '......ZZ..',
            '......ZLOO',
            '.....LLLOO',
          ]),
        queue: ['I', 'S', 'J', 'T', 'O', 'L'],
        getTargetCells: (engine) => {
          if (engine.currentPiece?.type === 'I') {
            return [
              { x: 0, y: 19 },
              { x: 1, y: 19 },
              { x: 2, y: 19 },
              { x: 3, y: 19 },
            ];
          }
          if (engine.currentPiece?.type === 'S') {
            return [
              { x: 2, y: 17 },
              { x: 3, y: 17 },
              { x: 1, y: 18 },
              { x: 2, y: 18 },
            ];
          }
          if (engine.currentPiece?.type === 'J') {
            return [
              { x: 0, y: 16 },
              { x: 1, y: 16 },
              { x: 0, y: 17 },
              { x: 0, y: 18 },
            ];
          }
          return getTsdTargetCells(4, 19);
        },
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'I') {
            return guideSetupPlacement(
              p,
              [0, 2],
              0,
              '[1/4] I를 가로로!',
              '[1/4] 왼쪽 바닥에 I 깔기!'
            );
          }
          if (p?.type === 'S') {
            return guideSetupPlacement(
              p,
              [0, 2],
              1,
              '[2/4] S를 가로로!',
              '[2/4] S로 T-Spin 지붕 덮기!'
            );
          }
          if (p?.type === 'J') {
            return guideSetupPlacement(
              p,
              [1],
              0,
              '[3/4] J를 세로(┌)로 회전!',
              '[3/4] 왼쪽 벽에 J 기둥 세우기!'
            );
          }
          return guideTSpinDouble(engine, 4, 19, 'cw', '4/4 TSD');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 4 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
      };
    }

    return {
      uid,
      category,
      badge: '4수 · 하프빌드 ↺',
      title: '4수 하프 보드 빌드 → TSD (↺)',
      subtitle: '빈 오른쪽 절반을 I→Z→L 3수로 직접 쌓고 반시계 TSD!',
      goalLabel: '4-STEP BUILD TSD',
      buildGrid: () =>
        makeGrid([
          '..S.......',
          '..SS......',
          'OOJS......',
          'OOJJJ.....',
        ]),
      queue: ['I', 'Z', 'L', 'T', 'O', 'J'],
      getTargetCells: (engine) => {
        if (engine.currentPiece?.type === 'I') {
          return [
            { x: 6, y: 19 },
            { x: 7, y: 19 },
            { x: 8, y: 19 },
            { x: 9, y: 19 },
          ];
        }
        if (engine.currentPiece?.type === 'Z') {
          return [
            { x: 6, y: 17 },
            { x: 7, y: 17 },
            { x: 7, y: 18 },
            { x: 8, y: 18 },
          ];
        }
        if (engine.currentPiece?.type === 'L') {
          return [
            { x: 8, y: 16 },
            { x: 9, y: 16 },
            { x: 9, y: 17 },
            { x: 9, y: 18 },
          ];
        }
        return getTsdTargetCells(5, 19);
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'I') {
          return guideSetupPlacement(
            p,
            [0, 2],
            6,
            '[1/4] I를 가로로!',
            '[1/4] 오른쪽 바닥에 I 깔기!'
          );
        }
        if (p?.type === 'Z') {
          return guideSetupPlacement(
            p,
            [0, 2],
            6,
            '[2/4] Z를 가로로!',
            '[2/4] Z로 오른쪽 지붕 덮기!'
          );
        }
        if (p?.type === 'L') {
          return guideSetupPlacement(
            p,
            [3],
            8,
            '[3/4] L을 세로(┐)로 반시계 회전!',
            '[3/4] 오른쪽 벽에 L 기둥 세우기!',
            true
          );
        }
        return guideTSpinDouble(engine, 5, 19, 'ccw', '4/4 TSD');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 4 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 20. 3-Piece + Hold: Swap T for Z/S Roof -> Double B2B TSD Chain (9 Attack!)
  if (category === 'hold-b2b-tsd') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      return {
        uid,
        category,
        variantKey: 'hold-b2b-tsd-cw',
        badge: '3수 · 홀드 B2B ↻',
        title: '홀드로 지붕 먼저 → 2단 B2B TSD',
        subtitle: 'T가 먼저 나왔을 때! Hold로 Z를 꺼내 지붕 → 2연속 B2B TSD!',
        goalLabel: 'HOLD + B2B × 2',
        buildGrid: () =>
          makeGrid([
            makeRealisticRow([2, 3, 4, 5, 6], seed + 1),
            makeRealisticRow([3, 4, 5], seed + 2),
            makeRealisticRow([4], seed + 3),
            makeRealisticRow([5, 6, 7], seed + 4),
            makeRealisticRow([6], seed + 5),
          ]),
        queue: ['T', 'T', 'T', 'I', 'O', 'L'],
        holdPiece: 'Z',
        getTargetCells: (engine) => {
          if (engine.currentPiece?.type === 'Z') {
            return [
              { x: 1, y: 14 },
              { x: 2, y: 14 },
              { x: 2, y: 15 },
              { x: 3, y: 15 },
            ];
          }
          if (engine.piecesPlaced === 0) {
            return [
              { x: 1, y: 14 },
              { x: 2, y: 14 },
              { x: 2, y: 15 },
              { x: 3, y: 15 },
            ];
          }
          return engine.tSpins === 0 ? getTsdTargetCells(4, 17) : getTsdTargetCells(6, 19);
        },
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (engine.piecesPlaced === 0 && engine.holdPiece === 'Z') {
            return {
              action: 'hold',
              symbol: '⇄',
              title: '[1/4] Hold로 Z 지붕 먼저 꺼내기!',
              pcCue: 'Shift / C 키',
              mobileCue: '상단 HOLD 버튼 터치',
              accent: 'gold',
              highlightHold: true,
            };
          }
          if (p?.type === 'Z') {
            return guideSetupPlacement(
              p,
              [0, 2],
              1,
              '[2/4] Z를 가로로 맞추기!',
              '[2/4] Z로 1차 지붕 먼저 덮기!'
            );
          }
          return engine.tSpins === 0
            ? guideTSpinDouble(engine, 4, 17, 'cw', '3/4 ↻')
            : guideTSpinDouble(engine, 6, 19, 'ccw', '4/4 ↺ B2B');
        },
        checkComplete: (engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced === 2 && engine.tSpins === 0) ||
          (engine.piecesPlaced >= 3 &&
            !(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2)),
      };
    }

    return {
      uid,
      category,
      variantKey: 'hold-b2b-tsd-ccw',
      badge: '3수 · 홀드 B2B ↺',
      title: '홀드로 지붕 먼저 → 2단 B2B TSD',
      subtitle: 'T가 먼저 나왔을 때! Hold로 S를 꺼내 지붕 → 2연속 B2B TSD!',
      goalLabel: 'HOLD + B2B × 2',
      buildGrid: () =>
        makeGrid([
          makeRealisticRow([3, 4, 5, 6, 7], seed + 1),
          makeRealisticRow([4, 5, 6], seed + 2),
          makeRealisticRow([5], seed + 3),
          makeRealisticRow([2, 3, 4], seed + 4),
          makeRealisticRow([3], seed + 5),
        ]),
      queue: ['T', 'T', 'T', 'I', 'O', 'J'],
      holdPiece: 'S',
      getTargetCells: (engine) => {
        if (engine.currentPiece?.type === 'S' || engine.piecesPlaced === 0) {
          return [
            { x: 7, y: 14 },
            { x: 8, y: 14 },
            { x: 6, y: 15 },
            { x: 7, y: 15 },
          ];
        }
        return engine.tSpins === 0 ? getTsdTargetCells(5, 17) : getTsdTargetCells(3, 19);
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (engine.piecesPlaced === 0 && engine.holdPiece === 'S') {
          return {
            action: 'hold',
            symbol: '⇄',
            title: '[1/4] Hold로 S 지붕 먼저 꺼내기!',
            pcCue: 'Shift / C 키',
            mobileCue: '상단 HOLD 버튼 터치',
            accent: 'gold',
            highlightHold: true,
          };
        }
        if (p?.type === 'S') {
          return guideSetupPlacement(
            p,
            [0, 2],
            6,
            '[2/4] S를 가로로 맞추기!',
            '[2/4] S로 1차 지붕 먼저 덮기!'
          );
        }
        return engine.tSpins === 0
          ? guideTSpinDouble(engine, 5, 17, 'ccw', '3/4 ↺')
          : guideTSpinDouble(engine, 3, 19, 'cw', '4/4 ↻ B2B');
      },
      checkComplete: (engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced === 2 && engine.tSpins === 0) ||
        (engine.piecesPlaced >= 3 &&
          !(lastClear && lastClear.isTSpin && lastClear.isB2B && engine.tSpins >= 2)),
    };
  }

  // 21. 3-Piece TST Pillar + Overhang Build (O + S/Z -> TST 6-Line Attack!)
  if (category === 'triple-setup-tst') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      return {
        uid,
        category,
        variantKey: 'triple-setup-tst-cw',
        badge: '3수 · TST 빌드 ↻',
        title: 'O 기둥 + S 지붕 → 6줄 TST (↻)',
        subtitle: 'O로 벽을 채우고 S 오버행을 얹어 3수 만에 6줄 TST 폭딜!',
        goalLabel: 'O + S → TST (6 ATK)',
        buildGrid: () =>
          makeGrid([
            makeRealisticRow([3, 4, 5], seed + 1),
            makeRealisticRow([3, 4, 5, 6], seed + 2),
            makeRealisticRow([5], seed + 3),
          ]),
        queue: ['O', 'S', 'T', 'I', 'L', 'J'],
        getTargetCells: (engine) => {
          if (engine.currentPiece?.type === 'O') {
            return [
              { x: 3, y: 17 },
              { x: 4, y: 17 },
              { x: 3, y: 18 },
              { x: 4, y: 18 },
            ];
          }
          if (engine.currentPiece?.type === 'S') {
            return [
              { x: 4, y: 15 },
              { x: 5, y: 15 },
              { x: 3, y: 16 },
              { x: 4, y: 16 },
            ];
          }
          return getTstTargetCells(5, 'cw');
        },
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'O') {
            return guideSetupPlacement(
              p,
              [0, 1, 2, 3],
              3,
              '[1/3] O 이동',
              '[1/3] 빈 벽에 O 채워 기둥 세우기!'
            );
          }
          if (p?.type === 'S') {
            return guideSetupPlacement(
              p,
              [0, 2],
              3,
              '[2/3] S를 가로로 맞추기!',
              '[2/3] O 위에 S 올려 TST 지붕 완성!'
            );
          }
          return guideTSpinTriple(engine, 5, 'cw');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 3 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 3)),
      };
    }

    return {
      uid,
      category,
      variantKey: 'triple-setup-tst-ccw',
      badge: '3수 · TST 빌드 ↺',
      title: 'O 기둥 + Z 지붕 → 6줄 TST (↺)',
      subtitle: 'O로 벽을 채우고 Z 오버행을 얹어 3수 만에 6줄 반시계 TST!',
      goalLabel: 'O + Z → TST (6 ATK)',
      buildGrid: () =>
        makeGrid([
          makeRealisticRow([4, 5, 6], seed + 1),
          makeRealisticRow([3, 4, 5, 6], seed + 2),
          makeRealisticRow([4], seed + 3),
        ]),
      queue: ['O', 'Z', 'T', 'I', 'L', 'J'],
      getTargetCells: (engine) => {
        if (engine.currentPiece?.type === 'O') {
          return [
            { x: 5, y: 17 },
            { x: 6, y: 17 },
            { x: 5, y: 18 },
            { x: 6, y: 18 },
          ];
        }
        if (engine.currentPiece?.type === 'Z') {
          return [
            { x: 4, y: 15 },
            { x: 5, y: 15 },
            { x: 5, y: 16 },
            { x: 6, y: 16 },
          ];
        }
        return getTstTargetCells(4, 'ccw');
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'O') {
          return guideSetupPlacement(
            p,
            [0, 1, 2, 3],
            5,
            '[1/3] O 이동',
            '[1/3] 빈 벽에 O 채워 기둥 세우기!'
          );
        }
        if (p?.type === 'Z') {
          return guideSetupPlacement(
            p,
            [0, 2],
            4,
            '[2/3] Z를 가로로 맞추기!',
            '[2/3] O 위에 Z 올려 TST 지붕 완성!'
          );
        }
        return guideTSpinTriple(engine, 4, 'ccw');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 3 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 3)),
    };
  }

  // 22. 4-Piece Half-Board O-Roof Build -> TSD! (I -> J/L -> O Roof -> T)
  if (category === 'mid-4piece-oroof') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      return {
        uid,
        category,
        variantKey: 'mid-4piece-oroof-cw',
        badge: '4수 · O지붕 하프 ↻',
        title: '4수 O-지붕 하프 빌드 (↻)',
        subtitle: '빈 왼쪽 절반을 I→J→O(지붕) 3수로 쌓고 시계 TSD 완성!',
        goalLabel: '4-STEP O-ROOF TSD',
        buildGrid: () =>
          makeGrid([
            '.........Z',
            '........ZZ',
            '......SSZL',
            '.....SSLLL',
          ]),
        queue: ['I', 'J', 'O', 'T', 'S', 'Z'],
        getTargetCells: (engine) => {
          if (engine.currentPiece?.type === 'I') {
            return [
              { x: 0, y: 19 },
              { x: 1, y: 19 },
              { x: 2, y: 19 },
              { x: 3, y: 19 },
            ];
          }
          if (engine.currentPiece?.type === 'J') {
            return [
              { x: 0, y: 17 },
              { x: 0, y: 18 },
              { x: 1, y: 18 },
              { x: 2, y: 18 },
            ];
          }
          if (engine.currentPiece?.type === 'O') {
            return [
              { x: 2, y: 16 },
              { x: 3, y: 16 },
              { x: 2, y: 17 },
              { x: 3, y: 17 },
            ];
          }
          return getTsdTargetCells(4, 19);
        },
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'I') {
            return guideSetupPlacement(
              p,
              [0, 2],
              0,
              '[1/4] I를 가로로!',
              '[1/4] 왼쪽 바닥에 I 깔기!'
            );
          }
          if (p?.type === 'J') {
            return guideSetupPlacement(
              p,
              [0],
              0,
              '[2/4] J를 기본 모양으로!',
              '[2/4] I 위 왼쪽에 J 올리기!'
            );
          }
          if (p?.type === 'O') {
            return guideSetupPlacement(
              p,
              [0, 1, 2, 3],
              2,
              '[3/4] O 이동',
              '[3/4] J 끝에 O 걸쳐 지붕 완성!'
            );
          }
          return guideTSpinDouble(engine, 4, 19, 'cw', '4/4 TSD');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 4 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
      };
    }

    return {
      uid,
      category,
      variantKey: 'mid-4piece-oroof-ccw',
      badge: '4수 · O지붕 하프 ↺',
      title: '4수 O-지붕 하프 빌드 (↺)',
      subtitle: '빈 오른쪽 절반을 I→L→O(지붕) 3수로 쌓고 반시계 TSD 완성!',
      goalLabel: '4-STEP O-ROOF TSD',
      buildGrid: () =>
        makeGrid([
          'S.........',
          'SS........',
          'JSZZ......',
          'JJJZZ.....',
        ]),
      queue: ['I', 'L', 'O', 'T', 'Z', 'S'],
      getTargetCells: (engine) => {
        if (engine.currentPiece?.type === 'I') {
          return [
            { x: 6, y: 19 },
            { x: 7, y: 19 },
            { x: 8, y: 19 },
            { x: 9, y: 19 },
          ];
        }
        if (engine.currentPiece?.type === 'L') {
          return [
            { x: 9, y: 17 },
            { x: 7, y: 18 },
            { x: 8, y: 18 },
            { x: 9, y: 18 },
          ];
        }
        if (engine.currentPiece?.type === 'O') {
          return [
            { x: 6, y: 16 },
            { x: 7, y: 16 },
            { x: 6, y: 17 },
            { x: 7, y: 17 },
          ];
        }
        return getTsdTargetCells(5, 19);
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'I') {
          return guideSetupPlacement(
            p,
            [0, 2],
            6,
            '[1/4] I를 가로로!',
            '[1/4] 오른쪽 바닥에 I 깔기!'
          );
        }
        if (p?.type === 'L') {
          return guideSetupPlacement(
            p,
            [0],
            7,
            '[2/4] L을 기본 모양으로!',
            '[2/4] I 위 오른쪽에 L 올리기!'
          );
        }
        if (p?.type === 'O') {
          return guideSetupPlacement(
            p,
            [0, 1, 2, 3],
            6,
            '[3/4] O 이동',
            '[3/4] L 끝에 O 걸쳐 오른쪽 지붕!'
          );
        }
        return guideTSpinDouble(engine, 5, 19, 'ccw', '4/4 TSD');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 4 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 23. 4-Piece Half-Board MKO Build -> TSD! (I -> Z/S -> S/Z -> T)
  if (category === 'mid-4piece-mko') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      return {
        uid,
        category,
        variantKey: 'mid-4piece-mko-ccw',
        badge: '4수 · MKO 하프 ↺',
        title: '4수 MKO 하프 빌드 (좌홈 ↺)',
        subtitle: '빈 중앙을 I→Z(지붕)→S 3수로 채우고 반시계 TSD 완성!',
        goalLabel: '4-STEP MKO TSD',
        buildGrid: () =>
          makeGrid([
            'LL........',
            '.L........',
            'JL......OO',
            'JJJ.....OO',
          ]),
        queue: ['I', 'Z', 'S', 'T', 'O', 'J'],
        getTargetCells: (engine) => {
          if (engine.currentPiece?.type === 'I') {
            return [
              { x: 4, y: 19 },
              { x: 5, y: 19 },
              { x: 6, y: 19 },
              { x: 7, y: 19 },
            ];
          }
          if (engine.currentPiece?.type === 'Z') {
            return [
              { x: 4, y: 17 },
              { x: 5, y: 17 },
              { x: 5, y: 18 },
              { x: 6, y: 18 },
            ];
          }
          if (engine.currentPiece?.type === 'S') {
            return [
              { x: 6, y: 16 },
              { x: 6, y: 17 },
              { x: 7, y: 17 },
              { x: 7, y: 18 },
            ];
          }
          return getTsdTargetCells(3, 19);
        },
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'I') {
            return guideSetupPlacement(
              p,
              [0, 2],
              4,
              '[1/4] I를 가로로!',
              '[1/4] 1칸 비우고 중앙 바닥에 I!'
            );
          }
          if (p?.type === 'Z') {
            return guideSetupPlacement(
              p,
              [0, 2],
              4,
              '[2/4] Z를 가로로!',
              '[2/4] Z로 오른쪽 지붕 덮기!'
            );
          }
          if (p?.type === 'S') {
            return guideSetupPlacement(
              p,
              [1, 3],
              6,
              '[3/4] S를 세로로 회전!',
              '[3/4] O 옆 빈칸에 S 세우기!'
            );
          }
          return guideTSpinDouble(engine, 3, 19, 'ccw', '4/4 TSD');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 4 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
      };
    }

    return {
      uid,
      category,
      variantKey: 'mid-4piece-mko-cw',
      badge: '4수 · MKO 하프 ↻',
      title: '4수 MKO 하프 빌드 (우홈 ↻)',
      subtitle: '빈 중앙을 I→S(지붕)→Z 3수로 채우고 시계 TSD 완성!',
      goalLabel: '4-STEP MKO TSD',
      buildGrid: () =>
        makeGrid([
          '........JJ',
          '........J.',
          'OO......JL',
          'OO.....LLL',
        ]),
      queue: ['I', 'S', 'Z', 'T', 'O', 'L'],
      getTargetCells: (engine) => {
        if (engine.currentPiece?.type === 'I') {
          return [
            { x: 2, y: 19 },
            { x: 3, y: 19 },
            { x: 4, y: 19 },
            { x: 5, y: 19 },
          ];
        }
        if (engine.currentPiece?.type === 'S') {
          return [
            { x: 4, y: 17 },
            { x: 5, y: 17 },
            { x: 3, y: 18 },
            { x: 4, y: 18 },
          ];
        }
        if (engine.currentPiece?.type === 'Z') {
          return [
            { x: 3, y: 16 },
            { x: 2, y: 17 },
            { x: 3, y: 17 },
            { x: 2, y: 18 },
          ];
        }
        return getTsdTargetCells(6, 19);
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'I') {
          return guideSetupPlacement(
            p,
            [0, 2],
            2,
            '[1/4] I를 가로로!',
            '[1/4] 1칸 비우고 중앙 바닥에 I!'
          );
        }
        if (p?.type === 'S') {
          return guideSetupPlacement(
            p,
            [0, 2],
            3,
            '[2/4] S를 가로로!',
            '[2/4] S로 왼쪽 지붕 덮기!'
          );
        }
        if (p?.type === 'Z') {
          return guideSetupPlacement(
            p,
            [1, 3],
            2,
            '[3/4] Z를 세로로 회전!',
            '[3/4] O 옆 빈칸에 Z 세우기!'
          );
        }
        return guideTSpinDouble(engine, 6, 19, 'cw', '4/4 TSD');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 4 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 2)),
    };
  }

  // 24. 3-Piece Skim Blocking Row + S/Z Overhang -> 6-Line TST!
  if (category === 'skim-tst') {
    const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
    if (!mirror) {
      return {
        uid,
        category,
        variantKey: 'skim-tst-cw',
        badge: '3수 · 스킴 TST ↻',
        title: '방해줄 정리 → S 지붕 → 6줄 TST (↻)',
        subtitle: 'I로 막힌 입구 1줄 정리 → S 오버행 제작 → 6줄 TST 폭딜!',
        goalLabel: 'SKIM + ROOF + TST',
        buildGrid: () =>
          makeGrid([
            makeRealisticRow([6, 7, 8, 9], seed + 1),
            makeRealisticRow([5], seed + 2),
            makeRealisticRow([5, 6], seed + 3),
            makeRealisticRow([5], seed + 4),
          ]),
        queue: ['I', 'S', 'T', 'L', 'J', 'O'],
        getTargetCells: (engine) => {
          if (engine.currentPiece?.type === 'I') {
            return [
              { x: 6, y: 16 },
              { x: 7, y: 16 },
              { x: 8, y: 16 },
              { x: 9, y: 16 },
            ];
          }
          if (engine.currentPiece?.type === 'S') {
            return [
              { x: 4, y: 15 },
              { x: 5, y: 15 },
              { x: 3, y: 16 },
              { x: 4, y: 16 },
            ];
          }
          return getTstTargetCells(5, 'cw');
        },
        getLivePrompt: (engine) => {
          const p = engine.currentPiece;
          if (p?.type === 'I') {
            return guideSetupPlacement(
              p,
              [0, 2],
              6,
              '[1/3] I를 가로로!',
              '[1/3] I로 막힌 입구 1줄 정리!'
            );
          }
          if (p?.type === 'S') {
            return guideSetupPlacement(
              p,
              [0, 2],
              3,
              '[2/3] S를 가로로 맞추기!',
              '[2/3] S로 왼쪽 TST 지붕 완성!'
            );
          }
          return guideTSpinTriple(engine, 5, 'cw');
        },
        checkComplete: (_engine, lastClear) =>
          Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3),
        checkFailed: (engine, lastClear) =>
          engine.isGameOver ||
          (engine.piecesPlaced >= 3 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 3)),
      };
    }

    return {
      uid,
      category,
      variantKey: 'skim-tst-ccw',
      badge: '3수 · 스킴 TST ↺',
      title: '방해줄 정리 → Z 지붕 → 6줄 TST (↺)',
      subtitle: 'I로 막힌 입구 1줄 정리 → Z 오버행 제작 → 6줄 반시계 TST!',
      goalLabel: 'SKIM + ROOF + TST',
      buildGrid: () =>
        makeGrid([
          makeRealisticRow([0, 1, 2, 3], seed + 1),
          makeRealisticRow([4], seed + 2),
          makeRealisticRow([3, 4], seed + 3),
          makeRealisticRow([4], seed + 4),
        ]),
      queue: ['I', 'Z', 'T', 'L', 'J', 'O'],
      getTargetCells: (engine) => {
        if (engine.currentPiece?.type === 'I') {
          return [
            { x: 0, y: 16 },
            { x: 1, y: 16 },
            { x: 2, y: 16 },
            { x: 3, y: 16 },
          ];
        }
        if (engine.currentPiece?.type === 'Z') {
          return [
            { x: 4, y: 15 },
            { x: 5, y: 15 },
            { x: 5, y: 16 },
            { x: 6, y: 16 },
          ];
        }
        return getTstTargetCells(4, 'ccw');
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        if (p?.type === 'I') {
          return guideSetupPlacement(
            p,
            [0, 2],
            0,
            '[1/3] I를 가로로!',
            '[1/3] I로 막힌 입구 1줄 정리!'
          );
        }
        if (p?.type === 'Z') {
          return guideSetupPlacement(
            p,
            [0, 2],
            4,
            '[2/3] Z를 가로로 맞추기!',
            '[2/3] Z로 오른쪽 TST 지붕 완성!'
          );
        }
        return guideTSpinTriple(engine, 4, 'ccw');
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 3 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 3)),
    };
  }

  // 15. Empty-Board Full Opening Build -> TSD (7-piece) or TST (9-piece)!
  if (category === 'full-build') {
    const spec =
      (forcedVariant?.buildKey
        ? FULL_BUILD_OPENINGS.find((o) => o.key === forcedVariant.buildKey)
        : null) ?? pickRandom(FULL_BUILD_OPENINGS);
    const totalPieces = spec.steps.length + 1;
    const isTst = spec.goalType === 'tst';
    const minLines = isTst ? 3 : 2;
    const queue: PieceType[] = [...spec.steps.map((s) => s.piece), 'T'];
    return {
      uid,
      category,
      variantKey: spec.key,
      badge: spec.badge,
      title: spec.title,
      subtitle: spec.subtitle,
      goalLabel: isTst ? 'EMPTY-BOARD TST (+6)' : '7-BAG TSD BUILD',
      buildGrid: () => makeGrid([]),
      queue,
      getTargetCells: (engine) => {
        const idx = engine.piecesPlaced;
        if (idx < spec.steps.length) {
          return spec.steps[idx].cells;
        }
        return isTst
          ? getTstTargetCells(spec.tsdCx, spec.spinDir)
          : getTsdTargetCells(spec.tsdCx, 19);
      },
      getLivePrompt: (engine) => {
        const p = engine.currentPiece;
        const idx = engine.piecesPlaced;
        if (p && idx < spec.steps.length) {
          const st = spec.steps[idx];
          if (p.type === st.piece) {
            return guideSetupPlacement(
              p,
              st.rotations,
              st.minCol,
              st.rotTitle,
              st.dropTitle,
              st.preferCCW
            );
          }
        }
        return isTst
          ? guideTSpinTriple(engine, spec.tsdCx, spec.spinDir)
          : guideTSpinDouble(engine, spec.tsdCx, 19, spec.spinDir, `${totalPieces}/${totalPieces} TSD`);
      },
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= minLines),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= totalPieces &&
          !(lastClear && lastClear.isTSpin && lastClear.lines >= minLines)),
    };
  }

  // 14. T-Spin Triple (6 Attack SRS Kick #4!)
  const mirror = forcedVariant?.mirror ?? Math.random() < 0.5;
  if (!mirror) {
    const cx = forcedVariant?.cx ?? pickRandom([4, 5, 6]);
    const row15Holes: number[] = [];
    const row16Holes: number[] = [cx];
    for (let x = cx + 1; x < COLS; x++) {
      row15Holes.push(x);
      row16Holes.push(x);
    }
    const buildGrid = () =>
      makeGrid([
        makeRealisticRow(row15Holes, seed + 1),
        makeRealisticRow(row16Holes, seed + 2),
        makeRealisticRow([cx], seed + 3),
        makeRealisticRow([cx, cx + 1], seed + 4),
        makeRealisticRow([cx], seed + 5),
      ]);
    return {
      uid,
      category,
      badge: 'TST · 6줄 ↻',
      title: 'T-Spin Triple (시계 ↻)',
      subtitle: '지붕 밑으로 1칸 밀어 시계 회전 3줄 폭딜!',
      goalLabel: 'T-SPIN TRIPLE',
      buildGrid,
      queue: ['T', 'I', 'O', 'L', 'J', 'S'],
      getTargetCells: () => getTstTargetCells(cx, 'cw'),
      getLivePrompt: (engine) => guideTSpinTriple(engine, cx, 'cw'),
      checkComplete: (_engine, lastClear) =>
        Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3),
      checkFailed: (engine, lastClear) =>
        engine.isGameOver ||
        (engine.piecesPlaced >= 1 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 3)),
    };
  }

  const cx = forcedVariant?.cx ?? pickRandom([3, 4, 5]);
  const row15Holes: number[] = [];
  const row16Holes: number[] = [cx];
  for (let x = 0; x < cx; x++) {
    row15Holes.push(x);
    row16Holes.push(x);
  }
  const buildGrid = () =>
    makeGrid([
      makeRealisticRow(row15Holes, seed + 1),
      makeRealisticRow(row16Holes, seed + 2),
      makeRealisticRow([cx], seed + 3),
      makeRealisticRow([cx - 1, cx], seed + 4),
      makeRealisticRow([cx], seed + 5),
    ]);
  return {
    uid,
    category,
    badge: 'TST · 6줄 ↺',
    title: 'T-Spin Triple (반시계 ↺)',
    subtitle: '지붕 밑으로 1칸 밀어 반시계 회전 3줄 폭딜!',
    goalLabel: 'T-SPIN TRIPLE',
    buildGrid,
    queue: ['T', 'I', 'O', 'L', 'J', 'S'],
    getTargetCells: () => getTstTargetCells(cx, 'ccw'),
    getLivePrompt: (engine) => guideTSpinTriple(engine, cx, 'ccw'),
    checkComplete: (_engine, lastClear) =>
      Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 3),
    checkFailed: (engine, lastClear) =>
      engine.isGameOver ||
      (engine.piecesPlaced >= 1 && !(lastClear && lastClear.isTSpin && lastClear.lines >= 3)),
  };
}

export function loadCompletedTutorialIds(): string[] {
  try {
    const raw = localStorage.getItem(TUTORIAL_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markTutorialStepCompleted(stepId: string): string[] {
  const current = loadCompletedTutorialIds();
  if (!current.includes(stepId)) {
    const next = [...current, stepId];
    try {
      localStorage.setItem(TUTORIAL_PROGRESS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return next;
  }
  return current;
}

export function loadDrillStats(): DrillStats {
  try {
    const raw = localStorage.getItem(DRILL_STATS_KEY);
    if (!raw) return { bestStreak: 0, totalSolved: 0, totalSec: 0 };
    const parsed = JSON.parse(raw) as Partial<DrillStats>;
    return {
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      totalSolved: typeof parsed.totalSolved === 'number' ? parsed.totalSolved : 0,
      totalSec: typeof parsed.totalSec === 'number' ? parsed.totalSec : 0,
    };
  } catch {
    return { bestStreak: 0, totalSolved: 0, totalSec: 0 };
  }
}

export function saveDrillStats(stats: DrillStats) {
  try {
    localStorage.setItem(DRILL_STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}
