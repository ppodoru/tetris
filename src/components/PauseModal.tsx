import React, { useEffect } from 'react';
import type { GameMode } from '../constants';
import { IconClose, IconPlay, IconRefresh, IconSettings } from './Icons';

interface PauseModalProps {
  gameMode: GameMode;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onQuitToMenu: () => void;
}

const PauseModal: React.FC<PauseModalProps> = ({
  gameMode,
  onResume,
  onRestart,
  onOpenSettings,
  onQuitToMenu,
}) => {
  const isRemote = gameMode === 'remote';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        onResume();
      } else if (e.code === 'KeyR' && !isRemote) {
        e.preventDefault();
        e.stopPropagation();
        onRestart();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isRemote, onResume, onRestart]);

  return (
    <div className="modal-backdrop">
      <div className="glass-modal pause-modal">
        <h2>{isRemote ? 'MATCH MENU' : 'PAUSED'}</h2>
        <p className="pause-hint">
          {isRemote
            ? '온라인 대전 중에는 보드가 멈추지 않습니다.'
            : '게임이 일시정지되었습니다. ESC 또는 Space로 계속하세요.'}
        </p>

        <div className="pause-actions">
          <button type="button" className="btn-primary" onClick={onResume}>
            <IconPlay size={16} />
            <span>계속하기</span>
            <kbd className="btn-kbd">Space</kbd>
          </button>
          {!isRemote && (
            <button type="button" className="btn-accent blue" onClick={onRestart}>
              <IconRefresh size={16} />
              <span>처음부터 다시</span>
              <kbd className="btn-kbd">R</kbd>
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={onOpenSettings}>
            <IconSettings size={16} />
            <span>설정 (키 / 감도 / 오디오)</span>
          </button>
          <button type="button" className="btn-danger" onClick={onQuitToMenu}>
            <IconClose size={16} />
            <span>메뉴로 나가기</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default PauseModal;
