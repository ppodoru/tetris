import React, { useEffect, useMemo, useRef } from 'react';
import type { TetrisEngine } from '../engine';
import {
  AI_DIFFICULTIES,
  TSPIN_FREE_RULES,
  TSPIN_RUSH_MODES,
  type GameMode,
  type TSpinFreeRule,
  type TSpinRushDifficulty,
} from '../constants';
import {
  computeAIRankings,
  computeBattleRankings,
  computeMarathonRankings,
  computeSprintRankings,
  computeTSpinFreeRankings,
  computeTSpinRushRankings,
  type LeaderboardStore,
} from '../leaderboard';
import { formatTime } from '../storage';
import { IconRefresh, IconSwords, IconTrophy } from './Icons';

interface GameOverModalProps {
  gameMode: GameMode;
  playerEngine: TetrisEngine;
  cpuEngine: TetrisEngine;
  playerName: string;
  opponentName: string;
  leaderboardStore: LeaderboardStore;
  isOpponentDisconnected: boolean;
  elapsedSec: number;
  isNewRecord: boolean;
  rematchState: 'idle' | 'waiting' | 'opponent_ready';
  rushSolved?: number;
  rushMistakes?: number;
  rushDifficulty?: TSpinRushDifficulty;
  isPracticeMode?: boolean;
  onStartRanked?: () => void;
  freeTspins?: number;
  freeTspinRule?: TSpinFreeRule;
  shortcutsEnabled?: boolean;
  onRestart: () => void;
  onReturnToMenu: () => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vrot: number;
  color: string;
  alpha: number;
}

const CONFETTI_COLORS = ['#00e5ff', '#ffd600', '#ff3366', '#c048ff', '#00e676', '#ffffff'];

const VictoryConfetti: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Initial celebratory burst from top-center + two side cannons
    const pieces: ConfettiPiece[] = Array.from({ length: 95 }, (_, i) => {
      const originX = i % 3 === 0 ? w * 0.5 : i % 3 === 1 ? w * 0.2 : w * 0.8;
      const originY = i % 3 === 0 ? h * 0.26 : h * 0.45;
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 4 + Math.random() * 9;
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2,
        w: 6 + Math.random() * 6,
        h: 3 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        alpha: 1,
      };
    });

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(40, now - last) / 16;
      last = now;
      ctx.clearRect(0, 0, w, h);

      let alive = 0;
      for (const p of pieces) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.22 * dt; // gravity
        p.vx *= Math.pow(0.985, dt);
        p.rot += p.vrot * dt;
        if (p.y > h * 0.78) {
          p.alpha = Math.max(0, p.alpha - 0.025 * dt);
        }
        if (p.alpha <= 0 || p.y > h + 40) continue;
        alive++;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }

      if (alive > 0) {
        rafId = requestAnimationFrame(loop);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="confetti-canvas" aria-hidden="true" />;
};

function computeGrade(
  gameMode: GameMode,
  didWin: boolean,
  pps: number,
  apm: number,
  elapsedSec: number,
  score: number,
  rushDifficulty: TSpinRushDifficulty = 'beginner'
): { grade: string; tier: 's-plus' | 's' | 'a' | 'b' | 'c' } {
  if (gameMode === 'sprint') {
    if (!didWin) return { grade: 'C', tier: 'c' };
    if (elapsedSec <= 45) return { grade: 'S+', tier: 's-plus' };
    if (elapsedSec <= 65) return { grade: 'S', tier: 's' };
    if (elapsedSec <= 95) return { grade: 'A', tier: 'a' };
    if (elapsedSec <= 130) return { grade: 'B', tier: 'b' };
    return { grade: 'C', tier: 'c' };
  }

  if (gameMode === 'tspin-rush') {
    if (!didWin) return { grade: 'C', tier: 'c' };
    const mult = rushDifficulty === 'beginner' ? 1 : 1.55;
    if (elapsedSec <= 26 * mult) return { grade: 'S+', tier: 's-plus' };
    if (elapsedSec <= 38 * mult) return { grade: 'S', tier: 's' };
    if (elapsedSec <= 55 * mult) return { grade: 'A', tier: 'a' };
    if (elapsedSec <= 80 * mult) return { grade: 'B', tier: 'b' };
    return { grade: 'C', tier: 'c' };
  }

  if (gameMode === 'tspin-free') {
    if (!didWin) return { grade: 'C', tier: 'c' };
    if (elapsedSec <= 65) return { grade: 'S+', tier: 's-plus' };
    if (elapsedSec <= 95) return { grade: 'S', tier: 's' };
    if (elapsedSec <= 140) return { grade: 'A', tier: 'a' };
    if (elapsedSec <= 200) return { grade: 'B', tier: 'b' };
    return { grade: 'C', tier: 'c' };
  }

  if (gameMode === 'marathon') {
    if (score >= 80000) return { grade: 'S+', tier: 's-plus' };
    if (score >= 45000) return { grade: 'S', tier: 's' };
    if (score >= 22000) return { grade: 'A', tier: 'a' };
    if (score >= 8000) return { grade: 'B', tier: 'b' };
    return { grade: 'C', tier: 'c' };
  }

  // Battle rating (VS AI / Online 1v1)
  const power = (didWin ? 35 : 0) + pps * 22 + apm * 1.1;
  if (didWin && power >= 105) return { grade: 'S+', tier: 's-plus' };
  if (power >= 78) return { grade: 'S', tier: 's' };
  if (power >= 55) return { grade: 'A', tier: 'a' };
  if (power >= 35) return { grade: 'B', tier: 'b' };
  return { grade: 'C', tier: 'c' };
}

const GameOverModal: React.FC<GameOverModalProps> = ({
  gameMode,
  playerEngine,
  cpuEngine,
  playerName,
  opponentName,
  leaderboardStore,
  isOpponentDisconnected,
  elapsedSec,
  isNewRecord,
  rematchState,
  rushSolved = 0,
  rushMistakes = 0,
  rushDifficulty = 'beginner',
  isPracticeMode = false,
  onStartRanked,
  freeTspins = 0,
  freeTspinRule = 'count10',
  shortcutsEnabled = true,
  onRestart,
  onReturnToMenu,
}) => {
  const openedAtRef = useRef<number>(0);

  useEffect(() => {
    openedAtRef.current = performance.now();
  }, []);

  useEffect(() => {
    if (!shortcutsEnabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (performance.now() - openedAtRef.current < 320) return;

      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyR') {
        e.preventDefault();
        e.stopPropagation();
        if (isOpponentDisconnected) {
          onReturnToMenu();
        } else if (!(gameMode === 'remote' && rematchState === 'waiting')) {
          onRestart();
        }
      } else if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onReturnToMenu();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [shortcutsEnabled, isOpponentDisconnected, gameMode, rematchState, onRestart, onReturnToMenu]);
  const isSolo =
    gameMode === 'sprint' ||
    gameMode === 'marathon' ||
    gameMode === 'tspin-rush' ||
    gameMode === 'tspin-free';
  const isGoalClear =
    (gameMode === 'sprint' || gameMode === 'tspin-rush' || gameMode === 'tspin-free') &&
    playerEngine.isVictory;
  const didPlayerWin =
    isGoalClear ||
    (!isSolo && !playerEngine.isGameOver && (cpuEngine.isGameOver || isOpponentDisconnected));

  let headline = 'GAME OVER';
  let subline = '';
  let statusClass: 'win' | 'lose' | 'neutral' = 'lose';

  if (gameMode === 'sprint') {
    if (isGoalClear) {
      headline = '40L CLEAR!';
      subline = `완료 시간 ${formatTime(elapsedSec)}`;
      statusClass = 'win';
    } else {
      headline = 'TOP OUT';
      subline = `${playerEngine.linesCleared} / 40 라인 달성`;
    }
  } else if (gameMode === 'tspin-rush') {
    const rushInfo = TSPIN_RUSH_MODES[rushDifficulty];
    if (isGoalClear) {
      headline = isPracticeMode ? 'PRACTICE CLEAR!' : `${rushInfo.title} CLEAR!`;
      subline = isPracticeMode
        ? `${rushInfo.title} 연습 완료 (${formatTime(elapsedSec)} · 리더보드 미기록)`
        : `${rushInfo.target}문제 완주 ${formatTime(elapsedSec)} · 실수 ${rushMistakes}회`;
      statusClass = 'win';
    } else {
      headline = 'RUSH FAILED';
      subline = `${rushSolved} / ${rushInfo.target} 문제 해결`;
    }
  } else if (gameMode === 'tspin-free') {
    const ruleInfo = TSPIN_FREE_RULES[freeTspinRule];
    if (isGoalClear) {
      headline = `${ruleInfo.title} CLEAR!`;
      subline = `자유 보드 ${ruleInfo.shortLabel} 완주 · ${formatTime(elapsedSec)}`;
      statusClass = 'win';
    } else {
      headline = 'TOP OUT';
      subline = `${freeTspins} / ${ruleInfo.target} (${ruleInfo.shortLabel}) 달성`;
    }
  } else if (gameMode === 'marathon') {
    headline = 'MARATHON FINISH';
    subline = `${playerEngine.score.toLocaleString()} PTS · LEVEL ${playerEngine.level}`;
    statusClass = isNewRecord ? 'win' : 'neutral';
  } else if (isOpponentDisconnected) {
    headline = 'VICTORY!';
    subline = '상대방 연결 종료로 승리했습니다';
    statusClass = 'win';
  } else if (didPlayerWin) {
    headline = 'VICTORY!';
    subline =
      gameMode === 'remote'
        ? `${opponentName || '상대방'}을(를) 제압했습니다`
        : 'AI 배틀에서 승리했습니다';
    statusClass = 'win';
  } else {
    headline = 'DEFEAT';
    subline =
      gameMode === 'remote' ? `${opponentName || '상대방'}의 승리` : 'AI가 먼저 승리했습니다';
    statusClass = 'lose';
  }

  const ppsNum = elapsedSec > 0.5 ? playerEngine.piecesPlaced / elapsedSec : 0;
  const apmNum = elapsedSec > 1 ? (playerEngine.attackSent / elapsedSec) * 60 : 0;
  const pps = ppsNum.toFixed(2);
  const apm = apmNum.toFixed(1);

  const { grade, tier } = computeGrade(
    gameMode,
    didPlayerWin,
    ppsNum,
    apmNum,
    elapsedSec,
    playerEngine.score,
    rushDifficulty
  );

  // Build dynamic highlight awards for the match
  const awards: Array<{ label: string; tone: 'gold' | 'cyan' | 'purple' | 'green' }> = [];
  if (isNewRecord) awards.push({ label: 'NEW RECORD', tone: 'gold' });
  if (playerEngine.perfectClears > 0) {
    awards.push({ label: `PERFECT CLEAR ×${playerEngine.perfectClears}`, tone: 'gold' });
  }
  if (playerEngine.tSpins > 0) {
    awards.push({ label: `T-SPIN ×${playerEngine.tSpins}`, tone: 'purple' });
  }
  if (playerEngine.tetrises > 0) {
    awards.push({ label: `TETRIS ×${playerEngine.tetrises}`, tone: 'cyan' });
  }
  if (playerEngine.maxCombo >= 3) {
    awards.push({ label: `${playerEngine.maxCombo} MAX COMBO`, tone: 'green' });
  }
  if (ppsNum >= 1.5) {
    awards.push({ label: 'SPEEDSTER', tone: 'cyan' });
  }
  if (!isSolo && apmNum >= 35) {
    awards.push({ label: 'HEAVY HITTER', tone: 'purple' });
  }

  // VS comparison ratios for battle modes
  const calcRatio = (a: number, b: number) => {
    const sum = a + b;
    if (sum <= 0) return 50;
    return Math.max(10, Math.min(90, Math.round((a / sum) * 100)));
  };

  const linesRatio = calcRatio(playerEngine.linesCleared, cpuEngine.linesCleared);
  const atkRatio = calcRatio(playerEngine.attackSent, cpuEngine.attackSent);
  const scoreRatio = calcRatio(playerEngine.score, cpuEngine.score);

  const restartLabel =
    gameMode === 'remote'
      ? rematchState === 'waiting'
        ? '상대방 수락 대기 중...'
        : rematchState === 'opponent_ready'
          ? '상대방 재대결 요청 수락!'
          : '재대결 요청'
      : '다시 플레이';

  const celebrate = statusClass === 'win';
  const cleanName = (playerName || 'Player').trim();

  // Build compact mode-matched leaderboard rows (Top 3 + player's own rank if outside top 3)
  const miniBoard = useMemo(() => {
    type Row = { rank: number; name: string; primary: string; secondary: string; isMe: boolean };
    let title = 'LEADERBOARD';
    let rows: Row[] = [];

    if (gameMode === 'remote') {
      title = '1v1 ELO RANKING';
      rows = computeBattleRankings(leaderboardStore).map((e, i) => ({
        rank: i + 1,
        name: e.name,
        primary: `${e.rating} ELO`,
        secondary: `${e.wins}W-${e.losses}L`,
        isMe: e.name === cleanName,
      }));
    } else if (gameMode === 'sprint') {
      title = '40L SPRINT RANKING';
      rows = computeSprintRankings(leaderboardStore).map((e, i) => ({
        rank: i + 1,
        name: e.name,
        primary: formatTime(e.bestSprintSec),
        secondary: `${e.sprintPps.toFixed(2)} PPS`,
        isMe: e.name === cleanName,
      }));
    } else if (gameMode === 'tspin-rush') {
      const rushInfo = TSPIN_RUSH_MODES[rushDifficulty];
      title = `${rushInfo.title} RANKING`;
      rows = computeTSpinRushRankings(leaderboardStore, rushDifficulty).map((e, i) => ({
        rank: i + 1,
        name: e.name,
        primary: formatTime(e.bestSec),
        secondary: e.mistakes === 0 ? 'NO MISS' : `실수 ${e.mistakes}회`,
        isMe: e.name === cleanName,
      }));
    } else if (gameMode === 'tspin-free') {
      const ruleInfo = TSPIN_FREE_RULES[freeTspinRule];
      title = `${ruleInfo.title} RANKING`;
      rows = computeTSpinFreeRankings(leaderboardStore, freeTspinRule).map((e, i) => ({
        rank: i + 1,
        name: e.name,
        primary: formatTime(e.bestSec),
        secondary: `${e.pps.toFixed(2)} PPS`,
        isMe: e.name === cleanName,
      }));
    } else if (gameMode === 'marathon') {
      title = 'MARATHON RANKING';
      rows = computeMarathonRankings(leaderboardStore).map((e, i) => ({
        rank: i + 1,
        name: e.name,
        primary: e.bestScore.toLocaleString(),
        secondary: `LV.${e.level}`,
        isMe: e.name === cleanName,
      }));
    } else if (gameMode === 'ai') {
      title = 'VS AI RANKING';
      rows = computeAIRankings(leaderboardStore).map((e, i) => ({
        rank: i + 1,
        name: e.name,
        primary: AI_DIFFICULTIES[e.bestDifficulty].label.toUpperCase(),
        secondary: `${e.aiWins}승 · ${e.bestApm.toFixed(1)} APM`,
        isMe: e.name === cleanName,
      }));
    }

    const myRow = rows.find((r) => r.isMe) ?? null;
    const display = rows.slice(0, 3);
    let showEllipsis = false;
    if (myRow && myRow.rank > 3) {
      if (myRow.rank > 4) showEllipsis = true;
      display.push(myRow);
    }

    return { title, display, showEllipsis, myRank: myRow?.rank ?? null };
  }, [gameMode, leaderboardStore, cleanName, freeTspinRule, rushDifficulty]);

  return (
    <div className="modal-backdrop gameover-backdrop">
      {celebrate && <VictoryConfetti />}

      <div className={`glass-modal gameover-modal theme-${statusClass}`}>
        {/* HERO BANNER WITH EMBLEM & RANK STAMP */}
        <div className="result-hero">
          <div className={`result-emblem ${statusClass}`}>
            {celebrate ? <IconTrophy size={30} /> : <IconSwords size={28} />}
          </div>

          <div className="result-hero-text">
            <h2 className={`result-title ${statusClass}`}>{headline}</h2>
            <p className="result-subtitle">{subline}</p>
          </div>

          <div className={`grade-stamp tier-${tier}`} title="경기 퍼포먼스 등급">
            <span className="grade-label">RANK</span>
            <strong>{grade}</strong>
          </div>
        </div>

        {/* ACHIEVEMENT AWARD CHIPS */}
        {awards.length > 0 && (
          <div className="awards-row">
            {awards.slice(0, 4).map((a) => (
              <span key={a.label} className={`award-chip ${a.tone}`}>
                {a.label}
              </span>
            ))}
          </div>
        )}

        {/* CORE KPI STATS */}
        <div className="result-kpi-strip">
          <div className="kpi-box">
            <span>SCORE</span>
            <strong className="accent">{playerEngine.score.toLocaleString()}</strong>
          </div>
          <div className="kpi-box">
            <span>TIME</span>
            <strong>{formatTime(elapsedSec)}</strong>
          </div>
          <div className="kpi-box">
            <span>PPS</span>
            <strong>{pps}</strong>
          </div>
          <div className="kpi-box">
            <span>{isSolo ? 'LINES' : 'APM'}</span>
            <strong>{isSolo ? playerEngine.linesCleared : apm}</strong>
          </div>
        </div>

        {/* 1v1 HEAD-TO-HEAD COMPARISON BARS */}
        {!isSolo && (
          <div className="vs-compare-card">
            <div className="vs-compare-head">
              <span className="vs-me">YOU</span>
              <span className="vs-mid">MATCH STATS</span>
              <span className="vs-opp">
                {gameMode === 'remote' ? opponentName || 'OPPONENT' : 'CPU AI'}
              </span>
            </div>

            <div className="vs-bar-row">
              <div className="vs-bar-nums">
                <strong>{playerEngine.linesCleared}</strong>
                <span>LINES</span>
                <strong>{cpuEngine.linesCleared}</strong>
              </div>
              <div className="vs-bar-track">
                <div className="vs-bar-me" style={{ width: `${linesRatio}%` }} />
              </div>
            </div>

            <div className="vs-bar-row">
              <div className="vs-bar-nums">
                <strong>{playerEngine.attackSent}</strong>
                <span>ATTACK SENT</span>
                <strong>{cpuEngine.attackSent}</strong>
              </div>
              <div className="vs-bar-track">
                <div className="vs-bar-me" style={{ width: `${atkRatio}%` }} />
              </div>
            </div>

            <div className="vs-bar-row">
              <div className="vs-bar-nums">
                <strong>{playerEngine.score.toLocaleString()}</strong>
                <span>SCORE</span>
                <strong>{cpuEngine.score.toLocaleString()}</strong>
              </div>
              <div className="vs-bar-track">
                <div className="vs-bar-me" style={{ width: `${scoreRatio}%` }} />
              </div>
            </div>
          </div>
        )}

        {/* SOLO EXTRA BREAKDOWN */}
        {isSolo && (
          <div className="solo-breakdown-row">
            <div className="mini-stat-pill">
              <span>MAX COMBO</span>
              <strong>{playerEngine.maxCombo}</strong>
            </div>
            <div className="mini-stat-pill">
              <span>TETRIS</span>
              <strong>{playerEngine.tetrises}</strong>
            </div>
            <div className="mini-stat-pill">
              <span>T-SPIN</span>
              <strong>{playerEngine.tSpins}</strong>
            </div>
            <div className="mini-stat-pill">
              <span>LEVEL</span>
              <strong>LV.{playerEngine.level}</strong>
            </div>
          </div>
        )}

        {/* MODE-MATCHED MINI LEADERBOARD */}
        {miniBoard.display.length > 0 && (
          <div className="result-lb-card">
            <div className="result-lb-head">
              <div className="result-lb-title">
                <IconTrophy size={14} className="lb-title-icon" />
                <span>{miniBoard.title}</span>
              </div>
              {miniBoard.myRank !== null && (
                <span className="my-rank-pill">내 순위 #{miniBoard.myRank}</span>
              )}
            </div>
            <div className="result-lb-rows">
              {miniBoard.display.map((row, idx) => {
                const needsEllipsis =
                  miniBoard.showEllipsis && idx === miniBoard.display.length - 1;
                return (
                  <React.Fragment key={row.name}>
                    {needsEllipsis && <div className="result-lb-ellipsis">•••</div>}
                    <div className={`result-lb-row ${row.isMe ? 'is-me' : ''}`}>
                      <span
                        className={`rank-medal sm ${
                          row.rank === 1
                            ? 'gold'
                            : row.rank === 2
                              ? 'silver'
                              : row.rank === 3
                                ? 'bronze'
                                : 'plain'
                        }`}
                      >
                        {row.rank}
                      </span>
                      <span className="result-lb-name">{row.name}</span>
                      <strong className="result-lb-primary">{row.primary}</strong>
                      <span className="result-lb-secondary">{row.secondary}</span>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        )}

        {rematchState === 'opponent_ready' && (
          <div className="rematch-notice">상대방이 재대결을 요청했습니다!</div>
        )}

        <div className="modal-actions result-actions">
          {gameMode === 'tspin-rush' && isPracticeMode && onStartRanked && (
            <button type="button" className="btn-accent green" onClick={onStartRanked}>
              <span>실전 모드(힌트 OFF)로 기록 도전</span>
            </button>
          )}
          {!isOpponentDisconnected && (
            <button
              type="button"
              className="btn-primary lg"
              disabled={gameMode === 'remote' && rematchState === 'waiting'}
              onClick={onRestart}
            >
              <IconRefresh size={16} />
              <span>{restartLabel}</span>
              <kbd className="btn-kbd">Space</kbd>
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={onReturnToMenu}>
            <span>메뉴로 돌아가기</span>
            <kbd className="btn-kbd">ESC</kbd>
          </button>
        </div>
      </div>
    </div>
  );
};

export default GameOverModal;
