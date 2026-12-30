import type { TetrisEngine } from './engine';
import {
  COLS,
  ROWS,
  SHAPES,
  AI_DIFFICULTIES,
  type AIDifficulty,
  type PieceType,
} from './constants';

export interface AIPlan {
  targetX: number;
  targetRotation: number;
  useHold: boolean;
}

export class TetrisAI {
  private static evaluateGrid(
    grid: (string | null)[][],
    linesCleared: number,
    landingHeight: number,
    difficulty: AIDifficulty
  ): number {
    const heights = this.getHeights(grid);
    const aggregateHeight = heights.reduce((sum, h) => sum + h, 0);
    const maxHeight = Math.max(...heights);
    const holes = this.countHoles(grid, heights);
    const bumpiness = this.getBumpiness(heights);
    const rowTransitions = this.countRowTransitions(grid);
    const colTransitions = this.countColTransitions(grid);
    const wells = this.countWells(heights);

    // Reward multi-line clears (especially Tetris) more on harder difficulties
    let lineBonus = linesCleared * 0.76;
    if (difficulty === 'hard' || difficulty === 'master') {
      if (linesCleared === 4) lineBonus = 4.6;
      else if (linesCleared === 3) lineBonus = 2.1;
      else if (linesCleared === 2) lineBonus = 1.25;
      else if (linesCleared === 1 && maxHeight < 11) lineBonus = 0.25; // Avoid wasting stack on singles when safe
    }

    const dangerPenalty = maxHeight > 14 ? (maxHeight - 14) * -0.9 : 0;

    return (
      -0.45 * landingHeight +
      -0.38 * aggregateHeight +
      lineBonus +
      -0.78 * holes +
      -0.22 * bumpiness +
      -0.18 * rowTransitions +
      -0.28 * colTransitions +
      -0.25 * wells +
      dangerPenalty
    );
  }

  private static getHeights(grid: (string | null)[][]): number[] {
    const heights = Array(COLS).fill(0);
    for (let x = 0; x < COLS; x++) {
      for (let y = 0; y < ROWS; y++) {
        if (grid[y][x] !== null) {
          heights[x] = ROWS - y;
          break;
        }
      }
    }
    return heights;
  }

  private static countHoles(grid: (string | null)[][], heights: number[]): number {
    let holes = 0;
    for (let x = 0; x < COLS; x++) {
      for (let y = ROWS - heights[x]; y < ROWS; y++) {
        if (grid[y][x] === null) {
          holes++;
        }
      }
    }
    return holes;
  }

  private static getBumpiness(heights: number[]): number {
    let bumpiness = 0;
    for (let i = 0; i < heights.length - 1; i++) {
      bumpiness += Math.abs(heights[i] - heights[i + 1]);
    }
    return bumpiness;
  }

  private static countRowTransitions(grid: (string | null)[][]): number {
    let transitions = 0;
    for (let y = 0; y < ROWS; y++) {
      let prevFilled = true; // left wall
      for (let x = 0; x < COLS; x++) {
        const filled = grid[y][x] !== null;
        if (filled !== prevFilled) transitions++;
        prevFilled = filled;
      }
      if (!prevFilled) transitions++; // right wall
    }
    return transitions;
  }

  private static countColTransitions(grid: (string | null)[][]): number {
    let transitions = 0;
    for (let x = 0; x < COLS; x++) {
      let prevFilled = false; // open top
      for (let y = 0; y < ROWS; y++) {
        const filled = grid[y][x] !== null;
        if (filled !== prevFilled) transitions++;
        prevFilled = filled;
      }
      if (!prevFilled) transitions++; // floor
    }
    return transitions;
  }

  private static countWells(heights: number[]): number {
    let wellSum = 0;
    for (let x = 0; x < COLS; x++) {
      const left = x === 0 ? ROWS : heights[x - 1];
      const right = x === COLS - 1 ? ROWS : heights[x + 1];
      const depth = Math.min(left, right) - heights[x];
      if (depth >= 2) {
        wellSum += (depth * (depth + 1)) / 2;
      }
    }
    return wellSum;
  }

  private static findBestForPiece(
    engine: TetrisEngine,
    type: PieceType,
    difficulty: AIDifficulty
  ): { x: number; rotation: number; score: number } | null {
    const config = AI_DIFFICULTIES[difficulty];
    let bestScore = -Infinity;
    let bestMove: { x: number; rotation: number; score: number } | null = null;
    const uniqueRotations = type === 'O' ? 1 : SHAPES[type].length;

    for (let rotation = 0; rotation < uniqueRotations; rotation++) {
      const shape = SHAPES[type][rotation];

      for (let x = -2; x < COLS; x++) {
        const startY = type === 'I' ? -1 : 0;
        if (engine.checkCollision(x, startY, shape)) continue;

        let y = startY;
        while (!engine.checkCollision(x, y + 1, shape)) {
          y++;
        }

        const tempGrid = engine.grid.map((row) => [...row]);
        let valid = true;
        let minPlacedY = ROWS;
        let maxPlacedY = 0;

        for (let r = 0; r < shape.length; r++) {
          for (let c = 0; c < shape[r].length; c++) {
            if (shape[r][c]) {
              const ny = y + r;
              const nx = x + c;
              if (ny < 0) {
                valid = false;
              } else if (ny < ROWS && nx >= 0 && nx < COLS) {
                tempGrid[ny][nx] = type;
                minPlacedY = Math.min(minPlacedY, ny);
                maxPlacedY = Math.max(maxPlacedY, ny);
              }
            }
          }
        }
        if (!valid) continue;

        let linesCleared = 0;
        for (let r = 0; r < ROWS; r++) {
          if (tempGrid[r].every((cell) => cell !== null)) {
            tempGrid.splice(r, 1);
            tempGrid.unshift(Array(COLS).fill(null));
            linesCleared++;
          }
        }

        const landingHeight = ROWS - (minPlacedY + maxPlacedY) / 2;
        const rawScore = this.evaluateGrid(tempGrid, linesCleared, landingHeight, difficulty);
        const noisyScore =
          config.noise > 0 ? rawScore + (Math.random() - 0.5) * config.noise : rawScore;

        if (noisyScore > bestScore) {
          bestScore = noisyScore;
          bestMove = { x, rotation, score: noisyScore };
        }
      }
    }

    return bestMove;
  }

  static planMove(engine: TetrisEngine, difficulty: AIDifficulty): AIPlan | null {
    if (!engine.currentPiece) return null;
    const config = AI_DIFFICULTIES[difficulty];

    const currentBest = this.findBestForPiece(engine, engine.currentPiece.type, difficulty);
    let chosen: AIPlan | null = currentBest
      ? {
          targetX: currentBest.x,
          targetRotation: currentBest.rotation,
          useHold: false,
        }
      : null;

    if (config.useHold && engine.canHold) {
      const holdCandidate = engine.holdPiece ?? engine.nextQueue[0];
      if (holdCandidate && holdCandidate !== engine.currentPiece.type) {
        const holdBest = this.findBestForPiece(engine, holdCandidate, difficulty);
        if (holdBest && (!currentBest || holdBest.score > currentBest.score + 0.6)) {
          chosen = {
            targetX: holdBest.x,
            targetRotation: holdBest.rotation,
            useHold: true,
          };
        }
      }
    }

    return chosen;
  }

  // Execute a single human-like movement step toward the target plan. Returns true when piece is locked.
  static executeStep(engine: TetrisEngine, plan: AIPlan): boolean {
    if (!engine.currentPiece || engine.isGameOver) return true;

    if (plan.useHold && engine.canHold) {
      engine.hold();
      plan.useHold = false;
      return false;
    }

    const currentRot = engine.currentPiece.rotation;
    if (currentRot !== plan.targetRotation) {
      const cwSteps = (plan.targetRotation - currentRot + 4) % 4;
      const rotated = cwSteps === 3 ? engine.rotate(false) : engine.rotate(true);
      if (rotated) return false;
      // Fallback if rotation was blocked at current x: try moving horizontally first
    }

    if (engine.currentPiece.x < plan.targetX) {
      if (engine.move(1, 0)) return false;
    } else if (engine.currentPiece.x > plan.targetX) {
      if (engine.move(-1, 0)) return false;
    }

    // Re-check rotation once x is aligned
    if (engine.currentPiece.rotation !== plan.targetRotation) {
      const cwSteps = (plan.targetRotation - engine.currentPiece.rotation + 4) % 4;
      if (cwSteps === 3 ? engine.rotate(false) : engine.rotate(true)) {
        return false;
      }
    }

    engine.hardDrop();
    return true;
  }
}
