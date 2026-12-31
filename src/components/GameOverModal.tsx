import React from 'react';
import type { TetrisEngine } from '../engine';
import type { GameMode } from '../constants';
import { formatTime } from '../storage';
import { IconTrophy } from './Icons';

interface GameOverModalProps {
  gameMode: GameMode;
  playerEngine: TetrisEngine;
  cpuEngine: TetrisEngine;
  opponentName: string;
  isOpponentDisconnected: boolean;
  elapsedSec: number;
  isNewRecord: boolean;
  rematchState: 'idle' | 'waiting' | 'opponent_ready';
  onRestart: () => void;
  onReturnToMenu: () => void;
}

const GameOverModal: React.FC<GameOverModalProps> = ({
  gameMode,
  playerEngine,
  cpuEngine,
  opponentName,
  isOpponentDisconnected,
  elapsedSec,
  isNewRecord,
  rematchState,
  onRestart,
  onReturnToMenu,
}) => {
  const isSolo = gameMode === 'sprint' || gameMode === 'marathon';
  const isSprintClear = gameMode === 'sprint' && playerEngine.isVictory;
  const didPlayerWin =
    isSprintClear ||
    (!isSolo && !playerEngine.isGameOver && (cpuEngine.isGameOver || isOpponentDisconnected));

  let headline = 'GAME OVER';
  let subline = '';
  let statusClass = 'lose';

  if (gameMode === 'sprint') {
    if (isSprintClear) {
      headline = '40L CLEAR!';
      subline = `완료 시간 ${formatTime(elapsedSec)}`;
      statusClass = 'win';
    } else {
      headline = 'TOP OUT';
      subline = `${playerEngine.linesCleared} / 40 라인`;
    }
  } else if (gameMode === 'marathon') {
    headline = 'MARATHON FINISHED';
    subline = `${playerEngine.score.toLocaleString()} PTS · LV.${playerEngine.level}`;
    statusClass = 'neutral';
  } else if (isOpponentDisconnected) {
    headline = 'VICTORY';
    subline = '상대방이 나갔습니다';
    statusClass = 'win';
  } else if (didPlayerWin) {
    headline = 'VICTORY!';
    subline = gameMode === 'remote' ? `${opponentName || '상대방'}에게 승리` : 'AI를 제압했습니다';
    statusClass = 'win';
  } else {
    headline = 'DEFEAT';
    subline = gameMode === 'remote' ? `${opponentName || '상대방'} 승리` : 'CPU 승리';
    statusClass = 'lose';
  }

  const pps = elapsedSec > 0.5 ? (playerEngine.piecesPlaced / elapsedSec).toFixed(2) : '0.00';
  const apm = elapsedSec > 1 ? ((playerEngine.attackSent / elapsedSec) * 60).toFixed(1) : '0.0';

  const restartLabel =
    gameMode === 'remote'
      ? rematchState === 'waiting'
        ? '상대방 수락 대기 중...'
        : rematchState === 'opponent_ready'
          ? '상대방 재대결 요청 수락!'
          : '재대결 요청 (REMATCH)'
      : '다시 플레이';

  return (
    <div className="modal-backdrop">
      <div className="glass-modal gameover-modal">
        {isNewRecord && (
          <div className="new-record-badge">
            <IconTrophy size={14} />
            <span>NEW RECORD!</span>
          </div>
        )}
        <h2 className={`result-title ${statusClass}`}>{headline}</h2>
        <p className="result-subtitle">{subline}</p>

        <div className="result-stats-grid">
          <div className="result-stat">
            <span>SCORE</span>
            <strong>{playerEngine.score.toLocaleString()}</strong>
          </div>
          <div className="result-stat">
            <span>TIME</span>
            <strong>{formatTime(elapsedSec)}</strong>
          </div>
          <div className="result-stat">
            <span>LINES</span>
            <strong>{playerEngine.linesCleared}</strong>
          </div>
          <div className="result-stat">
            <span>PPS</span>
            <strong>{pps}</strong>
          </div>
          {!isSolo && (
            <div className="result-stat">
              <span>APM / ATK</span>
              <strong>
                {apm} ({playerEngine.attackSent})
              </strong>
            </div>
          )}
          <div className="result-stat">
            <span>MAX COMBO</span>
            <strong>{playerEngine.maxCombo}</strong>
          </div>
          <div className="result-stat">
            <span>TETRIS / T-SPIN</span>
            <strong>
              {playerEngine.tetrises} / {playerEngine.tSpins}
            </strong>
          </div>
          {!isSolo && (
            <div className="result-stat">
              <span>{gameMode === 'remote' ? '상대 라인' : 'AI 라인'}</span>
              <strong>{cpuEngine.linesCleared}</strong>
            </div>
          )}
        </div>

        {rematchState === 'opponent_ready' && (
          <div className="rematch-notice">상대방이 재대결을 요청했습니다!</div>
        )}

        <div className="modal-actions">
          {!isOpponentDisconnected && (
            <button
              type="button"
              className="btn-primary"
              disabled={gameMode === 'remote' && rematchState === 'waiting'}
              onClick={onRestart}
            >
              {restartLabel}
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={onReturnToMenu}>
            메뉴로 돌아가기
          </button>
        </div>
      </div>
    </div>
  );
};

export default GameOverModal;
