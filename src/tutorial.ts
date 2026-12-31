import { COLS, ROWS, type PieceType } from './constants';
import type { ClearEvent, Piece, TetrisEngine } from './engine';

const TUTORIAL_PROGRESS_KEY = 'tetrisTutorialCompletedSteps';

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
  stepNumber: number;
  badge: string;
  title: string;
  clearSummary: string;
  targetCells: TargetCell[];
  buildGrid: () => (string | null)[][];
  queue: PieceType[];
  holdPiece?: PieceType | null;
  garbageQueue?: number[];
  getLivePrompt: (engine: TetrisEngine) => LiveCoachPrompt;
  checkComplete: (engine: TetrisEngine, lastClear: ClearEvent | null) => boolean;
}

export interface AttackTableRow {
  move: string;
  lines: string;
  attack: string;
  note: string;
  highlight?: 'cyan' | 'purple' | 'gold' | 'green';
}

export const ATTACK_TABLE: AttackTableRow[] = [
  { move: 'Single', lines: '1줄', attack: '0줄', note: '단독 공격 없음 (콤보 이어가기용)' },
  { move: 'Double', lines: '2줄', attack: '1줄', note: '기본 견제 공격' },
  { move: 'Triple', lines: '3줄', attack: '2줄', note: '중간 공격' },
  { move: 'Tetris', lines: '4줄', attack: '4줄', note: 'I 블록 4줄 동시 클리어 · B2B 유지', highlight: 'cyan' },
  { move: 'T-Spin Mini', lines: '1~2줄', attack: '0~1줄', note: '얕은 T 회전 · B2B 유지', highlight: 'purple' },
  { move: 'T-Spin Single', lines: '1줄', attack: '2줄', note: '1줄로 2줄 공격! · B2B 유지', highlight: 'purple' },
  { move: 'T-Spin Double', lines: '2줄', attack: '4줄', note: '2줄로 테트리스급 4줄 공격!', highlight: 'purple' },
  { move: 'T-Spin Triple', lines: '3줄', attack: '6줄', note: '최강 T-Spin 6줄 공격!', highlight: 'purple' },
  { move: 'Back-to-Back', lines: '연속', attack: '+1줄', note: 'Tetris/T-Spin 연속 성공 시 보너스', highlight: 'gold' },
  { move: 'Combo', lines: '연속', attack: '+1~5줄', note: '쉬지 않고 연속 클리어 시 공격 폭발', highlight: 'green' },
  { move: 'Perfect Clear', lines: '전부 비움', attack: '+10줄', note: '보드 블록 0개 달성 시 초대형 공격!', highlight: 'gold' },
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

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'basics',
    stepNumber: 1,
    badge: 'STEP 1',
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
    stepNumber: 2,
    badge: 'STEP 2',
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
    stepNumber: 3,
    badge: 'STEP 3',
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
    stepNumber: 4,
    badge: 'STEP 4',
    title: '연속 콤보(Combo)',
    clearSummary: '콤보 폭발! 쉬지 않고 계속 줄을 지우면 추가 공격(+1~5줄)이 누적됩니다.',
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
    stepNumber: 5,
    badge: 'STEP 5',
    title: 'T-Spin Double',
    clearSummary: 'T-SPIN DOUBLE! 2줄만 지웠는데 테트리스와 같은 4줄 공격이 터졌습니다!',
    targetCells: [
      { x: 3, y: 18 },
      { x: 4, y: 18 },
      { x: 5, y: 18 },
      { x: 4, y: 19 },
    ],
    buildGrid: () =>
      makeGrid([
        'GGGG...GGG',
        'GGG...GGGG',
        'GGGG.GGGGG',
      ]),
    queue: ['T', 'T', 'T', 'I', 'O', 'J'],
    getLivePrompt: (engine) => {
      const p = engine.currentPiece;
      if (!p || p.type !== 'T') {
        return {
          action: 'free',
          symbol: '↻',
          title: '상단 ↻ 버튼으로 다시 시도!',
          pcCue: '상단 ↻ 버튼',
          mobileCue: '상단 ↻ 버튼',
          accent: 'purple',
        };
      }

      // Already rotated into the pocket (rotation 2 at y=17, x=3) -> lock it!
      if (p.rotation === 2 && p.x === 3 && p.y >= 17) {
        return {
          action: 'hardDrop',
          symbol: '⤓',
          title: '성공! 지금 내려놓기!',
          pcCue: 'Space 키',
          mobileCue: '아래로 플릭 ↓',
          accent: 'green',
        };
      }

      // Step A: Rotate T clockwise once into vertical right-facing shape (rotation === 1)
      if (p.rotation !== 1) {
        return {
          action: 'rotateCW',
          symbol: '↻',
          title: '먼저 세로(ㅏ)로 회전!',
          pcCue: '↑ 키 1번',
          mobileCue: '오른쪽 화면 탭',
          accent: 'purple',
          highlightTapSide: 'right',
        };
      }

      // Step B: Align vertical stem over col 4 (x === 3)
      if (p.x < 3) {
        return {
          action: 'right',
          symbol: '→',
          title: '홈 입구로 오른쪽 이동',
          pcCue: '→ 키',
          mobileCue: '오른쪽으로 드래그',
          accent: 'cyan',
        };
      }
      if (p.x > 3) {
        return {
          action: 'left',
          symbol: '←',
          title: '홈 입구로 왼쪽 이동',
          pcCue: '← 키',
          mobileCue: '왼쪽으로 드래그',
          accent: 'cyan',
        };
      }

      // Step C: Soft drop down until touching the pocket floor (do NOT hard drop!)
      if (!engine.isTouchingGround()) {
        return {
          action: 'down',
          symbol: '↓',
          title: '바닥까지 천천히 내리기!',
          pcCue: '↓ 키 꾹 (Space 금지!)',
          mobileCue: '천천히 아래로 드래그 (플릭 금지!)',
          accent: 'gold',
        };
      }

      // Step D: Touching floor in pocket -> Rotate CW to tuck into the overhang!
      return {
        action: 'rotateCW',
        symbol: '↻',
        title: '지금 회전해서 쏙 끼우기!',
        pcCue: '↑ 키 1번!',
        mobileCue: '오른쪽 화면 1번 탭!',
        accent: 'purple',
        highlightTapSide: 'right',
      };
    },
    checkComplete: (_engine, lastClear) =>
      Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
  },
  {
    id: 'b2b',
    stepNumber: 6,
    badge: 'STEP 6',
    title: 'Back-to-Back (연속 필살기)',
    clearSummary: '마스터 완료! Tetris나 T-Spin을 연속 성공하면 매번 +1줄 보너스가 붙습니다!',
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
