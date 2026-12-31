import React, { useEffect, useRef, useImperativeHandle, forwardRef, useState } from 'react';
import type { TetrisEngine, ClearEvent, HardDropEvent, LockCell } from '../engine';
import type { PieceType } from '../constants';
import type { LiveCoachPrompt } from '../tutorial';
import { BLOCK_SIZE, COLS, ROWS, COLORS, GLOW_COLORS, SHAPES } from '../constants';

export interface BoardFxHandle {
  triggerHardDrop: (evt: HardDropEvent) => void;
  triggerClear: (evt: ClearEvent) => void;
  triggerLock: (cells: LockCell[]) => void;
  triggerGarbageHit: (lines: number) => void;
  triggerMilestone: (title: string, sub: string, accent: string) => void;
  resetFx: () => void;
}

interface MobileOpponentInfo {
  engine: TetrisEngine;
  title: string;
}

export interface BoardGoalProgress {
  current: number;
  target: number;
  unitLabel: string;
  finalLabel: string;
  accent?: 'cyan' | 'purple';
}

interface TetrisBoardProps {
  engine: TetrisEngine;
  title: string;
  subtitle?: string;
  isBattle: boolean;
  elapsedSec: number;
  sprintTarget?: number;
  goalProgress?: BoardGoalProgress;
  isCompact?: boolean;
  countdown?: number | null;
  mobileOpponent?: MobileOpponentInfo;
  targetCells?: Array<{ x: number; y: number }>;
  livePrompt?: LiveCoachPrompt | null;
  hideWatermark?: boolean;
  clearOverlay?: React.ReactNode;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface DropTrail {
  x: number;
  fromY: number;
  toY: number;
  color: string;
  createdAt: number;
}

interface RowFlash {
  y: number;
  color: string;
  createdAt: number;
}

interface LockFlash {
  cells: LockCell[];
  createdAt: number;
}

interface CalloutItem {
  id: number;
  title: string;
  sub?: string;
  accent: string;
  createdAt: number;
}

interface MilestoneBanner {
  id: number;
  title: string;
  sub: string;
  accent: string;
}

// Precisely crop a piece shape to its non-empty bounding box so previews sit dead-center
function getTrimmedShape(type: PieceType): number[][] {
  const shape = SHAPES[type][0];
  let minR = shape.length;
  let maxR = -1;
  let minC = shape[0].length;
  let maxC = -1;

  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c]) {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
    }
  }

  const trimmed: number[][] = [];
  for (let r = minR; r <= maxR; r++) {
    trimmed.push(shape[r].slice(minC, maxC + 1));
  }
  return trimmed;
}

const PiecePreview: React.FC<{
  type: PieceType | null;
  dimmed?: boolean;
  size?: number;
}> = ({ type, dimmed = false, size = 15 }) => {
  if (!type) {
    return <div className="mini-grid empty" />;
  }

  const shape = getTrimmedShape(type);
  const color = COLORS[type];
  const glow = GLOW_COLORS[type];

  return (
    <div className={`mini-grid ${dimmed ? 'dimmed' : ''}`}>
      <div
        className="mini-piece"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${shape[0].length}, ${size}px)`,
          gridTemplateRows: `repeat(${shape.length}, ${size}px)`,
          gap: '2px',
        }}
      >
        {shape.map((row, y) =>
          row.map((cell, x) => (
            <div
              key={`${x}-${y}`}
              className={cell ? 'mini-cell' : 'mini-cell-empty'}
              style={
                cell
                  ? {
                      width: size,
                      height: size,
                      background: dimmed
                        ? '#555b6e'
                        : `linear-gradient(145deg, ${color}, ${color}bb)`,
                      boxShadow: dimmed
                        ? 'none'
                        : `inset 2px 2px 0 rgba(255,255,255,0.35), inset -2px -2px 0 rgba(0,0,0,0.35), 0 0 8px ${glow}`,
                    }
                  : { width: size, height: size }
              }
            />
          ))
        )}
      </div>
    </div>
  );
};

function drawStyledBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  isGarbage = false,
  alpha = 1,
  darken = 0
) {
  if (y < 0) return;
  const px = x * BLOCK_SIZE;
  const py = y * BLOCK_SIZE;
  const pad = 1;
  const sz = BLOCK_SIZE - pad * 2;

  ctx.save();
  ctx.globalAlpha = alpha;

  const grad = ctx.createLinearGradient(px, py, px, py + BLOCK_SIZE);
  if (isGarbage) {
    grad.addColorStop(0, '#7a8296');
    grad.addColorStop(1, '#484f61');
  } else {
    grad.addColorStop(0, color);
    grad.addColorStop(1, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(px + pad, py + pad, sz, sz);

  if (darken > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.65, darken)})`;
    ctx.fillRect(px + pad, py + pad, sz, sz);
  }

  // Glossy top/left bevel
  ctx.fillStyle = isGarbage ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.4)';
  ctx.fillRect(px + pad, py + pad, sz, 3);
  ctx.fillRect(px + pad, py + pad, 3, sz);

  // Crisp bottom/right shadow bevel
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(px + pad, py + BLOCK_SIZE - pad - 3, sz, 3);
  ctx.fillRect(px + BLOCK_SIZE - pad - 3, py + pad, 3, sz);

  // Inner crystalline highlight
  ctx.fillStyle = isGarbage ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.16)';
  ctx.fillRect(px + 6, py + 6, BLOCK_SIZE - 12, BLOCK_SIZE - 12);

  ctx.restore();
}

const MiniOpponentCanvas: React.FC<{ engine: TetrisEngine; title: string }> = ({
  engine,
  title,
}) => {
  const miniRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let rafId: number;
    const cell = 6;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = miniRef.current;
    if (canvas) {
      canvas.width = COLS * cell * dpr;
      canvas.height = ROWS * cell * dpr;
    }

    const drawMini = () => {
      const c = miniRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = '#070a16';
          ctx.fillRect(0, 0, COLS * cell, ROWS * cell);

          for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
              const v = engine.grid[y][x];
              if (v) {
                ctx.fillStyle = v === 'G' ? '#6c748a' : COLORS[v as PieceType] || '#888';
                ctx.fillRect(x * cell, y * cell, cell - 0.5, cell - 0.5);
              }
            }
          }

          if (engine.currentPiece && !engine.isGameOver) {
            ctx.fillStyle = COLORS[engine.currentPiece.type];
            engine.currentPiece.shape.forEach((row, rIdx) => {
              row.forEach((val, cIdx) => {
                if (val) {
                  const py = engine.currentPiece!.y + rIdx;
                  const px = engine.currentPiece!.x + cIdx;
                  if (py >= 0) {
                    ctx.fillRect(px * cell, py * cell, cell - 0.5, cell - 0.5);
                  }
                }
              });
            });
          }

          if (engine.isGameOver) {
            ctx.fillStyle = 'rgba(255, 51, 85, 0.35)';
            ctx.fillRect(0, 0, COLS * cell, ROWS * cell);
          }
        }
      }
      rafId = requestAnimationFrame(drawMini);
    };

    rafId = requestAnimationFrame(drawMini);
    return () => cancelAnimationFrame(rafId);
  }, [engine]);

  const pendingGarbage = engine.getTotalPendingGarbage();

  return (
    <div className={`panel-box mobile-opponent-box ${pendingGarbage > 0 ? 'under-attack' : ''}`}>
      <div className="panel-label mobile-opp-title" title={title}>
        {title}
      </div>
      <div className="mobile-opp-stage">
        <div
          className="mobile-opp-garbage-track"
          title={`Opponent incoming garbage: ${pendingGarbage}`}
        >
          <div
            className={`mobile-opp-garbage-fill ${pendingGarbage >= 8 ? 'danger' : ''}`}
            style={{ height: `${Math.min(100, (pendingGarbage / 20) * 100)}%` }}
          />
        </div>
        <canvas ref={miniRef} className="mobile-opp-canvas" />
      </div>
      <div className="mobile-opp-meta">
        <span className="mobile-opp-lines">{engine.linesCleared}L</span>
        {pendingGarbage > 0 && (
          <span className={`mobile-opp-atk ${pendingGarbage >= 8 ? 'danger' : ''}`}>
            +{pendingGarbage}
          </span>
        )}
      </div>
    </div>
  );
};

const TetrisBoard = forwardRef<BoardFxHandle, TetrisBoardProps>(
  (
    {
      engine,
      title,
      subtitle,
      isBattle,
      elapsedSec,
      sprintTarget,
      goalProgress,
      isCompact = false,
      countdown,
      mobileOpponent,
      targetCells,
      livePrompt,
      hideWatermark = false,
      clearOverlay,
    },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const elapsedSecRef = useRef<number>(elapsedSec);
    const goalProgressRef = useRef<BoardGoalProgress | undefined>(goalProgress);
    const targetCellsRef = useRef<Array<{ x: number; y: number }>>(targetCells ?? []);
    useEffect(() => {
      elapsedSecRef.current = elapsedSec;
    }, [elapsedSec]);
    useEffect(() => {
      goalProgressRef.current = goalProgress;
    }, [goalProgress]);
    useEffect(() => {
      targetCellsRef.current = targetCells ?? [];
    }, [targetCells]);
    const particlesRef = useRef<Particle[]>([]);
    const trailsRef = useRef<DropTrail[]>([]);
    const rowFlashesRef = useRef<RowFlash[]>([]);
    const lockFlashesRef = useRef<LockFlash[]>([]);
    const bounceRef = useRef<number>(0);
    const shakeRef = useRef<number>(0);
    const calloutIdRef = useRef<number>(1);
    const [callouts, setCallouts] = useState<CalloutItem[]>([]);
    const [milestoneBanner, setMilestoneBanner] = useState<MilestoneBanner | null>(null);
    const milestoneTimerRef = useRef<number | null>(null);

    const pushCallout = (titleText: string, subText: string | undefined, accent: string) => {
      const id = calloutIdRef.current++;
      const item: CalloutItem = {
        id,
        title: titleText,
        sub: subText,
        accent,
        createdAt: performance.now(),
      };
      setCallouts((prev) => [...prev.slice(-2), item]);
      window.setTimeout(() => {
        setCallouts((prev) => prev.filter((c) => c.id !== id));
      }, 1350);
    };

    useImperativeHandle(ref, () => ({
      triggerHardDrop(evt: HardDropEvent) {
        const now = performance.now();
        const color = COLORS[evt.piece.type];
        const colTops = new Map<number, number>();
        evt.piece.shape.forEach((row, rIdx) => {
          row.forEach((cell, cIdx) => {
            if (cell) {
              const col = evt.piece.x + cIdx;
              const prev = colTops.get(col);
              if (prev === undefined || rIdx < prev) {
                colTops.set(col, rIdx);
              }
            }
          });
        });

        colTops.forEach((rIdx, col) => {
          trailsRef.current.push({
            x: col,
            fromY: Math.max(0, evt.fromY + rIdx),
            toY: evt.toY + rIdx + 1,
            color,
            createdAt: now,
          });
        });

        const dist = evt.toY - evt.fromY;
        if (dist >= 2) {
          bounceRef.current = Math.min(7, 2.5 + dist * 0.25);
        }
      },

      triggerLock(cells: LockCell[]) {
        lockFlashesRef.current.push({
          cells,
          createdAt: performance.now(),
        });
      },

      triggerClear(evt: ClearEvent) {
        const now = performance.now();
        const accentColor = evt.isPerfectClear
          ? '#ffd600'
          : evt.surgeReleased > 0
            ? '#ff9500'
            : evt.isTSpin || evt.isTSpinMini
              ? '#d966ff'
              : evt.isAllSpin
                ? COLORS[evt.pieceType]
                : evt.lines >= 4
                  ? '#00e5ff'
                  : '#ffffff';

        evt.clearedRows.forEach((rowIdx) => {
          rowFlashesRef.current.push({
            y: rowIdx,
            color: accentColor,
            createdAt: now,
          });

          for (let c = 0; c < COLS; c++) {
            const count = evt.lines >= 4 || evt.isTSpin || evt.surgeReleased > 0 ? 4 : 2;
            for (let k = 0; k < count; k++) {
              const angle = (Math.random() - 0.5) * Math.PI * 1.4 - Math.PI / 2;
              const speed = 1.6 + Math.random() * 4.5;
              particlesRef.current.push({
                x: (c + 0.5) * BLOCK_SIZE,
                y: (rowIdx + 0.5) * BLOCK_SIZE,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1.2,
                size: 3 + Math.random() * 4.5,
                color: Math.random() < 0.3 ? '#ffffff' : COLORS[evt.pieceType],
                life: 1,
                maxLife: 420 + Math.random() * 280,
              });
            }
          }
        });

        if (evt.lines >= 4 || evt.isTSpin || evt.isPerfectClear || evt.surgeReleased > 0) {
          shakeRef.current = Math.max(
            shakeRef.current,
            evt.isPerfectClear || evt.surgeReleased > 0 ? 9 : 5
          );
        }

        let mainLabel = '';
        if (evt.isPerfectClear) {
          mainLabel = 'PERFECT CLEAR!';
        } else if (evt.surgeReleased > 0) {
          mainLabel = `⚡ SURGE +${evt.surgeReleased}!`;
        } else if (evt.isTSpin) {
          const names = ['T-SPIN', 'T-SPIN SINGLE', 'T-SPIN DOUBLE', 'T-SPIN TRIPLE'];
          mainLabel = names[evt.lines] || 'T-SPIN';
        } else if (evt.isTSpinMini) {
          mainLabel = evt.lines > 0 ? `T-SPIN MINI ${evt.lines === 2 ? 'DOUBLE' : 'SINGLE'}` : 'T-SPIN MINI';
        } else if (evt.isAllSpin) {
          const lineWord =
            evt.lines === 1
              ? 'SINGLE'
              : evt.lines === 2
                ? 'DOUBLE'
                : evt.lines === 3
                  ? 'TRIPLE'
                  : evt.lines >= 4
                    ? 'QUAD'
                    : '';
          mainLabel = `${evt.pieceType}-SPIN MINI${lineWord ? ` ${lineWord}` : ''}`;
        } else if (evt.lines === 4) {
          mainLabel = 'TETRIS!';
        } else if (evt.lines === 3) {
          mainLabel = 'TRIPLE';
        } else if (evt.lines === 2) {
          mainLabel = 'DOUBLE';
        }

        const subParts: string[] = [];
        if (evt.isB2B) {
          subParts.push(evt.b2bCount >= 4 ? `⚡ SURGE ×${evt.b2bCount}` : `B2B ×${evt.b2bCount}`);
        }
        if (evt.combo > 0) subParts.push(`${evt.combo} COMBO`);
        if (evt.attack > 0 && isBattle) {
          const multTag = evt.attackMultiplier > 1 ? ` (×${evt.attackMultiplier})` : '';
          subParts.push(`+${evt.attack} ATK${multTag}`);
        }

        if (mainLabel || subParts.length > 0) {
          pushCallout(
            mainLabel || `${evt.combo} COMBO!`,
            mainLabel ? subParts.join(' · ') || undefined : isBattle && evt.attack > 0 ? `+${evt.attack} ATK` : undefined,
            accentColor
          );
        }
      },

      triggerGarbageHit(lines: number) {
        shakeRef.current = Math.min(12, 4 + lines * 1.4);
      },

      triggerMilestone(titleText: string, subText: string, accent: string) {
        if (milestoneTimerRef.current !== null) {
          window.clearTimeout(milestoneTimerRef.current);
        }
        const id = calloutIdRef.current++;
        setMilestoneBanner({ id, title: titleText, sub: subText, accent });
        milestoneTimerRef.current = window.setTimeout(() => {
          setMilestoneBanner(null);
          milestoneTimerRef.current = null;
        }, 1850);
      },

      resetFx() {
        particlesRef.current = [];
        trailsRef.current = [];
        rowFlashesRef.current = [];
        lockFlashesRef.current = [];
        bounceRef.current = 0;
        shakeRef.current = 0;
        setCallouts([]);
        setMilestoneBanner(null);
        if (milestoneTimerRef.current !== null) {
          window.clearTimeout(milestoneTimerRef.current);
          milestoneTimerRef.current = null;
        }
      },
    }));

    // HiDPI crisp canvas rendering (sharp on QHD / 4K / Retina mobile)
    useEffect(() => {
      const logicalW = COLS * BLOCK_SIZE;
      const logicalH = ROWS * BLOCK_SIZE;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const canvas = canvasRef.current;
      if (canvas) {
        canvas.width = Math.round(logicalW * dpr);
        canvas.height = Math.round(logicalH * dpr);
      }

      let animationFrameId: number;
      let lastTime = performance.now();

      const render = (now: number) => {
        const dt = Math.min(50, now - lastTime);
        lastTime = now;

        const c = canvasRef.current;
        if (c) {
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            if (bounceRef.current > 0.05) {
              bounceRef.current *= Math.pow(0.84, dt / 16);
            } else {
              bounceRef.current = 0;
            }
            if (shakeRef.current > 0.05) {
              shakeRef.current *= Math.pow(0.82, dt / 16);
            } else {
              shakeRef.current = 0;
            }

            if (frameRef.current) {
              const sx = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current * 2 : 0;
              const sy =
                bounceRef.current +
                (shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current * 1.5 : 0);
              frameRef.current.style.transform =
                sx === 0 && sy === 0 ? 'none' : `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
            }

            // 1. Background
            ctx.fillStyle = '#080c1a';
            ctx.fillRect(0, 0, logicalW, logicalH);

            // Subtle top danger zone tint
            const danger = engine.isDangerState();
            if (danger) {
              const pulse = 0.08 + 0.08 * Math.sin(now / 150);
              const dangerGrad = ctx.createLinearGradient(0, 0, 0, BLOCK_SIZE * 5);
              dangerGrad.addColorStop(0, `rgba(255, 51, 85, ${pulse + 0.08})`);
              dangerGrad.addColorStop(1, 'rgba(255, 51, 85, 0)');
              ctx.fillStyle = dangerGrad;
              ctx.fillRect(0, 0, logicalW, BLOCK_SIZE * 5);
            }

            // 2. Crisp 10x20 grid lines
            ctx.strokeStyle = 'rgba(160, 195, 255, 0.065)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let x = 1; x < COLS; x++) {
              const gx = x * BLOCK_SIZE + 0.5;
              ctx.moveTo(gx, 0);
              ctx.lineTo(gx, logicalH);
            }
            for (let y = 1; y < ROWS; y++) {
              const gy = y * BLOCK_SIZE + 0.5;
              ctx.moveTo(0, gy);
              ctx.lineTo(logicalW, gy);
            }
            ctx.stroke();

            // 2.5 Background HUD watermark: 40L remaining lines + live speed-tiered PPS speedometer
            if (!isCompact && !engine.isGameOver && !livePrompt && !hideWatermark) {
              const sec = elapsedSecRef.current;
              const livePps = sec > 0.4 ? engine.piecesPlaced / sec : 0;
              const liveApm = sec > 1 ? (engine.attackSent / sec) * 60 : 0;
              const ppsStr = livePps.toFixed(2);

              // Speedometer color tier: White -> Cyan (1.0+) -> Purple (1.6+) -> Overdrive Gold (2.2+)
              const ppsColor =
                livePps >= 2.2
                  ? 'rgba(255, 214, 0, 0.24)'
                  : livePps >= 1.6
                    ? 'rgba(192, 72, 255, 0.2)'
                    : livePps >= 1.0
                      ? 'rgba(0, 229, 255, 0.16)'
                      : 'rgba(255, 255, 255, 0.09)';
              const ppsLabelColor =
                livePps >= 2.2
                  ? 'rgba(255, 224, 102, 0.5)'
                  : livePps >= 1.6
                    ? 'rgba(218, 150, 255, 0.42)'
                    : livePps >= 1.0
                      ? 'rgba(0, 229, 255, 0.36)'
                      : 'rgba(180, 200, 240, 0.22)';
              const ppsGlow =
                livePps >= 2.2
                  ? 'rgba(255, 195, 0, 0.5)'
                  : livePps >= 1.6
                    ? 'rgba(192, 72, 255, 0.4)'
                    : livePps >= 1.0
                      ? 'rgba(0, 229, 255, 0.32)'
                      : 'transparent';

              const activeGoal =
                goalProgressRef.current ??
                (sprintTarget
                  ? {
                      current: engine.linesCleared,
                      target: sprintTarget,
                      unitLabel: 'LINES LEFT',
                      finalLabel: 'FINAL LINES!',
                      accent: 'cyan' as const,
                    }
                  : undefined);

              if (activeGoal) {
                const rem = Math.max(0, activeGoal.target - activeGoal.current);
                if (rem > 0) {
                  const finalThreshold = activeGoal.target <= 10 ? 3 : 5;
                  const hotThreshold = activeGoal.target <= 10 ? 5 : 10;
                  const isFinal5 = rem <= finalThreshold;
                  const isFinal10 = rem <= hotThreshold;
                  const pulse = isFinal5 ? 0.5 + 0.5 * Math.sin(now / 150) : 0;
                  const hotRgba =
                    activeGoal.accent === 'purple'
                      ? 'rgba(210, 110, 255, 0.2)'
                      : 'rgba(0, 229, 255, 0.17)';
                  const hotGlow =
                    activeGoal.accent === 'purple'
                      ? 'rgba(192, 72, 255, 0.4)'
                      : 'rgba(0, 229, 255, 0.35)';
                  const hotLabel =
                    activeGoal.accent === 'purple'
                      ? 'rgba(225, 160, 255, 0.52)'
                      : 'rgba(0, 229, 255, 0.45)';
                  ctx.save();
                  ctx.textAlign = 'center';
                  ctx.textBaseline = 'middle';
                  ctx.font = `900 ${isFinal5 ? 142 : isFinal10 ? 124 : 108}px ui-monospace, 'Cascadia Code', sans-serif`;
                  if (isFinal5) {
                    ctx.fillStyle = `rgba(255, 214, 0, ${0.18 + pulse * 0.14})`;
                    ctx.shadowColor = 'rgba(255, 190, 0, 0.55)';
                    ctx.shadowBlur = 24;
                  } else if (isFinal10) {
                    ctx.fillStyle = hotRgba;
                    ctx.shadowColor = hotGlow;
                    ctx.shadowBlur = 16;
                  } else {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
                  }
                  ctx.fillText(String(rem), logicalW / 2, logicalH * 0.4);

                  ctx.font = `800 12px system-ui, sans-serif`;
                  ctx.shadowBlur = 0;
                  ctx.fillStyle = isFinal5
                    ? `rgba(255, 224, 102, ${0.55 + pulse * 0.35})`
                    : isFinal10
                      ? hotLabel
                      : 'rgba(180, 200, 240, 0.24)';
                  ctx.fillText(
                    isFinal5 ? activeGoal.finalLabel : activeGoal.unitLabel,
                    logicalW / 2,
                    logicalH * 0.4 + 62
                  );

                  // Live PPS speedometer right underneath in timed goal modes
                  if (sec > 0.4 && livePps > 0) {
                    ctx.font = `900 34px ui-monospace, 'Cascadia Code', sans-serif`;
                    ctx.fillStyle = ppsColor;
                    ctx.shadowColor = ppsGlow;
                    ctx.shadowBlur = livePps >= 1.0 ? 14 : 0;
                    ctx.fillText(ppsStr, logicalW / 2, logicalH * 0.62);

                    ctx.font = `800 11px system-ui, sans-serif`;
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = ppsLabelColor;
                    ctx.fillText('PPS', logicalW / 2, logicalH * 0.62 + 24);
                  }
                  ctx.restore();
                }
              } else if (sec > 0.4) {
                // Battle & Marathon: big centered live PPS speedometer (+ APM in battle)
                ctx.save();
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.font = `900 62px ui-monospace, 'Cascadia Code', sans-serif`;
                ctx.fillStyle = ppsColor;
                ctx.shadowColor = ppsGlow;
                ctx.shadowBlur = livePps >= 1.0 ? 18 : 0;
                ctx.fillText(ppsStr, logicalW / 2, logicalH * 0.44);

                ctx.font = `800 13px system-ui, sans-serif`;
                ctx.shadowBlur = 0;
                ctx.fillStyle = ppsLabelColor;
                ctx.fillText('PPS', logicalW / 2, logicalH * 0.44 + 40);

                if (isBattle && liveApm >= 1) {
                  ctx.font = `800 20px ui-monospace, 'Cascadia Code', sans-serif`;
                  ctx.fillStyle =
                    liveApm >= 40 ? 'rgba(255, 80, 120, 0.28)' : 'rgba(255, 255, 255, 0.1)';
                  ctx.fillText(`${liveApm.toFixed(1)} APM`, logicalW / 2, logicalH * 0.44 + 68);
                }
                ctx.restore();
              }
            }

            // 3. Hard Drop vertical light trails
            trailsRef.current = trailsRef.current.filter((t) => now - t.createdAt < 190);
            for (const trail of trailsRef.current) {
              const progress = (now - trail.createdAt) / 190;
              const alpha = (1 - progress) * 0.34;
              const xPx = trail.x * BLOCK_SIZE;
              const topPx = trail.fromY * BLOCK_SIZE;
              const botPx = trail.toY * BLOCK_SIZE;
              const grad = ctx.createLinearGradient(xPx, topPx, xPx, botPx);
              grad.addColorStop(0, 'rgba(255,255,255,0)');
              grad.addColorStop(1, trail.color);
              ctx.save();
              ctx.globalAlpha = alpha;
              ctx.fillStyle = grad;
              ctx.fillRect(xPx + 2, topPx, BLOCK_SIZE - 4, Math.max(0, botPx - topPx));
              ctx.restore();
            }

            // 4. Placed grid blocks
            for (let y = 0; y < ROWS; y++) {
              const row = engine.grid[y];
              for (let x = 0; x < COLS; x++) {
                const cell = row[x];
                if (cell) {
                  const isGarbage = cell === 'G';
                  const color = isGarbage ? '#6a7288' : COLORS[cell as PieceType] || '#888';
                  drawStyledBlock(ctx, x, y, color, isGarbage);
                }
              }
            }

            // 4.5 Tutorial pulsing golden target guide cells
            const targets = targetCellsRef.current;
            if (targets.length > 0 && !engine.isGameOver) {
              const pulse = 0.55 + 0.45 * Math.sin(now / 260);
              ctx.save();
              ctx.setLineDash([5, 3]);
              for (const tc of targets) {
                if (tc.y >= 0 && tc.y < ROWS && tc.x >= 0 && tc.x < COLS && !engine.grid[tc.y][tc.x]) {
                  const px = tc.x * BLOCK_SIZE;
                  const py = tc.y * BLOCK_SIZE;
                  ctx.fillStyle = `rgba(255, 214, 0, ${0.14 + pulse * 0.16})`;
                  ctx.fillRect(px + 2, py + 2, BLOCK_SIZE - 4, BLOCK_SIZE - 4);
                  ctx.strokeStyle = `rgba(255, 224, 80, ${0.55 + pulse * 0.45})`;
                  ctx.lineWidth = 2;
                  ctx.strokeRect(px + 2, py + 2, BLOCK_SIZE - 4, BLOCK_SIZE - 4);
                }
              }
              ctx.restore();
            }

            // 5. Lock flashes
            lockFlashesRef.current = lockFlashesRef.current.filter((f) => now - f.createdAt < 150);
            for (const flash of lockFlashesRef.current) {
              const progress = (now - flash.createdAt) / 150;
              ctx.save();
              ctx.fillStyle = `rgba(255, 255, 255, ${(1 - progress) * 0.55})`;
              for (const cell of flash.cells) {
                if (cell.y >= 0) {
                  ctx.fillRect(
                    cell.x * BLOCK_SIZE + 1,
                    cell.y * BLOCK_SIZE + 1,
                    BLOCK_SIZE - 2,
                    BLOCK_SIZE - 2
                  );
                }
              }
              ctx.restore();
            }

            // 6. Ghost piece
            if (engine.currentPiece && !engine.isGameOver) {
              const ghostY = engine.getGhostY();
              const color = COLORS[engine.currentPiece.type];
              if (ghostY > engine.currentPiece.y) {
                engine.currentPiece.shape.forEach((row, rIdx) => {
                  row.forEach((cell, cIdx) => {
                    if (cell) {
                      const gy = ghostY + rIdx;
                      if (gy < 0) return;
                      const px = (engine.currentPiece!.x + cIdx) * BLOCK_SIZE;
                      const py = gy * BLOCK_SIZE;
                      ctx.save();
                      ctx.fillStyle = color;
                      ctx.globalAlpha = 0.14;
                      ctx.fillRect(px + 2, py + 2, BLOCK_SIZE - 4, BLOCK_SIZE - 4);
                      ctx.globalAlpha = 0.68;
                      ctx.strokeStyle = color;
                      ctx.lineWidth = 1.8;
                      ctx.strokeRect(px + 2.5, py + 2.5, BLOCK_SIZE - 5, BLOCK_SIZE - 5);
                      ctx.restore();
                    }
                  });
                });
              }
            }

            // 7. Current active piece
            if (engine.currentPiece && !engine.isGameOver) {
              const lockProgress = engine.getLockProgress();
              const color = COLORS[engine.currentPiece.type];
              const glow = GLOW_COLORS[engine.currentPiece.type];
              const darken = lockProgress > 0 ? lockProgress * 0.48 : 0;

              ctx.save();
              ctx.shadowColor = glow;
              ctx.shadowBlur = lockProgress > 0 ? 4 : 13;
              engine.currentPiece.shape.forEach((row, rIdx) => {
                row.forEach((cell, cIdx) => {
                  if (cell) {
                    drawStyledBlock(
                      ctx,
                      engine.currentPiece!.x + cIdx,
                      engine.currentPiece!.y + rIdx,
                      color,
                      false,
                      1,
                      darken
                    );
                  }
                });
              });
              ctx.restore();

              if (lockProgress > 0) {
                ctx.fillStyle = 'rgba(255,255,255,0.12)';
                ctx.fillRect(0, logicalH - 4, logicalW, 4);
                ctx.fillStyle = color;
                ctx.fillRect(0, logicalH - 4, logicalW * (1 - lockProgress), 4);
              }
            }

            // 8. Line clear horizontal sweep flash
            rowFlashesRef.current = rowFlashesRef.current.filter((f) => now - f.createdAt < 220);
            for (const rf of rowFlashesRef.current) {
              const p = (now - rf.createdAt) / 220;
              ctx.save();
              ctx.globalAlpha = (1 - p) * 0.85;
              ctx.fillStyle = rf.color;
              const h = BLOCK_SIZE * (1 - p * 0.5);
              const offset = (BLOCK_SIZE - h) / 2;
              ctx.fillRect(0, rf.y * BLOCK_SIZE + offset, logicalW, h);
              ctx.restore();
            }

            // 9. Shatter particles
            const nextParticles: Particle[] = [];
            for (const pt of particlesRef.current) {
              pt.life -= dt / pt.maxLife;
              if (pt.life <= 0) continue;
              pt.x += pt.vx * (dt / 16);
              pt.y += pt.vy * (dt / 16);
              pt.vy += 0.24 * (dt / 16);
              ctx.save();
              ctx.globalAlpha = Math.max(0, pt.life);
              ctx.fillStyle = pt.color;
              ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
              ctx.restore();
              nextParticles.push(pt);
            }
            particlesRef.current = nextParticles;

            // 10. Game over veil
            if (engine.isGameOver) {
              ctx.fillStyle = 'rgba(8, 10, 18, 0.58)';
              ctx.fillRect(0, 0, logicalW, logicalH);
            }
          }
        }

        animationFrameId = requestAnimationFrame(render);
      };

      animationFrameId = requestAnimationFrame(render);
      return () => cancelAnimationFrame(animationFrameId);
    }, [engine, sprintTarget, isCompact, isBattle, livePrompt, hideWatermark]);

    const pendingGarbage = engine.getTotalPendingGarbage();
    const pps = elapsedSec > 0.5 ? (engine.piecesPlaced / elapsedSec).toFixed(2) : '0.00';
    const apm = elapsedSec > 1 ? ((engine.attackSent / elapsedSec) * 60).toFixed(1) : '0.0';
    const isDanger = engine.isDangerState() && !engine.isGameOver;

    const resolvedGoal: BoardGoalProgress | null =
      goalProgress ??
      (sprintTarget
        ? {
            current: engine.linesCleared,
            target: sprintTarget,
            unitLabel: 'LINES LEFT',
            finalLabel: 'FINAL LINES!',
            accent: 'cyan',
          }
        : null);

    const sprintRemaining = resolvedGoal
      ? Math.max(0, resolvedGoal.target - resolvedGoal.current)
      : null;
    const finalCut = resolvedGoal && resolvedGoal.target <= 10 ? 3 : 5;
    const hotCut = resolvedGoal && resolvedGoal.target <= 10 ? 5 : 10;
    const isSprintFinal10 =
      sprintRemaining !== null && sprintRemaining <= hotCut && sprintRemaining > 0;
    const isSprintFinal5 =
      sprintRemaining !== null && sprintRemaining <= finalCut && sprintRemaining > 0;

    // Progress bar: Goal target (40L / T-Spin Rush / T-Spin 10) or Marathon/Battle level EXP
    const progressPct = resolvedGoal
      ? Math.min(100, (resolvedGoal.current / resolvedGoal.target) * 100)
      : ((engine.linesCleared % 10) / 10) * 100;

    return (
      <div className={`board-wrapper ${isCompact ? 'compact' : ''}`}>
        <div className="board-header-bar">
          <span className="board-player-name">{title}</span>
          {subtitle && <span className="board-player-badge">{subtitle}</span>}
        </div>

        <div className="board-container">
          {/* LEFT COLUMN: HOLD + MOBILE OPPONENT + STATS (DESKTOP) */}
          <div className="board-info left">
            <div className={`panel-box hold-box ${livePrompt?.highlightHold ? 'coach-highlight' : ''}`}>
              <div className="panel-label">HOLD</div>
              <PiecePreview type={engine.holdPiece} dimmed={!engine.canHold} />
            </div>

            {mobileOpponent && (
              <MiniOpponentCanvas
                engine={mobileOpponent.engine}
                title={mobileOpponent.title}
              />
            )}

            <div className="panel-box stats-box desktop-stats">
              <div className="stat-item">
                <span className="stat-label">SCORE</span>
                <span className="stat-value accent">{engine.score.toLocaleString()}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">{resolvedGoal ? 'GOAL' : 'LEVEL'}</span>
                <span className="stat-value">
                  {resolvedGoal
                    ? `${Math.min(resolvedGoal.current, resolvedGoal.target)} / ${resolvedGoal.target}`
                    : engine.level}
                </span>
              </div>
              <div className="mini-progress-track">
                <div
                  className={`mini-progress-fill ${
                    resolvedGoal
                      ? resolvedGoal.accent === 'purple'
                        ? 'adv'
                        : 'sprint'
                      : ''
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              {!resolvedGoal && (
                <div className="stat-item">
                  <span className="stat-label">LINES</span>
                  <span className="stat-value">{engine.linesCleared}</span>
                </div>
              )}
              <div className="stat-divider" />
              <div className="stat-item">
                <span className="stat-label">PPS</span>
                <span className="stat-value mono">{pps}</span>
              </div>
              {isBattle && (
                <div className="stat-item">
                  <span className="stat-label">APM</span>
                  <span className="stat-value mono">{apm}</span>
                </div>
              )}
            </div>

            <div className="badges-stack">
              {isBattle && engine.attackMultiplier > 1 && (
                <div className="status-pill margin">×{engine.attackMultiplier.toFixed(1)}</div>
              )}
              {engine.b2b && (
                <div className={`status-pill b2b ${engine.b2bCount >= 4 ? 'surge' : ''}`}>
                  {engine.b2bCount >= 4 ? `⚡ SURGE ×${engine.b2bCount}` : `B2B ×${engine.b2bCount}`}
                </div>
              )}
              {engine.combo > 0 && <div className="status-pill combo">{engine.combo} COMBO</div>}
            </div>
          </div>

          {/* CENTER: GARBAGE METER (Battle) OR VERTICAL SPRINT PROGRESS BAR (40L, TETR.IO style) + CANVAS */}
          <div
            ref={frameRef}
            className={`canvas-stage ${isDanger ? 'danger-border' : ''} ${
              isSprintFinal5 ? 'sprint-finale-border' : isSprintFinal10 ? 'sprint-hot-border' : ''
            }`}
          >
            {isBattle && (() => {
              const readyGarbage = engine.getReadyPendingGarbage();
              const totalPct = Math.min(100, (pendingGarbage / 20) * 100);
              const readyPct = Math.min(totalPct, (readyGarbage / 20) * 100);
              return (
                <div
                  className="garbage-meter-track"
                  title={`대기 가비지: ${pendingGarbage}줄 (즉시 상승 ${readyGarbage}줄)`}
                >
                  {pendingGarbage > readyGarbage && (
                    <div
                      className="garbage-meter-grace"
                      style={{ height: `${totalPct}%` }}
                    />
                  )}
                  <div
                    className={`garbage-meter-fill ${readyGarbage >= 8 ? 'danger' : ''}`}
                    style={{ height: `${readyPct}%` }}
                  />
                  {pendingGarbage > 0 && (
                    <span className="garbage-count-badge">{pendingGarbage}</span>
                  )}
                </div>
              );
            })()}

            {!isBattle && resolvedGoal && sprintRemaining !== null && (
              <div
                className={`sprint-side-meter ${
                  resolvedGoal.accent === 'purple' ? 'purple-meter' : ''
                } ${
                  isSprintFinal5 ? 'finale-5' : isSprintFinal10 ? 'finale-10' : ''
                }`}
                title={`Goal Progress: ${resolvedGoal.current} / ${resolvedGoal.target}`}
              >
                <div
                  className="sprint-side-fill"
                  style={{ height: `${progressPct}%` }}
                />
                <span className="sprint-side-tick" style={{ bottom: '25%' }} />
                <span className="sprint-side-tick" style={{ bottom: '50%' }} />
                <span className="sprint-side-tick" style={{ bottom: '75%' }} />
                <span className="sprint-side-rem">{sprintRemaining}</span>
              </div>
            )}

            <div className="canvas-inner">
              <canvas ref={canvasRef} className="game-canvas" />

              {/* Real-time On-Board Live Coach Guide */}
              {livePrompt && !clearOverlay && (
                <>
                  {livePrompt.highlightTapSide && (
                    <div
                      className={`tap-zone-hint side-${livePrompt.highlightTapSide}`}
                      aria-hidden="true"
                    >
                      <span>{livePrompt.highlightTapSide === 'right' ? '↻ TAP' : '↺ TAP'}</span>
                    </div>
                  )}
                  <div className={`onboard-coach-pill accent-${livePrompt.accent}`} aria-live="polite">
                    <span className="coach-symbol">{livePrompt.symbol}</span>
                    <div className="coach-copy">
                      <strong>{livePrompt.title}</strong>
                      <small className="coach-cue-pc">{livePrompt.pcCue}</small>
                      <small className="coach-cue-mobile">{livePrompt.mobileCue}</small>
                    </div>
                  </div>
                </>
              )}

              <div className="callout-layer" aria-hidden="true">
                {callouts.map((c) => (
                  <div
                    key={c.id}
                    className="callout-item"
                    style={{ '--callout-accent': c.accent } as React.CSSProperties}
                  >
                    <div className="callout-title">{c.title}</div>
                    {c.sub && <div className="callout-sub">{c.sub}</div>}
                  </div>
                ))}
              </div>

              {/* Bold Full-Width Milestone Banner (30 LEFT! / HALFWAY! / FINAL 10!) */}
              {milestoneBanner && (
                <div
                  key={milestoneBanner.id}
                  className="milestone-banner"
                  style={{ '--ms-accent': milestoneBanner.accent } as React.CSSProperties}
                  aria-hidden="true"
                >
                  <div className="milestone-title">{milestoneBanner.title}</div>
                  <div className="milestone-sub">{milestoneBanner.sub}</div>
                </div>
              )}

              {countdown !== null && countdown !== undefined && (
                <div className="countdown-overlay">
                  <span key={countdown} className={`countdown-number ${countdown === 0 ? 'go' : ''}`}>
                    {countdown === 0 ? 'GO!' : countdown}
                  </span>
                </div>
              )}

              {clearOverlay}
            </div>
          </div>

          {/* RIGHT COLUMN: NEXT QUEUE + MOBILE BALANCED STATS */}
          <div className="board-info right">
            <div className="panel-box next-box">
              <div className="panel-label">NEXT</div>
              <div className="next-list">
                {engine.nextQueue.slice(0, 5).map((type, i) => (
                  <PiecePreview key={i} type={type} size={i === 0 ? 15 : 13} />
                ))}
              </div>
            </div>

            <div className="panel-box stats-box mobile-right-stats">
              <div className="stat-item">
                <span className="stat-label">SCORE</span>
                <span className="stat-value accent">{engine.score.toLocaleString()}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">{resolvedGoal ? 'GOAL' : 'LINES'}</span>
                <span className="stat-value">
                  {resolvedGoal
                    ? `${Math.min(resolvedGoal.current, resolvedGoal.target)}/${resolvedGoal.target}`
                    : engine.linesCleared}
                </span>
              </div>
              <div className="stat-item">
                <span className="stat-label">PPS</span>
                <span className="stat-value mono">{pps}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

TetrisBoard.displayName = 'TetrisBoard';

export default TetrisBoard;
