import { COLS, ROWS, type PieceType } from './constants';
import type { ClearEvent, TetrisEngine } from './engine';

const TUTORIAL_PROGRESS_KEY = 'tetrisTutorialCompletedSteps';

export interface TargetCell {
  x: number;
  y: number;
}

export interface TutorialStep {
  id: string;
  stepNumber: number;
  badge: string;
  title: string;
  shortGoal: string;
  clearSummary: string;
  pcActions: string[];
  mobileActions: string[];
  targetCells: TargetCell[];
  buildGrid: () => (string | null)[][];
  queue: PieceType[];
  holdPiece?: PieceType | null;
  garbageQueue?: number[];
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

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'basics',
    stepNumber: 1,
    badge: 'STEP 1',
    title: '기본 이동과 하드드롭',
    shortGoal: '반짝이는 빈칸에 막대(I)를 꽂아 1줄 지우기',
    clearSummary: '좋아요! 하드드롭을 쓰면 훨씬 빠르게 쌓을 수 있어요.',
    pcActions: [
      '← → 키로 가운데 빈칸에 맞추기',
      'Space 키로 바닥에 바로 꽂기!',
    ],
    mobileActions: [
      '좌우 드래그로 반짝이는 칸에 맞추기',
      '아래로 빠르게 플릭(↓)해서 바로 꽂기!',
    ],
    targetCells: [
      { x: 3, y: 19 },
      { x: 4, y: 19 },
      { x: 5, y: 19 },
      { x: 6, y: 19 },
    ],
    buildGrid: () => makeGrid(['GGG....GGG']),
    queue: ['I', 'O', 'J', 'L', 'T', 'S'],
    checkComplete: (engine) => engine.linesCleared >= 1,
  },
  {
    id: 'hold-tetris',
    stepNumber: 2,
    badge: 'STEP 2',
    title: '홀드(Hold)로 테트리스!',
    shortGoal: '지금 블록을 Hold로 바꾸고 I 블록으로 4줄 한 번에 지우기',
    clearSummary: 'TETRIS 성공! 1v1에서 4줄을 지우면 상대에게 4줄을 보냅니다.',
    pcActions: [
      'Shift 또는 C 키 → O 블록을 보관하고 I 블록 꺼내기',
      '↑ 키로 세로로 세운 뒤 오른쪽 끝으로 이동',
      'Space 키로 하드드롭 (4줄 동시 클리어!)',
    ],
    mobileActions: [
      '위로 스와이프(↑) → O 블록 보관하고 I 블록 꺼내기',
      '오른쪽 화면 탭(↻)으로 세로로 세우고 오른쪽 끝 이동',
      '아래로 빠르게 플릭(↓)해서 4줄 한 번에 지우기!',
    ],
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
    checkComplete: (_engine, lastClear) => Boolean(lastClear && lastClear.lines === 4),
  },
  {
    id: 'garbage-cancel',
    stepNumber: 3,
    badge: 'STEP 3',
    title: '상대 공격 막기 (가비지 상쇄)',
    shortGoal: '왼쪽 빨간 4줄이 올라오기 전에 4줄 지워서 상쇄하기',
    clearSummary: '방어 성공! 줄을 지운 턴엔 빨간 공격이 올라오지 않고 내 공격으로 깎아냅니다.',
    pcActions: [
      '왼쪽 빨간 게이지(4)가 상대가 보낸 공격이에요',
      'I 블록을 ↑ 회전 → 오른쪽 끝에 Space로 꽂기',
      '내 4줄 공격으로 빨간 4줄이 깔끔히 사라집니다!',
    ],
    mobileActions: [
      '왼쪽 빨간 게이지(4)가 곧 올라올 상대 공격이에요',
      '오른쪽 탭(↻)으로 세우고 오른쪽 끝으로 드래그',
      '아래로 플릭(↓)하면 빨간 4줄이 0으로 상쇄됩니다!',
    ],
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
    checkComplete: (engine, lastClear) =>
      Boolean(lastClear && lastClear.lines >= 4 && engine.getTotalPendingGarbage() === 0),
  },
  {
    id: 'combo',
    stepNumber: 4,
    badge: 'STEP 4',
    title: '연속 콤보(Combo) 공격',
    shortGoal: '오른쪽 빈칸에 네모(O) 3개를 연속으로 꽂아 2 COMBO 만들기',
    clearSummary: '콤보 성공! 쉬지 않고 계속 줄을 지우면 추가 공격(+1~5줄)이 쏟아집니다.',
    pcActions: [
      '오른쪽 끝 2칸 빈자리에 O 블록을 Space로 꽂기',
      '같은 자리에 3번 연속 꽂으면 2 COMBO 달성!',
    ],
    mobileActions: [
      '오른쪽 끝 빈자리에 O 블록을 드래그 → ↓플릭',
      '같은 자리에 3번 연속 넣으면 2 COMBO 달성!',
    ],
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
    checkComplete: (engine) => engine.maxCombo >= 2,
  },
  {
    id: 'tspin-double',
    stepNumber: 5,
    badge: 'STEP 5',
    title: 'T-Spin Double 쉽게 해보기',
    shortGoal: 'T 블록을 바닥까지 내린 뒤 회전해서 반짝이는 홈에 끼워 넣기',
    clearSummary: 'T-SPIN DOUBLE! 겨우 2줄만 지웠는데 테트리스와 같은 4줄 공격이 나갑니다!',
    pcActions: [
      '↑ 키 1번 눌러 T를 세로(ㅏ)로 세우기',
      '↓ 키를 꾹 눌러 홈 바닥까지 천천히 내리기 (Space 금지!)',
      '바닥에 닿으면 ↑ 키 1번 더 눌러 쏙 끼워 넣기!',
    ],
    mobileActions: [
      '오른쪽 탭(↻) 1번 → T를 세로(ㅏ)로 세우기',
      '홈 위에서 아래로 천천히 드래그해 바닥까지 내리기 (플릭 금지!)',
      '바닥에 닿으면 오른쪽 탭(↻) 1번 더 눌러 쏙 끼워 넣기!',
    ],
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
    checkComplete: (_engine, lastClear) =>
      Boolean(lastClear && lastClear.isTSpin && lastClear.lines >= 2),
  },
  {
    id: 'b2b',
    stepNumber: 6,
    badge: 'STEP 6',
    title: 'Back-to-Back (연속 필살기)',
    shortGoal: 'I 블록 2개로 테트리스를 2번 연속 성공시키기',
    clearSummary: '튜토리얼 마스터! Tetris나 T-Spin을 연속 성공하면 매번 +1줄 보너스가 붙습니다.',
    pcActions: [
      '첫 I 블록을 ↑ 회전 → 오른쪽 끝에 Space (1차 테트리스)',
      '두 번째 I 블록도 똑같이 꽂으면 B2B 발동 (+1줄 보너스!)',
    ],
    mobileActions: [
      '첫 I 블록을 오른쪽 탭(↻) → 오른쪽 끝 드래그 → ↓플릭',
      '두 번째 I 블록도 똑같이 꽂으면 B2B 발동!',
    ],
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
