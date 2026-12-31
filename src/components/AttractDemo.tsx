import React, { useEffect, useRef } from 'react';
import { TetrisEngine } from '../engine';
import { TetrisAI, type AIPlan } from '../ai';
import { COLS, ROWS, COLORS } from '../constants';

interface AttractDemoProps {
  enabled: boolean;
}

// Live autonomous AI Tetris demo rendered softly in the home screen backdrop (Attract Mode)
const AttractDemo: React.FC<AttractDemoProps> = ({ enabled }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const engine = new TetrisEngine();
    let plan: AIPlan | null = null;
    let lastStep = 0;

    const cell = 24;
    const logicalW = COLS * cell;
    const logicalH = ROWS * cell;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = logicalW * dpr;
    canvas.height = logicalH * dpr;

    let rafId = 0;

    const loop = (now: number) => {
      // Advance AI smoothly ~7 steps/sec for an energetic live demo
      if (now - lastStep > 120) {
        lastStep = now;
        if (engine.isGameOver || engine.getMaxStackHeight() >= 15) {
          engine.reset();
          plan = null;
        } else {
          if (!plan) {
            plan = TetrisAI.planMove(engine, 'hard');
          }
          if (plan) {
            const locked = TetrisAI.executeStep(engine, plan);
            if (locked) plan = null;
          }
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, logicalW, logicalH);

      // Subtle holographic grid
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= COLS; x++) {
        ctx.moveTo(x * cell + 0.5, 0);
        ctx.lineTo(x * cell + 0.5, logicalH);
      }
      for (let y = 0; y <= ROWS; y++) {
        ctx.moveTo(0, y * cell + 0.5);
        ctx.lineTo(logicalW, y * cell + 0.5);
      }
      ctx.stroke();

      const drawCell = (x: number, y: number, color: string, alpha = 0.85) => {
        if (y < 0) return;
        const px = x * cell + 1.5;
        const py = y * cell + 1.5;
        const sz = cell - 3;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.fillRect(px, py, sz, sz);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.shadowBlur = 0;
        ctx.fillRect(px, py, sz, 2.5);
        ctx.restore();
      };

      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const c = engine.grid[y][x];
          if (c) {
            drawCell(x, y, COLORS[c as keyof typeof COLORS] || '#00e5ff', 0.72);
          }
        }
      }

      if (engine.currentPiece) {
        const color = COLORS[engine.currentPiece.type];
        engine.currentPiece.shape.forEach((row, r) => {
          row.forEach((v, c) => {
            if (v) {
              drawCell(engine.currentPiece!.x + c, engine.currentPiece!.y + r, color, 0.92);
            }
          });
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      engine.destroy();
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="attract-demo-backdrop" aria-hidden="true">
      <div className="attract-demo-tilt">
        <canvas ref={canvasRef} className="attract-demo-canvas" />
      </div>
    </div>
  );
};

export default AttractDemo;
