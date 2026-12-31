import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { COLORS, SHAPES, type PieceType } from '../constants';

export interface BackgroundFxHandle {
  pulse: (color?: string, intensity?: number) => void;
  spawnAttackBeam: (fromLeftToRight: boolean, color?: string) => void;
  setDanger: (danger: boolean) => void;
}

interface BackgroundCanvasProps {
  enabled: boolean;
  level: number;
}

interface FloatingPiece {
  x: number;
  y: number;
  vy: number;
  vx: number;
  rot: number;
  vrot: number;
  size: number;
  type: PieceType;
  alpha: number;
}

interface StarParticle {
  x: number;
  y: number;
  vy: number;
  r: number;
  alpha: number;
  hue: string;
}

interface EnergyBeam {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  ctrlY: number;
  color: string;
  createdAt: number;
  duration: number;
}

const PIECE_TYPES: PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

const BackgroundCanvas = forwardRef<BackgroundFxHandle, BackgroundCanvasProps>(
  ({ enabled, level }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const pulseRef = useRef<{ color: string; strength: number }>({
      color: '#00e5ff',
      strength: 0,
    });
    const dangerRef = useRef(false);
    const levelRef = useRef(level);
    const beamsRef = useRef<EnergyBeam[]>([]);

    useEffect(() => {
      levelRef.current = level;
    }, [level]);

    useImperativeHandle(ref, () => ({
      pulse(color = '#00e5ff', intensity = 0.7) {
        pulseRef.current = {
          color,
          strength: Math.min(1.2, Math.max(pulseRef.current.strength, intensity)),
        };
      },
      spawnAttackBeam(fromLeftToRight: boolean, color = '#ff3366') {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const isMobile = w <= 860;
        const fromX = isMobile ? w * 0.52 : fromLeftToRight ? w * 0.34 : w * 0.66;
        const toX = isMobile ? w * 0.14 : fromLeftToRight ? w * 0.62 : w * 0.38;
        const fromY = h * 0.52;
        const toY = isMobile ? h * 0.36 : h * 0.45;
        beamsRef.current.push({
          fromX,
          fromY,
          toX,
          toY,
          ctrlY: Math.min(fromY, toY) - Math.min(160, h * 0.2),
          color,
          createdAt: performance.now(),
          duration: 520,
        });
      },
      setDanger(danger: boolean) {
        dangerRef.current = danger;
      },
    }));

    useEffect(() => {
      if (!enabled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let width = window.innerWidth;
      let height = window.innerHeight;
      let dpr = Math.min(window.devicePixelRatio || 1, 2);

      const resize = () => {
        width = window.innerWidth;
        height = window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize);

      const pieceCount = width > 1600 ? 14 : width > 900 ? 10 : 6;
      const pieces: FloatingPiece[] = Array.from({ length: pieceCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vy: -(0.14 + Math.random() * 0.26),
        vx: (Math.random() - 0.5) * 0.14,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.004,
        size: 10 + Math.random() * 14,
        type: PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)],
        alpha: 0.045 + Math.random() * 0.055,
      }));

      const starCount = width > 1600 ? 64 : width > 900 ? 44 : 26;
      const stars: StarParticle[] = Array.from({ length: starCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vy: -(0.18 + Math.random() * 0.45),
        r: 0.8 + Math.random() * 1.8,
        alpha: 0.15 + Math.random() * 0.4,
        hue: Math.random() < 0.55 ? '#00e5ff' : Math.random() < 0.7 ? '#c048ff' : '#ff3366',
      }));

      let rafId = 0;
      let lastTime = performance.now();
      let gridOffset = 0;

      const render = (now: number) => {
        const dt = Math.min(50, now - lastTime);
        lastTime = now;
        const speedMult = 1 + Math.min(12, levelRef.current - 1) * 0.08;

        ctx.clearRect(0, 0, width, height);

        // 1. Subtle perspective synth-grid at bottom horizon (gives great depth on QHD/wide monitors)
        const horizonY = height * 0.58;
        gridOffset = (gridOffset + dt * 0.028 * speedMult) % 60;

        ctx.save();
        ctx.strokeStyle = dangerRef.current
          ? 'rgba(255, 51, 85, 0.085)'
          : 'rgba(0, 229, 255, 0.055)';
        ctx.lineWidth = 1;

        // Perspective radiating lines
        const centerX = width * 0.5;
        const cols = width > 1600 ? 18 : 12;
        ctx.beginPath();
        for (let i = -cols; i <= cols; i++) {
          const topX = centerX + i * (width / (cols * 1.35));
          const botX = centerX + i * (width / (cols * 0.36));
          ctx.moveTo(topX, horizonY);
          ctx.lineTo(botX, height);
        }
        // Horizontal scrolling depth lines
        const rows = 9;
        for (let r = 0; r < rows; r++) {
          const t = ((r * 60 + gridOffset) / (rows * 60));
          const eased = t * t;
          const y = horizonY + eased * (height - horizonY);
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();

        // Fade out horizon seam smoothly
        const horizonFade = ctx.createLinearGradient(0, horizonY - 20, 0, horizonY + 120);
        horizonFade.addColorStop(0, '#070914');
        horizonFade.addColorStop(1, 'rgba(7, 9, 20, 0)');
        ctx.fillStyle = horizonFade;
        ctx.fillRect(0, horizonY - 20, width, 140);
        ctx.restore();

        // 2. Ambient pulse on line clear / Tetris / T-Spin
        if (pulseRef.current.strength > 0.01) {
          const p = pulseRef.current;
          const grad = ctx.createRadialGradient(
            width * 0.5,
            height * 0.5,
            40,
            width * 0.5,
            height * 0.5,
            Math.max(width, height) * 0.65
          );
          grad.addColorStop(0, p.color);
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.save();
          ctx.globalAlpha = p.strength * 0.22;
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
          p.strength *= Math.pow(0.92, dt / 16);
        }

        // 3. Danger red vignette
        if (dangerRef.current) {
          const dAlpha = 0.08 + 0.06 * Math.sin(now / 180);
          const vGrad = ctx.createRadialGradient(
            width * 0.5,
            height * 0.5,
            Math.min(width, height) * 0.25,
            width * 0.5,
            height * 0.5,
            Math.max(width, height) * 0.72
          );
          vGrad.addColorStop(0, 'rgba(255, 30, 60, 0)');
          vGrad.addColorStop(1, `rgba(255, 30, 60, ${dAlpha})`);
          ctx.fillStyle = vGrad;
          ctx.fillRect(0, 0, width, height);
        }

        // 4. Floating neon tetromino silhouettes
        for (const fp of pieces) {
          fp.x += fp.vx * dt * 0.06;
          fp.y += fp.vy * dt * 0.06 * speedMult;
          fp.rot += fp.vrot * dt * 0.06;

          if (fp.y < -120) {
            fp.y = height + 90;
            fp.x = Math.random() * width;
          }
          if (fp.x < -120) fp.x = width + 90;
          if (fp.x > width + 120) fp.x = -90;

          const shape = SHAPES[fp.type][0];
          const color = COLORS[fp.type];
          ctx.save();
          ctx.translate(fp.x, fp.y);
          ctx.rotate(fp.rot);
          ctx.globalAlpha = fp.alpha;
          ctx.strokeStyle = color;
          ctx.fillStyle = color;
          ctx.lineWidth = 1.4;

          const halfW = (shape[0].length * fp.size) / 2;
          const halfH = (shape.length * fp.size) / 2;
          for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
              if (shape[r][c]) {
                const bx = c * fp.size - halfW;
                const by = r * fp.size - halfH;
                ctx.fillRect(bx + 1, by + 1, fp.size - 2, fp.size - 2);
                ctx.strokeRect(bx + 1, by + 1, fp.size - 2, fp.size - 2);
              }
            }
          }
          ctx.restore();
        }

        // 5. Drifting ambient light particles
        for (const st of stars) {
          st.y += st.vy * dt * 0.06 * speedMult;
          if (st.y < -10) {
            st.y = height + 10;
            st.x = Math.random() * width;
          }
          ctx.save();
          ctx.globalAlpha = st.alpha;
          ctx.fillStyle = st.hue;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 6. Battle attack energy beams arcing between boards
        beamsRef.current = beamsRef.current.filter((b) => now - b.createdAt < b.duration);
        for (const b of beamsRef.current) {
          const t = (now - b.createdAt) / b.duration;
          const ease = 1 - Math.pow(1 - t, 3);
          const midX = (b.fromX + b.toX) / 2;
          // Quadratic Bezier point
          const inv = 1 - ease;
          const px = inv * inv * b.fromX + 2 * inv * ease * midX + ease * ease * b.toX;
          const py = inv * inv * b.fromY + 2 * inv * ease * b.ctrlY + ease * ease * b.toY;

          ctx.save();
          ctx.globalAlpha = Math.sin(t * Math.PI) * 0.95;
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 3.5;
          ctx.shadowColor = b.color;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.moveTo(b.fromX, b.fromY);
          ctx.quadraticCurveTo(midX, b.ctrlY, px, py);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        rafId = requestAnimationFrame(render);
      };

      rafId = requestAnimationFrame(render);
      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
      };
    }, [enabled]);

    if (!enabled) return null;

    return <canvas ref={canvasRef} className="bg-fx-canvas" aria-hidden="true" />;
  }
);

BackgroundCanvas.displayName = 'BackgroundCanvas';

export default BackgroundCanvas;
