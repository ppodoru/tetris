import {
  COLS,
  ROWS,
  SHAPES,
  WALL_KICK_DATA,
  WALL_KICK_180,
  KICK_MAP,
  COLORS,
} from './constants';
import type { PieceType } from './constants';

export interface Piece {
  type: PieceType;
  rotation: number;
  x: number;
  y: number;
  shape: number[][];
}

export interface ClearEvent {
  lines: number;
  isTSpin: boolean;
  isTSpinMini: boolean;
  isB2B: boolean;
  b2bCount: number;
  combo: number;
  isPerfectClear: boolean;
  attack: number;
  clearedRows: number[];
  pieceType: PieceType;
  scoreGain: number;
}

export interface HardDropEvent {
  piece: Piece;
  fromY: number;
  toY: number;
}

export interface LockCell {
  x: number;
  y: number;
  color: string;
}

export interface EngineCallbacks {
  onStateChange?: () => void;
  onAttack?: (lines: number) => void;
  onMove?: () => void;
  onRotate?: (isTSpin?: boolean) => void;
  onHold?: () => void;
  onLock?: () => void;
  onLockCells?: (cells: LockCell[]) => void;
  onHardDrop?: (event: HardDropEvent) => void;
  onClear?: (lines: number) => void;
  onClearEvent?: (event: ClearEvent) => void;
  onGarbageReceived?: (lines: number) => void;
  onGarbageApplied?: (lines: number) => void;
  onGameOver?: () => void;
}

const LOCK_DELAY_MS = 500;
const MAX_LOCK_MOVEMENTS = 15;
const MAX_GARBAGE_PER_TURN = 8;

export class TetrisEngine {
  grid: (string | null)[][];
  currentPiece: Piece | null = null;
  holdPiece: PieceType | null = null;
  canHold: boolean = true;
  nextQueue: PieceType[] = [];
  bag: PieceType[] = [];

  score: number = 0;
  level: number = 1;
  linesCleared: number = 0;
  piecesPlaced: number = 0;
  attackSent: number = 0;
  combo: number = -1;
  maxCombo: number = 0;
  b2b: boolean = false;
  b2bCount: number = 0;
  tSpins: number = 0;
  tetrises: number = 0;
  perfectClears: number = 0;
  isGameOver: boolean = false;
  isVictory: boolean = false;
  garbageQueue: number[] = [];

  private lastMoveWasRotate: boolean = false;
  private lastKickIndex: number = 0;

  // Lock delay properties
  lockDelayTimeout: number | null = null;
  lockDelayStart: number | null = null;
  private remainingLockMs: number = LOCK_DELAY_MS;
  private paused: boolean = false;
  lockMovements: number = 0;
  lowestY: number = 0;

  // Event callbacks
  onStateChange?: () => void;
  onAttack?: (lines: number) => void;
  onMove?: () => void;
  onRotate?: (isTSpin?: boolean) => void;
  onHold?: () => void;
  onLock?: () => void;
  onLockCells?: (cells: LockCell[]) => void;
  onHardDrop?: (event: HardDropEvent) => void;
  onClear?: (lines: number) => void;
  onClearEvent?: (event: ClearEvent) => void;
  onGarbageReceived?: (lines: number) => void;
  onGarbageApplied?: (lines: number) => void;
  onGameOver?: () => void;

  constructor() {
    this.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    this.refillBag();
    this.nextQueue = [...this.pullFromBag(5)];
    this.spawnPiece();
  }

  setCallbacks(callbacks: EngineCallbacks) {
    this.onStateChange = callbacks.onStateChange;
    this.onAttack = callbacks.onAttack;
    this.onMove = callbacks.onMove;
    this.onRotate = callbacks.onRotate;
    this.onHold = callbacks.onHold;
    this.onLock = callbacks.onLock;
    this.onLockCells = callbacks.onLockCells;
    this.onHardDrop = callbacks.onHardDrop;
    this.onClear = callbacks.onClear;
    this.onClearEvent = callbacks.onClearEvent;
    this.onGarbageReceived = callbacks.onGarbageReceived;
    this.onGarbageApplied = callbacks.onGarbageApplied;
    this.onGameOver = callbacks.onGameOver;
  }

  private refillBag() {
    const pieces: PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
    // Fisher-Yates unbiased shuffle
    for (let i = pieces.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    }
    this.bag = pieces;
  }

  reset() {
    this.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    this.currentPiece = null;
    this.holdPiece = null;
    this.canHold = true;
    this.score = 0;
    this.level = 1;
    this.linesCleared = 0;
    this.piecesPlaced = 0;
    this.attackSent = 0;
    this.combo = -1;
    this.maxCombo = 0;
    this.b2b = false;
    this.b2bCount = 0;
    this.tSpins = 0;
    this.tetrises = 0;
    this.perfectClears = 0;
    this.isGameOver = false;
    this.isVictory = false;
    this.garbageQueue = [];
    this.lastMoveWasRotate = false;
    this.lastKickIndex = 0;
    this.paused = false;
    this.remainingLockMs = LOCK_DELAY_MS;
    this.clearLockDelay();

    this.refillBag();
    this.nextQueue = [...this.pullFromBag(5)];
    this.spawnPiece();
  }

  // Load a deterministic board & piece queue for interactive tutorial lessons
  loadScenario(options: {
    grid: (string | null)[][];
    queue: PieceType[];
    holdPiece?: PieceType | null;
    garbageQueue?: number[];
  }) {
    this.clearLockDelay();
    this.grid = options.grid.map((row) => [...row]);
    this.currentPiece = null;
    this.holdPiece = options.holdPiece ?? null;
    this.canHold = true;
    this.score = 0;
    this.level = 1;
    this.linesCleared = 0;
    this.piecesPlaced = 0;
    this.attackSent = 0;
    this.combo = -1;
    this.maxCombo = 0;
    this.b2b = false;
    this.b2bCount = 0;
    this.tSpins = 0;
    this.tetrises = 0;
    this.perfectClears = 0;
    this.isGameOver = false;
    this.isVictory = false;
    this.garbageQueue = [...(options.garbageQueue ?? [])];
    this.lastMoveWasRotate = false;
    this.lastKickIndex = 0;
    this.paused = false;

    this.refillBag();
    this.nextQueue = [...options.queue];
    while (this.nextQueue.length < 6) {
      this.nextQueue.push(...this.pullFromBag(1));
    }
    this.spawnPiece();
  }

  setPaused(paused: boolean) {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      if (this.lockDelayTimeout !== null && this.lockDelayStart !== null) {
        const elapsed = performance.now() - this.lockDelayStart;
        this.remainingLockMs = Math.max(50, LOCK_DELAY_MS - elapsed);
        this.clearLockDelay();
      }
    } else if (this.currentPiece && !this.isGameOver) {
      if (this.isTouchingGround()) {
        this.startLockDelay(this.remainingLockMs);
      }
    }
  }

  private pullFromBag(count: number): PieceType[] {
    const pulled: PieceType[] = [];
    for (let i = 0; i < count; i++) {
      if (this.bag.length === 0) this.refillBag();
      pulled.push(this.bag.pop()!);
    }
    return pulled;
  }

  private getSpawnPosition(type: PieceType): { x: number; y: number } {
    const shape = SHAPES[type][0];
    // Tetris Guideline / TETR.IO standard: left-biased center (I:3, O:4, J/L/S/T/Z:3 on 10-wide board)
    const x = Math.floor((COLS - shape[0].length) / 2);
    // Spawn I at y=-1 so its active row (row 1) starts at row 0; others start at row 0
    const y = type === 'I' ? -1 : 0;
    return { x, y };
  }

  spawnPiece() {
    if (this.isGameOver) return;
    const type = this.nextQueue.shift()!;
    while (this.nextQueue.length < 5) {
      this.nextQueue.push(...this.pullFromBag(1));
    }

    const pos = this.getSpawnPosition(type);
    this.currentPiece = {
      type,
      rotation: 0,
      x: pos.x,
      y: pos.y,
      shape: SHAPES[type][0],
    };

    // If blocked at spawn, try nudging up into the hidden buffer zone (up to 2 rows) like TETR.IO
    if (this.checkCollision(this.currentPiece.x, this.currentPiece.y, this.currentPiece.shape)) {
      if (!this.checkCollision(this.currentPiece.x, this.currentPiece.y - 1, this.currentPiece.shape)) {
        this.currentPiece.y -= 1;
      } else if (
        !this.checkCollision(this.currentPiece.x, this.currentPiece.y - 2, this.currentPiece.shape)
      ) {
        this.currentPiece.y -= 2;
      } else {
        this.triggerGameOver();
        return;
      }
    }

    this.lowestY = this.currentPiece.y;
    this.lockMovements = 0;
    this.canHold = true;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = 0;
    this.clearLockDelay();
    this.updateLockDelay();
  }

  private triggerGameOver() {
    if (this.isGameOver) return;
    this.isGameOver = true;
    this.clearLockDelay();
    this.onGameOver?.();
  }

  destroy() {
    this.clearLockDelay();
  }

  isTouchingGround(): boolean {
    if (!this.currentPiece || this.isGameOver) return false;
    return this.checkCollision(
      this.currentPiece.x,
      this.currentPiece.y + 1,
      this.currentPiece.shape
    );
  }

  getLockProgress(): number {
    if (this.lockDelayStart === null || !this.isTouchingGround()) return 0;
    const elapsed = performance.now() - this.lockDelayStart;
    return Math.min(1, Math.max(0, elapsed / LOCK_DELAY_MS));
  }

  getMaxStackHeight(): number {
    for (let y = 0; y < ROWS; y++) {
      if (this.grid[y].some((cell) => cell !== null)) {
        return ROWS - y;
      }
    }
    return 0;
  }

  isDangerState(): boolean {
    return this.getMaxStackHeight() >= ROWS - 4;
  }

  private clearLockDelay() {
    if (this.lockDelayTimeout !== null) {
      window.clearTimeout(this.lockDelayTimeout);
      this.lockDelayTimeout = null;
    }
    this.lockDelayStart = null;
  }

  private startLockDelay(duration = LOCK_DELAY_MS) {
    this.clearLockDelay();
    if (this.paused || this.isGameOver) return;
    this.lockDelayStart = performance.now() - (LOCK_DELAY_MS - duration);
    this.lockDelayTimeout = window.setTimeout(() => {
      if (this.paused || this.isGameOver) return;
      if (
        this.currentPiece &&
        this.checkCollision(this.currentPiece.x, this.currentPiece.y + 1, this.currentPiece.shape)
      ) {
        this.lockPiece();
        this.onStateChange?.();
      }
    }, duration);
  }

  private updateLockDelay() {
    if (!this.currentPiece || this.isGameOver || this.paused) return;

    if (this.currentPiece.y > this.lowestY) {
      this.lowestY = this.currentPiece.y;
      this.lockMovements = 0;
    }

    if (this.isTouchingGround()) {
      if (this.lockMovements >= MAX_LOCK_MOVEMENTS) {
        this.lockPiece();
      } else {
        this.startLockDelay(LOCK_DELAY_MS);
      }
    } else {
      this.clearLockDelay();
    }
  }

  hold(): boolean {
    if (!this.canHold || !this.currentPiece || this.isGameOver || this.paused) return false;

    const currentType = this.currentPiece.type;
    this.clearLockDelay();

    if (this.holdPiece === null) {
      this.holdPiece = currentType;
      this.spawnPiece();
    } else {
      const nextType = this.holdPiece;
      const pos = this.getSpawnPosition(nextType);
      const shape = SHAPES[nextType][0];

      this.holdPiece = currentType;
      this.currentPiece = {
        type: nextType,
        rotation: 0,
        x: pos.x,
        y: pos.y,
        shape,
      };

      if (this.checkCollision(this.currentPiece.x, this.currentPiece.y, shape)) {
        if (!this.checkCollision(this.currentPiece.x, this.currentPiece.y - 1, shape)) {
          this.currentPiece.y -= 1;
        } else {
          this.triggerGameOver();
          return false;
        }
      }

      this.lowestY = this.currentPiece.y;
      this.lockMovements = 0;
      this.updateLockDelay();
    }

    this.canHold = false;
    this.lastMoveWasRotate = false;
    this.lastKickIndex = 0;
    this.onHold?.();
    return true;
  }

  checkCollision(x: number, y: number, shape: number[][], grid = this.grid): boolean {
    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col]) {
          const newX = x + col;
          const newY = y + row;
          if (
            newX < 0 ||
            newX >= COLS ||
            newY >= ROWS ||
            (newY >= 0 && grid[newY][newX] !== null)
          ) {
            return true;
          }
        }
      }
    }
    return false;
  }

  move(dx: number, dy: number, isSoftDrop = false): boolean {
    if (!this.currentPiece || this.isGameOver || this.paused) return false;
    const wasOnGround = this.isTouchingGround();

    if (
      !this.checkCollision(
        this.currentPiece.x + dx,
        this.currentPiece.y + dy,
        this.currentPiece.shape
      )
    ) {
      this.currentPiece.x += dx;
      this.currentPiece.y += dy;
      if (dx !== 0 || dy !== 0) {
        this.lastMoveWasRotate = false;
        if (dx !== 0) {
          this.onMove?.();
          if (wasOnGround || this.isTouchingGround()) {
            this.lockMovements++;
          }
        }
        if (dy > 0 && isSoftDrop) {
          this.score += dy;
        }
      }
      this.updateLockDelay();
      return true;
    }

    if (dy > 0) {
      if (this.lockMovements >= MAX_LOCK_MOVEMENTS) {
        this.lockPiece();
      } else if (!this.lockDelayTimeout) {
        this.updateLockDelay();
      }
    }
    return false;
  }

  softDropToFloor(): number {
    if (!this.currentPiece || this.isGameOver || this.paused) return 0;
    let moved = 0;
    while (this.move(0, 1, true)) {
      moved++;
    }
    return moved;
  }

  rotate(clockwise: boolean): boolean {
    if (!this.currentPiece || this.isGameOver || this.paused || this.currentPiece.type === 'O') {
      return false;
    }

    const wasOnGround = this.isTouchingGround();
    const fromRotation = this.currentPiece.rotation;
    const toRotation = (fromRotation + (clockwise ? 1 : 3)) % 4;
    const newShape = SHAPES[this.currentPiece.type][toRotation];

    const kickKey = `${fromRotation}-${toRotation}`;
    const kickData =
      WALL_KICK_DATA[this.currentPiece.type === 'I' ? 'I' : 'normal'][KICK_MAP[kickKey]];

    for (let i = 0; i < kickData.length; i++) {
      const [kx, ky] = kickData[i];
      if (!this.checkCollision(this.currentPiece.x + kx, this.currentPiece.y - ky, newShape)) {
        this.currentPiece.x += kx;
        this.currentPiece.y -= ky;
        this.currentPiece.rotation = toRotation;
        this.currentPiece.shape = newShape;
        this.lastMoveWasRotate = true;
        this.lastKickIndex = i;

        const tSpinState = this.detectTSpin();
        this.onRotate?.(tSpinState !== 'none');

        if (wasOnGround || this.isTouchingGround()) {
          this.lockMovements++;
        }

        this.updateLockDelay();
        return true;
      }
    }
    return false;
  }

  rotate180(): boolean {
    if (!this.currentPiece || this.isGameOver || this.paused || this.currentPiece.type === 'O') {
      return false;
    }

    const wasOnGround = this.isTouchingGround();
    const fromRotation = this.currentPiece.rotation;
    const toRotation = (fromRotation + 2) % 4;
    const newShape = SHAPES[this.currentPiece.type][toRotation];
    const kickKey = `${fromRotation}-${toRotation}`;
    const kickData = WALL_KICK_180[kickKey] || [[0, 0]];

    for (let i = 0; i < kickData.length; i++) {
      const [kx, ky] = kickData[i];
      if (!this.checkCollision(this.currentPiece.x + kx, this.currentPiece.y - ky, newShape)) {
        this.currentPiece.x += kx;
        this.currentPiece.y -= ky;
        this.currentPiece.rotation = toRotation;
        this.currentPiece.shape = newShape;
        this.lastMoveWasRotate = true;
        this.lastKickIndex = i;
        this.onRotate?.(false);

        if (wasOnGround || this.isTouchingGround()) {
          this.lockMovements++;
        }

        this.updateLockDelay();
        return true;
      }
    }
    return false;
  }

  hardDrop() {
    if (!this.currentPiece || this.isGameOver || this.paused) return;
    this.clearLockDelay();
    const fromY = this.currentPiece.y;
    let dropped = 0;

    while (
      !this.checkCollision(this.currentPiece.x, this.currentPiece.y + 1, this.currentPiece.shape)
    ) {
      this.currentPiece.y++;
      dropped++;
      this.lastMoveWasRotate = false;
    }

    this.score += dropped * 2;
    const pieceSnapshot: Piece = {
      ...this.currentPiece,
      shape: this.currentPiece.shape.map((r) => [...r]),
    };

    this.onHardDrop?.({
      piece: pieceSnapshot,
      fromY,
      toY: this.currentPiece.y,
    });

    this.lockPiece();
  }

  getGhostY(): number {
    if (!this.currentPiece) return 0;
    let ghostY = this.currentPiece.y;
    while (!this.checkCollision(this.currentPiece.x, ghostY + 1, this.currentPiece.shape)) {
      ghostY++;
    }
    return ghostY;
  }

  private isCellOccupied(x: number, y: number): boolean {
    return x < 0 || x >= COLS || y >= ROWS || (y >= 0 && this.grid[y][x] !== null);
  }

  private detectTSpin(): 'none' | 'mini' | 'full' {
    if (!this.currentPiece || this.currentPiece.type !== 'T' || !this.lastMoveWasRotate) {
      return 'none';
    }

    const { x, y, rotation } = this.currentPiece;
    const tl = this.isCellOccupied(x, y);
    const tr = this.isCellOccupied(x + 2, y);
    const bl = this.isCellOccupied(x, y + 2);
    const br = this.isCellOccupied(x + 2, y + 2);

    const occupiedCount = [tl, tr, bl, br].filter(Boolean).length;
    if (occupiedCount < 3) return 'none';

    // Front corners depend on T orientation
    let frontCount = 0;
    if (rotation === 0) frontCount = (tl ? 1 : 0) + (tr ? 1 : 0);
    else if (rotation === 1) frontCount = (tr ? 1 : 0) + (br ? 1 : 0);
    else if (rotation === 2) frontCount = (bl ? 1 : 0) + (br ? 1 : 0);
    else frontCount = (tl ? 1 : 0) + (bl ? 1 : 0);

    // 5th SRS kick test (index 4) upgrades Mini T-Spin to Full T-Spin
    if (frontCount === 2 || this.lastKickIndex === 4) {
      return 'full';
    }
    return 'mini';
  }

  private lockPiece() {
    if (!this.currentPiece || this.isGameOver) return;
    this.clearLockDelay();

    const piece = this.currentPiece;
    const tSpinState = this.detectTSpin();
    const lockedCells: LockCell[] = [];
    let allAboveBoard = true;

    piece.shape.forEach((row, rIdx) => {
      row.forEach((cell, cIdx) => {
        if (cell) {
          const y = piece.y + rIdx;
          const x = piece.x + cIdx;
          if (y >= 0 && y < ROWS) {
            this.grid[y][x] = piece.type;
            lockedCells.push({ x, y, color: COLORS[piece.type] });
            allAboveBoard = false;
          }
        }
      });
    });

    this.piecesPlaced++;
    this.onLock?.();
    this.onLockCells?.(lockedCells);

    if (allAboveBoard) {
      this.triggerGameOver();
      return;
    }

    const clearedCount = this.clearLines(tSpinState, piece.type);

    // Guideline Battle Rule: incoming garbage only rises on non-clearing placements
    if (clearedCount === 0) {
      this.applyGarbage();
    }

    if (!this.isGameOver) {
      this.spawnPiece();
    }
  }

  private clearLines(tSpinState: 'none' | 'mini' | 'full', pieceType: PieceType): number {
    const linesToClear: number[] = [];
    for (let y = 0; y < ROWS; y++) {
      if (this.grid[y].every((cell) => cell !== null)) {
        linesToClear.push(y);
      }
    }

    const count = linesToClear.length;
    const isTSpin = tSpinState === 'full';
    const isTSpinMini = tSpinState === 'mini';

    if (count > 0) {
      this.linesCleared += count;
      this.level = Math.floor(this.linesCleared / 10) + 1;

      // Remove cleared rows from bottom to top or splice top-down safely
      linesToClear.forEach((rowIdx) => {
        this.grid.splice(rowIdx, 1);
        this.grid.unshift(Array(COLS).fill(null));
      });

      this.combo++;
      if (this.combo > this.maxCombo) {
        this.maxCombo = this.combo;
      }

      const isPerfectClear = this.grid.every((row) => row.every((cell) => cell === null));
      if (isPerfectClear) this.perfectClears++;
      if (count === 4) this.tetrises++;
      if (isTSpin || isTSpinMini) this.tSpins++;

      const { attack, scoreGain, wasB2B } = this.calculateAttackAndScore(
        count,
        isTSpin,
        isTSpinMini,
        isPerfectClear
      );

      this.score += scoreGain;
      this.onClear?.(count);
      this.onClearEvent?.({
        lines: count,
        isTSpin,
        isTSpinMini,
        isB2B: wasB2B,
        b2bCount: this.b2bCount,
        combo: this.combo,
        isPerfectClear,
        attack,
        clearedRows: linesToClear,
        pieceType,
        scoreGain,
      });
    } else {
      this.combo = -1;
      if (isTSpin || isTSpinMini) {
        const scoreGain = (isTSpin ? 400 : 100) * this.level;
        this.score += scoreGain;
        this.onClearEvent?.({
          lines: 0,
          isTSpin,
          isTSpinMini,
          isB2B: false,
          b2bCount: this.b2bCount,
          combo: -1,
          isPerfectClear: false,
          attack: 0,
          clearedRows: [],
          pieceType,
          scoreGain,
        });
      }
    }

    return count;
  }

  private calculateAttackAndScore(
    lines: number,
    isTSpin: boolean,
    isTSpinMini: boolean,
    isPerfectClear: boolean
  ): { attack: number; scoreGain: number; wasB2B: boolean } {
    let baseAttack = 0;
    let baseScore = 0;

    if (isTSpin) {
      if (lines === 1) {
        baseAttack = 2;
        baseScore = 800;
      } else if (lines === 2) {
        baseAttack = 4;
        baseScore = 1200;
      } else if (lines === 3) {
        baseAttack = 6;
        baseScore = 1600;
      }
    } else if (isTSpinMini) {
      if (lines === 1) {
        baseAttack = 0;
        baseScore = 200;
      } else if (lines === 2) {
        baseAttack = 1;
        baseScore = 400;
      }
    } else {
      if (lines === 1) {
        baseAttack = 0;
        baseScore = 100;
      } else if (lines === 2) {
        baseAttack = 1;
        baseScore = 300;
      } else if (lines === 3) {
        baseAttack = 2;
        baseScore = 500;
      } else if (lines === 4) {
        baseAttack = 4;
        baseScore = 800;
      }
    }

    const isDifficult = lines === 4 || (lines > 0 && (isTSpin || isTSpinMini));
    let wasB2B = false;

    if (isDifficult) {
      if (this.b2b) {
        wasB2B = true;
        this.b2bCount++;
        baseAttack += 1;
        baseScore = Math.round(baseScore * 1.5);
      } else {
        this.b2b = true;
        this.b2bCount = 1;
      }
    } else if (lines > 0) {
      this.b2b = false;
      this.b2bCount = 0;
    }

    if (isPerfectClear) {
      baseAttack += 10;
      baseScore += 3500;
    }

    if (this.combo > 0) {
      const comboTable = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 5];
      baseAttack += comboTable[Math.min(this.combo, comboTable.length - 1)];
      baseScore += 50 * this.combo;
    }

    const totalScoreGain = baseScore * this.level;
    const rawAttack = baseAttack;
    let remainingAttack = baseAttack;

    // Cancel pending incoming garbage first
    while (remainingAttack > 0 && this.garbageQueue.length > 0) {
      if (this.garbageQueue[0] <= remainingAttack) {
        remainingAttack -= this.garbageQueue.shift()!;
      } else {
        this.garbageQueue[0] -= remainingAttack;
        remainingAttack = 0;
      }
    }

    if (remainingAttack > 0) {
      this.attackSent += remainingAttack;
      this.onAttack?.(remainingAttack);
    }

    return {
      attack: rawAttack,
      scoreGain: totalScoreGain,
      wasB2B,
    };
  }

  receiveGarbage(lines: number) {
    if (lines <= 0 || this.isGameOver) return;
    this.garbageQueue.push(lines);
    this.onGarbageReceived?.(lines);
  }

  getTotalPendingGarbage(): number {
    return this.garbageQueue.reduce((sum, n) => sum + n, 0);
  }

  forceGameOver() {
    this.isGameOver = true;
    this.clearLockDelay();
  }

  markVictory() {
    this.isVictory = true;
    this.isGameOver = true;
    this.clearLockDelay();
  }

  getSyncSnapshot() {
    return {
      grid: this.grid,
      currentPiece: this.currentPiece,
      holdPiece: this.holdPiece,
      canHold: this.canHold,
      nextQueue: this.nextQueue,
      score: this.score,
      level: this.level,
      linesCleared: this.linesCleared,
      piecesPlaced: this.piecesPlaced,
      attackSent: this.attackSent,
      combo: this.combo,
      maxCombo: this.maxCombo,
      isGameOver: this.isGameOver,
      b2b: this.b2b,
      b2bCount: this.b2bCount,
      tSpins: this.tSpins,
      tetrises: this.tetrises,
      garbageQueue: this.garbageQueue,
    };
  }

  applyRemoteState(s: ReturnType<TetrisEngine['getSyncSnapshot']>) {
    this.grid = s.grid;
    this.currentPiece = s.currentPiece;
    this.holdPiece = s.holdPiece;
    if (typeof s.canHold === 'boolean') this.canHold = s.canHold;
    this.nextQueue = s.nextQueue;
    this.score = s.score ?? 0;
    if (typeof s.level === 'number') this.level = s.level;
    this.linesCleared = s.linesCleared ?? 0;
    if (typeof s.piecesPlaced === 'number') this.piecesPlaced = s.piecesPlaced;
    if (typeof s.attackSent === 'number') this.attackSent = s.attackSent;
    this.combo = s.combo ?? -1;
    if (typeof s.maxCombo === 'number') this.maxCombo = s.maxCombo;
    this.isGameOver = Boolean(s.isGameOver);
    this.b2b = Boolean(s.b2b);
    if (typeof s.b2bCount === 'number') this.b2bCount = s.b2bCount;
    if (typeof s.tSpins === 'number') this.tSpins = s.tSpins;
    if (typeof s.tetrises === 'number') this.tetrises = s.tetrises;
    this.garbageQueue = s.garbageQueue ?? [];
  }

  private applyGarbage() {
    if (this.garbageQueue.length === 0) return;

    let budget = MAX_GARBAGE_PER_TURN;
    let appliedTotal = 0;

    while (budget > 0 && this.garbageQueue.length > 0) {
      const batch = Math.min(this.garbageQueue[0], budget);
      this.garbageQueue[0] -= batch;
      if (this.garbageQueue[0] <= 0) {
        this.garbageQueue.shift();
      }
      budget -= batch;

      const holeX = Math.floor(Math.random() * COLS);

      for (let i = 0; i < batch; i++) {
        // Check if top row has any blocks that would be pushed out -> Top Out
        const pushedOut = this.grid.shift();
        const newRow = Array(COLS).fill('G');
        newRow[holeX] = null;
        this.grid.push(newRow);
        appliedTotal++;

        if (pushedOut && pushedOut.some((cell) => cell !== null)) {
          this.onGarbageApplied?.(appliedTotal);
          this.triggerGameOver();
          return;
        }
      }
    }

    if (appliedTotal > 0) {
      this.onGarbageApplied?.(appliedTotal);
    }
  }
}
