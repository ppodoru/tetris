import React, { useState } from 'react';
import { IconGamepad, IconPlay } from './Icons';

interface WelcomeNameModalProps {
  defaultName: string;
  onConfirm: (name: string) => void;
  onSkip: () => void;
}

const WelcomeNameModal: React.FC<WelcomeNameModalProps> = ({
  defaultName,
  onConfirm,
  onSkip,
}) => {
  const [inputValue, setInputValue] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed) {
      setError('닉네임을 1글자 이상 입력해 주세요.');
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <div className="modal-backdrop">
      <div className="glass-modal welcome-name-modal">
        <div className="welcome-emblem">
          <IconGamepad size={28} />
        </div>

        <div className="welcome-copy">
          <span className="welcome-kicker">WELCOME TO NEON TETRIS</span>
          <h2>플레이어 닉네임 설정</h2>
          <p>리더보드와 1v1 대전에서 상대방에게 보여질 이름을 정해 주세요.</p>
        </div>

        <form className="welcome-form" onSubmit={handleSubmit}>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (error) setError('');
            }}
            placeholder={`예: 테트리스고수 (최대 12자)`}
            maxLength={12}
            autoFocus
            className="welcome-name-input"
          />
          {error && <p className="error-text">{error}</p>}

          <button type="submit" className="btn-primary lg full">
            <IconPlay size={15} />
            <span>이 이름으로 시작하기</span>
          </button>
        </form>

        <button type="button" className="btn-mini-link" onClick={onSkip}>
          기본 이름({defaultName})으로 계속하기
        </button>
      </div>
    </div>
  );
};

export default WelcomeNameModal;
