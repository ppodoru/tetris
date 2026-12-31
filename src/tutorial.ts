import { COLS, ROWS, type PieceType } from './constants';
import type { ClearEvent, TetrisEngine } from './engine';

const TUTORIAL_PROGRESS_KEY = 'tetrisTutorialCompletedSteps';

export interface TutorialStep {
  id: string;
  stepNumber: number;
  badge: string;
  title: string;
  goalText: string;
  description: string;
  pcHint: string;
  mobileHint: string;
  tip: string;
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
  { move: 'Single', lines: '1줄', attack: '0줄', note: '콤보 유지용 (단독 공격 없음)' },
  { move: 'Double', lines: '2줄', attack: '1줄', note: '기본 견제 공격' },
  { move: 'Triple', lines: '3줄', attack: '2줄', note: '중간 공격' },
  { move: 'Tetris', lines: '4줄', attack: '4줄', note: 'I 블록 4줄 동시 클리어 · B2B 유지', highlight: 'cyan' },
  { move: 'T-Spin Mini', lines: '1~2줄', attack: '0~1줄', note: 'T 블록 얕은 끼워넣기 · B2B 유지', highlight: 'purple' },
  { move: 'T-Spin Single', lines: '1줄', attack: '2줄', note: '1줄로 2줄 공격! · B2B 유지', highlight: 'purple' },
  { move: 'T-Spin Double', lines: '2줄', attack: '4줄', note: '2줄로 테트리스급 4줄 공격! (핵심 기술)', highlight: 'purple' },
  { move: 'T-Spin Triple', lines: '3줄', attack: '6줄', note: '최강 T-Spin 6줄 공격! · B2B 유지', highlight: 'purple' },
  { move: 'Back-to-Back (B2B)', lines: '연속', attack: '+1줄', note: 'Tetris 또는 T-Spin을 연속 성공 시 추가 보너스', highlight: 'gold' },
  { move: 'Combo (연속 클리어)', lines: '연속', attack: '+1~5줄', note: '2연속부터 공격 누적 (2~3: +1, 4~5: +2, 6~7: +3, 8+: +4~5)', highlight: 'green' },
  { move: 'Perfect Clear', lines: '전부 비움', attack: '+10줄', note: '보드에 블록이 0개가 되면 초대형 10줄 공격!', highlight: 'gold' },
];

// Helper: create a 20x10 grid from bottom-aligned string patterns ('.' = empty, 'I'/'J'/.../'G' = block)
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
    badge: 'BASIC 01',
    title: '이동 · 양방향 회전 · 하드드롭',
    goalText: '가로 빈칸에 I 블록을 넣어 1줄 클리어하세요',
    description:
      '블록을 좌우로 움직이고 회전시켜 빈틈없이 한 줄을 채우면 줄이 사라집니다. 하드드롭을 쓰면 고스트 위치로 즉시 꽂혀 속도가 빨라집니다.',
    pcHint: '← → 이동 · ↑/X 시계 · Z 반시계 · Space 하드드롭',
    mobileHint: '드래그 이동 · 화면 좌측 탭(↺) / 우측 탭(↻) · ↓플릭 하드드롭',
    tip: '모바일에서도 화면 왼쪽을 탭하면 반시계(↺), 오른쪽을 탭하면 시계(↻) 회전이 되어 모든 고급 기술이 가능합니다!',
    buildGrid: () =>
      makeGrid([
        'GGG....GGG',
      ]),
    queue: ['I', 'O', 'J', 'L', 'T', 'S'],
    checkComplete: (engine) => engine.linesCleared >= 1,
  },
  {
    id: 'hold-tetris',
    stepNumber: 2,
    badge: 'BASIC 02',
    title: '홀드(Hold) & 테트리스(4줄)',
    goalText: 'Hold로 I 블록을 꺼내 오른쪽 끝 4줄을 한 번에 지우세요',
    description:
      '지금 나온 O 블록은 넣을 곳이 애매합니다. Hold를 사용하면 현재 블록을 보관하고 대기 중인 I 블록을 바로 꺼낼 수 있습니다. 4줄을 동시에 지우면 "TETRIS"로 상대에게 4줄을 보냅니다!',
    pcHint: 'Shift 또는 C 키로 Hold → I 블록 회전 후 오른쪽 끝에 하드드롭',
    mobileHint: '위로 스와이프(↑)하여 Hold → 우측 탭으로 세로 회전 → 오른쪽 끝 드래그 후 ↓플릭',
    tip: '한 번에 1줄씩 지우면 공격력이 0이지만, 4줄을 모아 테트리스를 터뜨리면 4줄 가비지를 보냅니다.',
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
    badge: 'BATTLE 03',
    title: '1v1 가비지 공격 & 상쇄(Cancel)',
    goalText: '대기 중인 빨간 가비지 4줄을 테트리스로 상쇄하세요',
    description:
      '상대가 공격하면 보드 왼쪽에 빨간 가비지 게이지가 쌓입니다. 줄을 지우지 않고 블록을 놓으면 가비지가 올라오지만, 줄을 지우면 가비지가 올라오지 않고 내 공격력만큼 먼저 상쇄(차감)됩니다!',
    pcHint: 'I 블록을 세로로 세워 오른쪽 끝 우물에 하드드롭 (4줄 공격으로 4줄 상쇄!)',
    mobileHint: '우측 탭(↻)으로 세운 뒤 오른쪽 끝으로 드래그 → ↓플릭으로 하드드롭',
    tip: '위기일수록 작은 줄이라도 연속으로 지우면 가비지 상승을 늦추며 반격 기회를 잡을 수 있습니다.',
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
    badge: 'BATTLE 04',
    title: '연속 콤보(Combo) 공격',
    goalText: '블록을 연속으로 클리어해 2 COMBO 이상 달성하세요',
    description:
      '쉬지 않고 연속으로 줄을 지우면 COMBO가 쌓입니다. 1줄씩만 지워도 콤보가 이어지면 +1, +2, +3... 최대 +5줄씩 엄청난 추가 공격이 상대에게 쏟아집니다!',
    pcHint: 'O 블록 3개를 차례대로 오른쪽 끝 2칸 빈자리에 하드드롭해 3연속 클리어!',
    mobileHint: 'O 블록 3개를 차례로 오른쪽 끝으로 드래그 후 ↓플릭으로 3연속 클리어!',
    tip: '1v1에서는 줄을 연속으로 지울수록 콤보 음정이 올라가고, 추가 가비지 공격이 폭발적으로 늘어납니다.',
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
    badge: 'PRO 05',
    title: 'T-Spin Double 마스터',
    goalText: 'T 블록을 홈에 넣고 회전시켜 T-Spin Double을 성공하세요',
    description:
      'T-Spin은 T 블록이 홈에 들어간 뒤 "마지막 동작이 회전"이고 T의 4개 모서리 중 3개 이상이 벽/블록으로 막혀 있을 때 발동합니다. 단 2줄만 지워도 테트리스와 같은 4줄 공격이 나갑니다!',
    pcHint: '① T를 세로로 세워(↑) ② 홈 입구로 내린 뒤(↓) ③ 바닥에서 한 번 더 시계 회전(↑)으로 쏙 끼워 넣기!',
    mobileHint: '① 우측 탭(↻)으로 세로 회전 ② 홈 위에서 아래로 천천히 드래그 ③ 바닥에 닿으면 우측 탭(↻)으로 쏙 끼워 넣기!',
    tip: '하드드롭 대신 소프트드롭(↓)으로 홈까지 내린 뒤 회전해야 합니다! 왼쪽 지붕이면 반시계(↺/좌탭), 오른쪽 지붕이면 시계(↻/우탭)!',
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
    badge: 'MASTER 06',
    title: 'Back-to-Back (B2B) 연쇄 공격',
    goalText: '테트리스 또는 T-Spin을 2회 연속 성공해 B2B를 발동하세요',
    description:
      '일반 1~3줄 클리어 없이 Tetris나 T-Spin을 연속으로 성공하면 Back-to-Back(B2B) 상태가 켜지며, 매 공격마다 +1줄 보너스와 1.5배 점수가 붙습니다!',
    pcHint: 'I 블록 2개를 연속으로 오른쪽 끝 8줄 우물에 꽂아 연속 테트리스(B2B ×2)를 완성하세요!',
    mobileHint: 'I 블록을 우측 탭(↻) → 오른쪽 끝 드래그 → ↓플릭을 2번 연속 실행하세요!',
    tip: '실전에서는 T-Spin Double(4줄) → Tetris(4+1=5줄) 연계가 단숨에 9줄을 보내는 필살기입니다!',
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
