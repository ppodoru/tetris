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
  isStepCleared: boolean;
  onSelectStep: (idx: number) => void;
  onRetryStep: () => void;
  onNextStep: () => void;
  onOpenGuideModal: () => void;
  onFinishTutorial: () => void;
}

export const TutorialPanel: React.FC<TutorialPanelProps> = ({
  step,
  stepIndex,
  completedIds,
  isStepCleared,
  onSelectStep,
  onRetryStep,
  onNextStep,
  onOpenGuideModal,
  onFinishTutorial,
}) => {
  const isLastStep = stepIndex >= TUTORIAL_STEPS.length - 1;

  return (
    <aside className="tutorial-panel" onPointerDown={(e) => e.stopPropagation()}>
      {/* Step Dots Selector */}
      <div className="tut-step-dots">
        {TUTORIAL_STEPS.map((s, idx) => {
          const done = completedIds.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              className={`tut-dot ${idx === stepIndex ? 'active' : ''} ${done ? 'done' : ''}`}
              onClick={() => onSelectStep(idx)}
              title={`${s.stepNumber}. ${s.title}`}
            >
              {done ? <IconCheck size={11} /> : s.stepNumber}
            </button>
          );
        })}
      </div>

      {/* Header */}
      <div className="tut-head">
        <span className="tut-badge">{step.badge}</span>
        <h3>{step.title}</h3>
      </div>

      {/* Goal Banner */}
      <div className={`tut-goal-box ${isStepCleared ? 'cleared' : ''}`}>
        <span className="tut-goal-label">{isStepCleared ? 'MISSION CLEAR!' : 'MISSION'}</span>
        <p>{isStepCleared ? '완벽합니다! 다음 단계로 넘어가 보세요.' : step.goalText}</p>
      </div>

      {/* Description & Hints */}
      <p className="tut-desc">{step.description}</p>

      <div className="tut-hints">
        <div className="tut-hint-row pc-only-hint">
          <strong>PC</strong>
          <span>{step.pcHint}</span>
        </div>
        <div className="tut-hint-row mobile-only-hint">
          <strong>TOUCH</strong>
          <span>{step.mobileHint}</span>
        </div>
      </div>

      <div className="tut-tip-box">
        <span>TIP</span>
        <p>{step.tip}</p>
      </div>

      {/* Actions */}
      <div className="tut-actions">
        <div className="tut-nav-row">
          <button
            type="button"
            className="btn-ghost sm"
            disabled={stepIndex === 0}
            onClick={() => onSelectStep(stepIndex - 1)}
          >
            <IconChevronLeft size={15} />
            <span>이전</span>
          </button>
          <button type="button" className="btn-ghost sm" onClick={onRetryStep}>
            <IconRefresh size={14} />
            <span>다시</span>
          </button>
          <button type="button" className="btn-ghost sm" onClick={onOpenGuideModal}>
            <IconSwords size={14} />
            <span>공격표</span>
          </button>
        </div>

        {isStepCleared ? (
          isLastStep ? (
            <button type="button" className="btn-accent green full" onClick={onFinishTutorial}>
              <IconCheck size={16} />
              <span>튜토리얼 마스터 완료!</span>
            </button>
          ) : (
            <button type="button" className="btn-primary full" onClick={onNextStep}>
              <span>다음 단계 ({stepIndex + 2}/{TUTORIAL_STEPS.length})</span>
              <IconChevronRight size={16} />
            </button>
          )
        ) : (
          !isLastStep && (
            <button type="button" className="btn-ghost sm full" onClick={onNextStep}>
              <span>이 단계 건너뛰기</span>
              <IconChevronRight size={15} />
            </button>
          )
        )}
      </div>
    </aside>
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
              <strong>가비지 상쇄 규칙</strong>
              <p>
                줄을 지우지 않고 블록을 놓으면 왼쪽 빨간 게이지만큼 회색 줄이 올라옵니다. 반대로{' '}
                <b>줄을 지운 턴에는 올라오지 않고 내 공격력만큼 먼저 상쇄</b>됩니다.
              </p>
            </div>
            <div className="guide-rule-card">
              <strong>T-Spin 3-코너 규칙 (모바일 양방향 회전!)</strong>
              <p>
                T 블록을 홈에 내린 뒤 <b>마지막 동작이 회전</b>이고, T 주변 4개 모서리 중 3개 이상이
                막혀 있으면 발동! 모바일은 <b>화면 왼쪽 탭 = 반시계(↺)</b>,{' '}
                <b>오른쪽 탭 = 시계(↻)</b>로 양쪽 모두 T-Spin이 가능합니다.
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
