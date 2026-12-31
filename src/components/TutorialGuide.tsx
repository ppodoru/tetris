import React from 'react';
import { ATTACK_TABLE, TUTORIAL_STEPS, type TutorialStep } from '../tutorial';
import {
  IconBook,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconRefresh,
  IconSwords,
} from './Icons';

interface TutorialPanelProps {
  step: TutorialStep;
  stepIndex: number;
  completedIds: string[];
  onSelectStep: (idx: number) => void;
  onRetryStep: () => void;
  onOpenGuideModal: () => void;
}

export const TutorialPanel: React.FC<TutorialPanelProps> = ({
  step,
  stepIndex,
  completedIds,
  onSelectStep,
  onRetryStep,
  onOpenGuideModal,
}) => {
  const total = TUTORIAL_STEPS.length;
  const isDone = completedIds.includes(step.id);

  return (
    <aside className="tutorial-panel" onPointerDown={(e) => e.stopPropagation()}>
      {/* Clean Top Step Navigator: Large Prev / Progress + Title / Large Next */}
      <div className="tut-top-nav">
        <button
          type="button"
          className="tut-arrow-btn"
          disabled={stepIndex === 0}
          onClick={() => onSelectStep(stepIndex - 1)}
          aria-label="이전 단계"
        >
          <IconChevronLeft size={18} />
        </button>

        <div className="tut-title-center">
          <div className="tut-meta-line">
            <span className="tut-badge">
              {step.stepNumber} / {total}
            </span>
            {isDone && (
              <span className="tut-done-tag">
                <IconCheck size={11} />
                완료
              </span>
            )}
          </div>
          <h3>{step.title}</h3>
        </div>

        <button
          type="button"
          className="tut-arrow-btn"
          disabled={stepIndex >= total - 1}
          onClick={() => onSelectStep(stepIndex + 1)}
          aria-label="다음 단계"
        >
          <IconChevronRight size={18} />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="mini-progress-track">
        <div
          className="mini-progress-fill gold"
          style={{ width: `${((stepIndex + 1) / total) * 100}%` }}
        />
      </div>

      {/* Simple Numbered 1 -> 2 -> 3 Action Steps */}
      <div className="tut-steps-list pc-only-list">
        {step.pcActions.map((text, idx) => (
          <div key={idx} className="tut-action-line">
            <span className="tut-step-num">{idx + 1}</span>
            <span>{text}</span>
          </div>
        ))}
      </div>

      <div className="tut-steps-list mobile-only-list">
        {step.mobileActions.map((text, idx) => (
          <div key={idx} className="tut-action-line">
            <span className="tut-step-num">{idx + 1}</span>
            <span>{text}</span>
          </div>
        ))}
      </div>

      {/* Just 2 Big, Comfortable Utility Buttons */}
      <div className="tut-simple-footer">
        <button type="button" className="btn-ghost tut-util-btn" onClick={onRetryStep}>
          <IconRefresh size={15} />
          <span>이 단계 다시하기</span>
        </button>
        <button type="button" className="btn-ghost tut-util-btn" onClick={onOpenGuideModal}>
          <IconSwords size={15} />
          <span>1v1 공격표</span>
        </button>
      </div>
    </aside>
  );
};

interface TutorialClearOverlayProps {
  step: TutorialStep;
  stepIndex: number;
  onNextStep: () => void;
  onRetryStep: () => void;
  onFinishTutorial: () => void;
}

export const TutorialClearOverlay: React.FC<TutorialClearOverlayProps> = ({
  step,
  stepIndex,
  onNextStep,
  onRetryStep,
  onFinishTutorial,
}) => {
  const isLastStep = stepIndex >= TUTORIAL_STEPS.length - 1;

  return (
    <div
      className="tutorial-clear-backdrop"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="tutorial-clear-card">
        <div className="clear-check-circle">
          <IconCheck size={24} />
        </div>
        <h4>STAGE CLEAR!</h4>
        <p>{step.clearSummary}</p>

        <div className="clear-card-actions">
          {isLastStep ? (
            <button type="button" className="btn-accent green full" onClick={onFinishTutorial}>
              <span>튜토리얼 완료! 홈으로</span>
            </button>
          ) : (
            <button type="button" className="btn-primary full" onClick={onNextStep}>
              <span>다음 단계 ({stepIndex + 2}/{TUTORIAL_STEPS.length})</span>
              <IconChevronRight size={16} />
            </button>
          )}
          <button type="button" className="btn-ghost sm full" onClick={onRetryStep}>
            <IconRefresh size={14} />
            <span>한 번 더 연습</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface AttackGuideModalProps {
  onClose: () => void;
  onStartTutorial?: () => void;
}

export const AttackGuideModal: React.FC<AttackGuideModalProps> = ({
  onClose,
  onStartTutorial,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-modal guide-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <IconBook size={20} className="accent-icon" />
            <h2>1v1 공격표 &amp; 핵심 규칙</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <IconClose size={18} />
          </button>
        </div>

        <div className="guide-scroll-body">
          <div className="guide-rule-cards">
            <div className="guide-rule-card">
              <strong>빨간 게이지 막기 (상쇄)</strong>
              <p>
                줄을 못 지우고 블록을 놓으면 회색 줄이 올라옵니다. 반대로{' '}
                <b>줄을 지우면 올라오지 않고 내 공격만큼 빨간 게이지가 먼저 깎입니다.</b>
              </p>
            </div>
            <div className="guide-rule-card">
              <strong>T-Spin &amp; 모바일 양방향 회전</strong>
              <p>
                T 블록을 홈 바닥에 내린 뒤 <b>회전으로 쏙 끼워 넣으면</b> 2줄만 지워도 4줄 공격!
                모바일은 <b>왼쪽 탭(↺) · 오른쪽 탭(↻)</b>으로 양쪽 모두 가능합니다.
              </p>
            </div>
          </div>

          <table className="attack-guide-table">
            <thead>
              <tr>
                <th>기술</th>
                <th>라인</th>
                <th>공격</th>
                <th>설명</th>
              </tr>
            </thead>
            <tbody>
              {ATTACK_TABLE.map((row) => (
                <tr key={row.move} className={row.highlight ? `hl-${row.highlight}` : ''}>
                  <td className="atk-move">{row.move}</td>
                  <td className="atk-lines">{row.lines}</td>
                  <td className="atk-val">{row.attack}</td>
                  <td className="atk-note">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="modal-actions">
          {onStartTutorial && (
            <button type="button" className="btn-primary" onClick={onStartTutorial}>
              실습 튜토리얼 시작하기
            </button>
          )}
          <button type="button" className="btn-ghost" onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};
