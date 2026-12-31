import React, { useEffect, useRef } from 'react';
import {
  ADVANCED_TUTORIAL_STEPS,
  ATTACK_TABLE,
  BASIC_TUTORIAL_STEPS,
  DRILL_FILTERS,
  type DrillFilter,
  type DrillScenario,
  type DrillStats,
  type TrainingTrack,
  type TutorialStep,
} from '../tutorial';
import {
  IconBolt,
  IconBook,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconRefresh,
  IconSwords,
} from './Icons';

interface TutorialTopBarProps {
  track: TrainingTrack;
  onSelectTrack: (track: TrainingTrack) => void;
  step: TutorialStep;
  stepIndex: number;
  trackTotal: number;
  completedIds: string[];
  onSelectStep: (idx: number) => void;
  onRetryStep: () => void;
  onOpenGuideModal: () => void;
  // Drill mode props
  drillScenario: DrillScenario | null;
  drillFilter: DrillFilter;
  onSelectDrillFilter: (filter: DrillFilter) => void;
  drillHintsOn: boolean;
  onToggleDrillHints: () => void;
  drillStreak: number;
  drillStats: DrillStats;
  onNextDrill: () => void;
}

export const TutorialTopBar: React.FC<TutorialTopBarProps> = ({
  track,
  onSelectTrack,
  step,
  stepIndex,
  trackTotal,
  completedIds,
  onSelectStep,
  onRetryStep,
  onOpenGuideModal,
  drillScenario,
  drillFilter,
  onSelectDrillFilter,
  drillHintsOn,
  onToggleDrillHints,
  drillStreak,
  drillStats,
  onNextDrill,
}) => {
  const isDone = completedIds.includes(step.id);
  const basicDone = BASIC_TUTORIAL_STEPS.filter((s) => completedIds.includes(s.id)).length;
  const advDone = ADVANCED_TUTORIAL_STEPS.filter((s) => completedIds.includes(s.id)).length;
  const avgSec =
    drillStats.totalSolved > 0 ? (drillStats.totalSec / drillStats.totalSolved).toFixed(1) : '--';

  return (
    <div className="tutorial-topbar-wrap" onPointerDown={(e) => e.stopPropagation()}>
      {/* ROW 1: 3-TRACK DOJO SWITCHER */}
      <div className="dojo-track-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={track === 'basic'}
          className={`dojo-track-tab ${track === 'basic' ? 'active' : ''}`}
          onClick={() => onSelectTrack('basic')}
        >
          <span>입문 코스</span>
          <em>
            {basicDone}/{BASIC_TUTORIAL_STEPS.length}
          </em>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={track === 'advanced'}
          className={`dojo-track-tab adv ${track === 'advanced' ? 'active' : ''}`}
          onClick={() => onSelectTrack('advanced')}
        >
          <span>고급 T-Spin</span>
          <em>
            {advDone}/{ADVANCED_TUTORIAL_STEPS.length}
          </em>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={track === 'drill'}
          className={`dojo-track-tab drill ${track === 'drill' ? 'active' : ''}`}
          onClick={() => onSelectTrack('drill')}
        >
          <IconBolt size={12} />
          <span>무한 연습</span>
          {drillStats.bestStreak > 0 && <em>🔥{drillStats.bestStreak}</em>}
        </button>
      </div>

      {/* ROW 2: STEP NAV OR DRILL CONTROL BAR */}
      {track !== 'drill' ? (
        <div className="tutorial-topbar">
          <button
            type="button"
            className="tut-nav-btn"
            disabled={stepIndex === 0}
            onClick={() => onSelectStep(stepIndex - 1)}
            aria-label="이전 단계"
          >
            <IconChevronLeft size={17} />
          </button>

          <div className="tut-bar-center">
            <div className="tut-bar-title">
              <span className={`tut-badge ${track === 'advanced' ? 'adv' : ''}`}>
                {step.stepNumber}/{trackTotal}
              </span>
              <strong>{step.title}</strong>
              {isDone && (
                <span className="tut-done-tag">
                  <IconCheck size={10} />
                </span>
              )}
            </div>
            <div className="mini-progress-track">
              <div
                className={`mini-progress-fill ${track === 'advanced' ? 'adv' : 'gold'}`}
                style={{ width: `${((stepIndex + 1) / trackTotal) * 100}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            className="tut-nav-btn"
            disabled={stepIndex >= trackTotal - 1}
            onClick={() => onSelectStep(stepIndex + 1)}
            aria-label="다음 단계"
          >
            <IconChevronRight size={17} />
          </button>

          <div className="tut-bar-divider" />

          <button
            type="button"
            className="tut-nav-btn"
            onClick={onRetryStep}
            title="이 단계 다시하기"
            aria-label="이 단계 다시하기"
          >
            <IconRefresh size={15} />
          </button>

          <button
            type="button"
            className="tut-nav-btn accent"
            onClick={onOpenGuideModal}
            title="1v1 공격표 보기"
            aria-label="1v1 공격표"
          >
            <IconSwords size={15} />
          </button>
        </div>
      ) : (
        <div className="tutorial-topbar drill-bar">
          <div className="drill-meta-col">
            <div className="tut-bar-title">
              <span className="tut-badge drill">{drillScenario?.badge || 'DRILL'}</span>
              <strong>{drillScenario?.title || 'T-Spin 무한 연습'}</strong>
            </div>
            <div className="drill-kpi-row">
              <span className={`drill-kpi streak ${drillStreak >= 3 ? 'hot' : ''}`}>
                🔥 {drillStreak}연속
              </span>
              <span className="drill-kpi">BEST {drillStats.bestStreak}</span>
              <span className="drill-kpi">⚡ {avgSec}s</span>
            </div>
          </div>

          <div className="drill-controls">
            <button
              type="button"
              className={`drill-hint-btn ${drillHintsOn ? 'on' : 'off'}`}
              onClick={onToggleDrillHints}
              title="보드 가이드 힌트 켜기/끄기"
            >
              {drillHintsOn ? '힌트 ON' : '힌트 OFF'}
            </button>

            <button
              type="button"
              className="tut-nav-btn"
              onClick={onRetryStep}
              title="현재 문제 다시하기"
              aria-label="현재 문제 다시하기"
            >
              <IconRefresh size={15} />
            </button>

            <button
              type="button"
              className="tut-nav-btn"
              onClick={onNextDrill}
              title="다른 문제로 넘기기"
              aria-label="다른 문제"
            >
              <IconChevronRight size={17} />
            </button>

            <button
              type="button"
              className="tut-nav-btn accent"
              onClick={onOpenGuideModal}
              title="1v1 공격표 보기"
              aria-label="1v1 공격표"
            >
              <IconSwords size={15} />
            </button>
          </div>
        </div>
      )}

      {/* ROW 3 (DRILL ONLY): FOCUS FILTER CHIPS */}
      {track === 'drill' && (
        <div className="drill-filter-row" role="group" aria-label="드릴 유형 필터">
          {DRILL_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`drill-filter-chip ${drillFilter === f.id ? 'active' : ''}`}
              onClick={() => onSelectDrillFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface TutorialClearOverlayProps {
  track: 'basic' | 'advanced';
  step: TutorialStep;
  stepIndex: number;
  trackTotal: number;
  shortcutsEnabled?: boolean;
  onNextStep: () => void;
  onRetryStep: () => void;
  onAdvanceTrack: () => void;
}

export const TutorialClearOverlay: React.FC<TutorialClearOverlayProps> = ({
  track,
  step,
  stepIndex,
  trackTotal,
  shortcutsEnabled = true,
  onNextStep,
  onRetryStep,
  onAdvanceTrack,
}) => {
  const isLastStep = stepIndex >= trackTotal - 1;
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

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (isLastStep) onAdvanceTrack();
        else onNextStep();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        e.stopPropagation();
        onRetryStep();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [shortcutsEnabled, isLastStep, onAdvanceTrack, onNextStep, onRetryStep]);

  return (
    <div className="tutorial-clear-backdrop" onPointerDown={(e) => e.stopPropagation()}>
      <div className="tutorial-clear-card">
        <div className={`clear-check-circle ${track === 'advanced' ? 'adv' : ''}`}>
          <IconCheck size={24} />
        </div>
        <h4>{track === 'advanced' ? 'PRO SKILL CLEAR!' : 'STAGE CLEAR!'}</h4>
        <p>{step.clearSummary}</p>

        <div className="clear-card-actions">
          {isLastStep ? (
            <button type="button" className="btn-accent green full" onClick={onAdvanceTrack}>
              <span>
                {track === 'basic'
                  ? '고급 T-Spin 코스 도전하기 →'
                  : 'T-Spin 무한 연습 도장 도전 →'}
              </span>
              <kbd className="btn-kbd dark">Space</kbd>
            </button>
          ) : (
            <button type="button" className="btn-primary full" onClick={onNextStep}>
              <span>
                다음 단계 ({stepIndex + 2}/{trackTotal})
              </span>
              <kbd className="btn-kbd">Space</kbd>
            </button>
          )}
          <button type="button" className="btn-ghost sm full" onClick={onRetryStep}>
            <IconRefresh size={14} />
            <span>한 번 더 연습</span>
            <kbd className="btn-kbd">R</kbd>
          </button>
        </div>
      </div>
    </div>
  );
};

interface DrillFeedbackOverlayProps {
  status: 'success' | 'fail';
  goalLabel: string;
  clearSec: number;
  streak: number;
  hintsOn: boolean;
  shortcutsEnabled?: boolean;
  onRetry: () => void;
  onNext: () => void;
  onEnableHints: () => void;
}

export const DrillFeedbackOverlay: React.FC<DrillFeedbackOverlayProps> = ({
  status,
  goalLabel,
  clearSec,
  streak,
  hintsOn,
  shortcutsEnabled = true,
  onRetry,
  onNext,
  onEnableHints,
}) => {
  const openedAtRef = useRef<number>(0);

  useEffect(() => {
    openedAtRef.current = performance.now();
  }, [status]);

  useEffect(() => {
    if (!shortcutsEnabled || status !== 'fail') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (performance.now() - openedAtRef.current < 320) return;

      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyR') {
        e.preventDefault();
        e.stopPropagation();
        onRetry();
      } else if (e.code === 'KeyN' || e.code === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        onNext();
      } else if (e.code === 'KeyH' && !hintsOn) {
        e.preventDefault();
        e.stopPropagation();
        onEnableHints();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [shortcutsEnabled, status, hintsOn, onRetry, onNext, onEnableHints]);

  if (status === 'success') {
    return (
      <div className="drill-success-toast" onPointerDown={(e) => e.stopPropagation()}>
        <div className="drill-success-badge">
          <IconCheck size={16} />
          <span>{goalLabel} 성공!</span>
        </div>
        <div className="drill-success-meta">
          <span>🔥 {streak}연속</span>
          <span>⚡ {clearSec.toFixed(1)}s</span>
          <span>다음 문제 준비 중...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="tutorial-clear-backdrop" onPointerDown={(e) => e.stopPropagation()}>
      <div className="tutorial-clear-card fail">
        <div className="clear-check-circle fail">
          <IconClose size={22} />
        </div>
        <h4>아쉬워요! T-Spin 실패</h4>
        <p>
          블록을 바닥까지 <b>천천히 내린 뒤(Soft Drop)</b> 지붕 방향으로 <b>회전</b>시켜 끼워
          넣으세요.
        </p>

        <div className="clear-card-actions">
          <button type="button" className="btn-primary full" onClick={onRetry}>
            <IconRefresh size={15} />
            <span>같은 문제 다시 도전</span>
            <kbd className="btn-kbd">Space</kbd>
          </button>
          {!hintsOn && (
            <button type="button" className="btn-accent gold full" onClick={onEnableHints}>
              <span>힌트 켜고 다시 풀기</span>
              <kbd className="btn-kbd dark">H</kbd>
            </button>
          )}
          <button type="button" className="btn-ghost sm full" onClick={onNext}>
            <span>다른 랜덤 문제</span>
            <kbd className="btn-kbd">N</kbd>
          </button>
        </div>
      </div>
    </div>
  );
};

interface RushTopBarProps {
  difficultyLabel: string;
  solved: number;
  target: number;
  scenario: DrillScenario | null;
  mistakes: number;
  practiceMode: boolean;
  onTogglePracticeMode: () => void;
  onRestartPuzzle: () => void;
  onSkipPuzzle: () => void;
}

export const RushTopBar: React.FC<RushTopBarProps> = ({
  difficultyLabel,
  solved,
  target,
  scenario,
  mistakes,
  practiceMode,
  onTogglePracticeMode,
  onRestartPuzzle,
  onSkipPuzzle,
}) => {
  return (
    <div className="rush-topbar" onPointerDown={(e) => e.stopPropagation()}>
      <div className="rush-meta-col">
        <div className="tut-bar-title">
          <span className={`tut-badge ${practiceMode ? 'drill' : 'adv'}`}>
            {difficultyLabel} {Math.min(solved + 1, target)}/{target}
          </span>
          <strong>{scenario?.title || 'T-Spin 러시'}</strong>
          {practiceMode ? (
            <span className="rush-practice-pill">연습 · 미기록</span>
          ) : mistakes > 0 ? (
            <span className="rush-miss-pill">MISS {mistakes} (+{(mistakes * 2.5).toFixed(1)}s)</span>
          ) : null}
        </div>
      </div>

      <div className="drill-controls">
        <button
          type="button"
          className={`drill-hint-btn ${practiceMode ? 'on' : 'off'}`}
          onClick={onTogglePracticeMode}
          title={
            practiceMode
              ? '연습 모드 종료하고 실전 기록 모드로 새 시작'
              : '연습 모드 켜기 (힌트 ON · 리더보드 미기록)'
          }
        >
          {practiceMode ? '연습(힌트) ON' : '연습 모드'}
        </button>

        <button
          type="button"
          className="tut-nav-btn"
          onClick={onRestartPuzzle}
          title="현재 문제만 다시하기 (R)"
          aria-label="현재 문제 다시하기"
        >
          <IconRefresh size={15} />
        </button>

        {practiceMode && (
          <button
            type="button"
            className="tut-nav-btn"
            onClick={onSkipPuzzle}
            title="다른 문제로 넘기기 (N)"
            aria-label="다른 문제"
          >
            <IconChevronRight size={17} />
          </button>
        )}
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
              <strong>TETR.IO 가비지 · 상쇄 &amp; 버퍼존</strong>
              <p>
                공격이 오면 <b>0.5초 노란 유예</b> 후 빨간 게이지가 되며, 한 번에{' '}
                <b>최대 8줄</b>까지만 올라옵니다. 줄을 지우면 내 공격만큼 게이지가 먼저 상쇄되고,
                20행 위 <b>4줄 버퍼존</b> 덕분에 꼭대기에서도 파고 내려와 역전할 수 있습니다.
              </p>
            </div>
            <div className="guide-rule-card">
              <strong>All-Spin · B2B Surge · 마진 타임</strong>
              <p>
                T뿐 아니라 <b>Z/S/L/J/I</b>도 4방향이 막힌 회전으로 지우면 <b>B2B가 유지</b>됩니다.
                B2B <b>4연속 이상</b> 쌓은 뒤 일반 클리어 시 <b>⚡ SURGE 폭딜</b>이 터지며,
                1v1 <b>1분 30초</b>부터는 공격 배율이 최대 <b>×3.0</b>까지 상승합니다!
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
              트레이닝 도장 열기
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
