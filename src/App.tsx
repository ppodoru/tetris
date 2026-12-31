import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import './App.css';
import { TetrisEngine } from './engine';
import { TetrisAI, type AIPlan } from './ai';
import TetrisBoard, { type BoardFxHandle } from './components/TetrisBoard';
import BackgroundCanvas, { type BackgroundFxHandle } from './components/BackgroundCanvas';
import StartMenu from './components/StartMenu';
import SettingsModal from './components/SettingsModal';
import GameOverModal from './components/GameOverModal';
import PauseModal from './components/PauseModal';
import WelcomeNameModal from './components/WelcomeNameModal';
import {
  AttackGuideModal,
  DrillFeedbackOverlay,
  RushTopBar,
  TutorialClearOverlay,
  TutorialTopBar,
} from './components/TutorialGuide';
import {
  IconBolt,
  IconBook,
  IconBot,
  IconGlobe,
  IconInfinity,
  IconPause,
  IconPlay,
  IconSettings,
  IconSync,
  IconVolumeOff,
  IconVolumeOn,
} from './components/Icons';
import {
  AI_DIFFICULTIES,
  COLORS,
  SPRINT_TARGET_LINES,
  TSPIN_FREE_RULES,
  TSPIN_RUSH_MODES,
  getGravityMs,
  type AIDifficulty,
  type AudioSettings,
  type GameMode,
  type HandlingSettings,
  type KeyBindings,
  type TSpinFreeRule,
  type TSpinRushDifficulty,
} from './constants';
import { TetrisP2PClient, type GameActionPayload } from './p2p';
import { soundEngine } from './sound';
import {
  clearLeaderboardStore,
  createMatchId,
  loadLeaderboardStore,
  mergeLeaderboardStores,
  recordAIVictory,
  recordBattleMatch,
  recordMarathonAchievement,
  recordSprintAchievement,
  recordTSpinFreeAchievement,
  recordTSpinRushAchievement,
  saveLeaderboardStore,
  type LeaderboardStore,
  type MatchRecord,
} from './leaderboard';
import {
  ADVANCED_TUTORIAL_STEPS,
  BASIC_TUTORIAL_STEPS,
  generateDrillScenario,
  generateRushWaveScenario,
  getStepsForTrack,
  loadCompletedTutorialIds,
  loadDrillStats,
  markTutorialStepCompleted,
  saveDrillStats,
  type DrillCategory,
  type DrillFilter,
  type DrillScenario,
  type DrillStats,
  type TrainingTrack,
} from './tutorial';
import {
  clearActiveRoomSession,
  confirmPlayerName,
  formatTime,
  getKeyDisplayName,
  isLocalNetworkHost,
  loadActiveRoomSession,
  loadBindings,
  loadHandling,
  loadPlayerName,
  loadVisualSettings,
  needsPlayerNameSetup,
  saveActiveRoomSession,
  saveBindings,
  saveHandling,
  savePlayerName,
  saveVisualSettings,
  type ActiveRoomSession,
  type VisualSettings,
} from './storage';

function readInviteRoomFromUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code && /^[A-Za-z0-9]{4,8}$/.test(code.trim())) {
      return code.trim().toUpperCase();
    }
  } catch {
    // ignore
  }
  return '';
}

function App() {
  // Core engines (stable instances, mutated only via methods)
  const [playerEngine] = useState(() => new TetrisEngine());
  const [cpuEngine] = useState(() => new TetrisEngine());
  const [, setTick] = useState(0);

  const playerFxRef = useRef<BoardFxHandle>(null);
  const cpuFxRef = useRef<BoardFxHandle>(null);
  const bgFxRef = useRef<BackgroundFxHandle>(null);
  const appRef = useRef<HTMLDivElement>(null);
  const touchArenaRef = useRef<HTMLElement>(null);
  const gestureRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastStepX: number;
    lastStepY: number;
    startTime: number;
    moved: boolean;
    horizontalMoved: boolean;
    softDropSteps: number;
    holdTriggered: boolean;
  } | null>(null);
  const activePointersRef = useRef<
    Map<number, { startX: number; startY: number; startTime: number }>
  >(new Map());
  const twoFingerStateRef = useRef<{
    active: boolean;
    hadMultiTouch: boolean;
    secondaryId: number | null;
    secondaryStartX: number;
    secondaryStartY: number;
    secondaryLastX: number;
    secondaryLastY: number;
    secondaryStartTime: number;
    secondaryMoved: boolean;
  }>({
    active: false,
    hadMultiTouch: false,
    secondaryId: null,
    secondaryStartX: 0,
    secondaryStartY: 0,
    secondaryLastX: 0,
    secondaryLastY: 0,
    secondaryStartTime: 0,
    secondaryMoved: false,
  });

  // Settings
  const [bindings, setBindings] = useState<KeyBindings>(loadBindings);
  const [handling, setHandling] = useState<HandlingSettings>(loadHandling);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => soundEngine.getSettings());
  const [visualSettings, setVisualSettings] = useState<VisualSettings>(loadVisualSettings);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Player & unified leaderboard store
  const [playerName, setPlayerName] = useState(loadPlayerName);
  const [showNamePrompt, setShowNamePrompt] = useState<boolean>(needsPlayerNameSetup);
  const [leaderboardStore, setLeaderboardStore] = useState<LeaderboardStore>(() =>
    loadLeaderboardStore(loadPlayerName())
  );
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Game session state
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [gameMode, setGameMode] = useState<GameMode>('menu');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('normal');
  const [sessionId, setSessionId] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);

  // Training Dojo (Basic + Advanced T-Spin + Infinite Drill) & Attack Guide state
  const [tutorialTrack, setTutorialTrack] = useState<TrainingTrack>('basic');
  const [tutorialStepIdx, setTutorialStepIdx] = useState(0);
  const [isTutorialCleared, setIsTutorialCleared] = useState(false);
  const [completedTutorialIds, setCompletedTutorialIds] = useState<string[]>(
    loadCompletedTutorialIds
  );
  const [drillScenario, setDrillScenario] = useState<DrillScenario | null>(null);
  const [drillFilter, setDrillFilter] = useState<DrillFilter>('all');
  const [drillHintsOn, setDrillHintsOn] = useState(true);
  const [drillStreak, setDrillStreak] = useState(0);
  const [drillStats, setDrillStats] = useState<DrillStats>(loadDrillStats);
  const [drillOutcome, setDrillOutcome] = useState<'playing' | 'success' | 'fail'>('playing');
  const [drillLastClearSec, setDrillLastClearSec] = useState(0);
  const [isAttackGuideOpen, setIsAttackGuideOpen] = useState(false);

  const tutorialTrackRef = useRef<TrainingTrack>('basic');
  const tutorialStepIdxRef = useRef(0);
  const isTutorialClearedRef = useRef(false);
  const drillScenarioRef = useRef<DrillScenario | null>(null);
  const drillFilterRef = useRef<DrillFilter>('all');
  const drillStreakRef = useRef(0);
  const drillStatsRef = useRef<DrillStats>(drillStats);
  const drillOutcomeRef = useRef<'playing' | 'success' | 'fail'>('playing');
  const drillStartedAtRef = useRef<number>(0);
  const drillAutoNextTimerRef = useRef<number | null>(null);
  const startDrillRef = useRef<
    (scenario?: DrillScenario, resetStreak?: boolean, overrideFilter?: DrillFilter) => void
  >(() => {});

  // T-Spin Rush (초급/중급/고급) & Free-Build Challenge (10회/20PT/40ATK) state
  const [rushSolved, setRushSolved] = useState(0);
  const [rushMistakes, setRushMistakes] = useState(0);
  const [rushScenario, setRushScenario] = useState<DrillScenario | null>(null);
  const [tspinRushDiff, setTspinRushDiff] = useState<TSpinRushDifficulty>('beginner');
  const [rushPracticeMode, setRushPracticeMode] = useState(false);
  const [showRushStartChoice, setShowRushStartChoice] = useState(false);
  const [freeTspins, setFreeTspins] = useState(0);
  const [tspinFreeRule, setTspinFreeRule] = useState<TSpinFreeRule>('count10');
  const rushSolvedRef = useRef(0);
  const rushMistakesRef = useRef(0);
  const rushPenaltySecRef = useRef(0);
  const rushScenarioRef = useRef<DrillScenario | null>(null);
  const tspinRushDiffRef = useRef<TSpinRushDifficulty>('beginner');
  const rushPracticeModeRef = useRef(false);
  const rushBusyRef = useRef(false);
  const rushTimerRef = useRef<number | null>(null);
  const rushUsedCategoriesRef = useRef<Set<DrillCategory>>(new Set());
  const rushUsedVariantsRef = useRef<Set<string>>(new Set());
  const freeTspinsRef = useRef(0);
  const tspinFreeRuleRef = useRef<TSpinFreeRule>('count10');

  // Networking & lobby state
  const [opponentName, setOpponentName] = useState('');
  const [remoteStatus, setRemoteStatus] = useState<'disconnected' | 'waiting' | 'connected'>('disconnected');
  const [availableRooms, setAvailableRooms] = useState<Array<{ code: string; hostName: string }>>([]);
  const [remoteError, setRemoteError] = useState('');
  const [lobbyView, setLobbyView] = useState<'none' | 'create' | 'join'>(() =>
    readInviteRoomFromUrl() ? 'join' : 'none'
  );
  const [networkBackend, setNetworkBackend] = useState<'socket' | 'p2p'>(() =>
    isLocalNetworkHost() ? 'socket' : 'p2p'
  );
  const [roomCode, setRoomCode] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState(readInviteRoomFromUrl);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [connectionStatusText, setConnectionStatusText] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [rematchState, setRematchState] = useState<'idle' | 'waiting' | 'opponent_ready'>('idle');
  const [savedRoomSession, setSavedRoomSession] = useState<ActiveRoomSession | null>(
    loadActiveRoomSession
  );
  const [showCreateRoomChoice, setShowCreateRoomChoice] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const p2pRef = useRef<TetrisP2PClient | null>(null);
  const roomRef = useRef<string | null>(null);
  const gameModeRef = useRef<GameMode>(gameMode);
  const playerNameRef = useRef<string>(playerName);
  const aiDifficultyRef = useRef<AIDifficulty>(aiDifficulty);
  const leaderboardRef = useRef<LeaderboardStore>(leaderboardStore);
  const gameResultReported = useRef(false);
  const soloRecordSaved = useRef(false);
  const sprintMilestoneRef = useRef(0);
  const marginMultRef = useRef(1);
  const rematchStateRef = useRef(rematchState);
  const startTimeRef = useRef<number | null>(null);
  const pausedAccumRef = useRef<number>(0);
  const pauseStartedRef = useRef<number | null>(null);

  // Input / DAS / ARR refs
  const keysPressedRef = useRef<Set<string>>(new Set());
  const horizOrderRef = useRef<Array<'left' | 'right'>>([]);
  const dasTimerRef = useRef<number | null>(null);
  const arrTimerRef = useRef<number | null>(null);
  const softDropTimerRef = useRef<number | null>(null);

  // AI step plan ref
  const aiPlanRef = useRef<AIPlan | null>(null);
  const aiThinkUntilRef = useRef<number>(0);

  const forceRender = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    gameModeRef.current = gameMode;
  }, [gameMode]);

  useEffect(() => {
    playerNameRef.current = playerName;
  }, [playerName]);

  useEffect(() => {
    aiDifficultyRef.current = aiDifficulty;
  }, [aiDifficulty]);

  useEffect(() => {
    leaderboardRef.current = leaderboardStore;
  }, [leaderboardStore]);

  useEffect(() => {
    rematchStateRef.current = rematchState;
  }, [rematchState]);

  useEffect(() => {
    tutorialTrackRef.current = tutorialTrack;
  }, [tutorialTrack]);

  useEffect(() => {
    tutorialStepIdxRef.current = tutorialStepIdx;
  }, [tutorialStepIdx]);

  useEffect(() => {
    isTutorialClearedRef.current = isTutorialCleared;
  }, [isTutorialCleared]);

  useEffect(() => {
    drillScenarioRef.current = drillScenario;
  }, [drillScenario]);

  useEffect(() => {
    drillFilterRef.current = drillFilter;
  }, [drillFilter]);

  useEffect(() => {
    drillStreakRef.current = drillStreak;
  }, [drillStreak]);

  useEffect(() => {
    drillStatsRef.current = drillStats;
  }, [drillStats]);

  useEffect(() => {
    drillOutcomeRef.current = drillOutcome;
  }, [drillOutcome]);

  useEffect(() => {
    tspinRushDiffRef.current = tspinRushDiff;
  }, [tspinRushDiff]);

  useEffect(() => {
    rushPracticeModeRef.current = rushPracticeMode;
  }, [rushPracticeMode]);

  useEffect(() => {
    tspinFreeRuleRef.current = tspinFreeRule;
  }, [tspinFreeRule]);

  const clearDrillAutoNext = useCallback(() => {
    if (drillAutoNextTimerRef.current !== null) {
      window.clearTimeout(drillAutoNextTimerRef.current);
      drillAutoNextTimerRef.current = null;
    }
  }, []);

  const clearRushTimer = useCallback(() => {
    if (rushTimerRef.current !== null) {
      window.clearTimeout(rushTimerRef.current);
      rushTimerRef.current = null;
    }
    rushBusyRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      clearDrillAutoNext();
      clearRushTimer();
    };
  }, [clearDrillAutoNext, clearRushTimer]);

  const showToast = useCallback((message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setSyncToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setSyncToast(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  const mergeIncomingLeaderboard = useCallback(
    (incoming: LeaderboardStore, notify = true) => {
      const { merged, addedMatches, updatedPlayers } = mergeLeaderboardStores(
        leaderboardRef.current,
        incoming
      );
      saveLeaderboardStore(merged);
      leaderboardRef.current = merged;
      setLeaderboardStore(merged);

      if (notify && (addedMatches > 0 || updatedPlayers > 0)) {
        const parts: string[] = [];
        if (addedMatches > 0) parts.push(`매치 +${addedMatches}`);
        if (updatedPlayers > 0) parts.push(`기록 +${updatedPlayers}`);
        showToast(`리더보드 자동 병합 완료 (${parts.join(', ')})`);
      }
    },
    [showToast]
  );

  const pushSoloSyncToServer = useCallback((store: LeaderboardStore) => {
    if (!isLocalNetworkHost()) return;
    const s = io({ reconnection: false, timeout: 1500 });
    s.on('connect', () => {
      s.emit('sync_leaderboard', store);
    });
    s.on('leaderboard_store', (serverStore) => {
      const { merged } = mergeLeaderboardStores(leaderboardRef.current, serverStore);
      saveLeaderboardStore(merged);
      leaderboardRef.current = merged;
      setLeaderboardStore(merged);
      s.disconnect();
    });
    s.on('connect_error', () => s.disconnect());
  }, []);

  const clearInputTimers = useCallback(() => {
    keysPressedRef.current.clear();
    horizOrderRef.current = [];
    if (dasTimerRef.current !== null) {
      window.clearTimeout(dasTimerRef.current);
      dasTimerRef.current = null;
    }
    if (arrTimerRef.current !== null) {
      window.clearInterval(arrTimerRef.current);
      arrTimerRef.current = null;
    }
    if (softDropTimerRef.current !== null) {
      window.clearInterval(softDropTimerRef.current);
      softDropTimerRef.current = null;
    }
  }, []);

  const cleanupNetwork = useCallback(() => {
    if (socketRef.current) {
      if (roomRef.current) {
        socketRef.current.emit('leave_room', roomRef.current);
      }
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    if (p2pRef.current) {
      p2pRef.current.disconnect();
      p2pRef.current = null;
    }
    roomRef.current = null;
    setRoomCode('');
    setIsConnecting(false);
    setIsReconnecting(false);
    setConnectionStatusText('');
    setCopiedCode(false);
    setCopiedLink(false);
  }, []);

  const sendRemoteAction = useCallback((payload: GameActionPayload) => {
    if (gameModeRef.current !== 'remote') return;
    if (socketRef.current) {
      socketRef.current.emit('game_action', {
        room: roomRef.current,
        ...payload,
      });
    } else if (p2pRef.current) {
      p2pRef.current.sendAction(payload);
    }
  }, []);

  const syncState = useCallback(() => {
    if (gameModeRef.current === 'remote') {
      sendRemoteAction({
        type: 'sync',
        state: playerEngine.getSyncSnapshot(),
      });
    }
  }, [playerEngine, sendRemoteAction]);

  const getCurrentElapsedSec = useCallback(() => {
    if (startTimeRef.current === null) return 0;
    const base = Math.max(
      0.01,
      (performance.now() - startTimeRef.current - pausedAccumRef.current) / 1000
    );
    return gameModeRef.current === 'tspin-rush' ? base + rushPenaltySecRef.current : base;
  }, []);

  // Begin or restart a match cleanly with 3-2-1-GO countdown
  const beginSession = useCallback(
    (mode: GameMode) => {
      clearDrillAutoNext();
      clearRushTimer();
      clearInputTimers();
      playerEngine.reset();
      cpuEngine.reset();
      playerFxRef.current?.resetFx();
      cpuFxRef.current?.resetFx();
      bgFxRef.current?.setDanger(false);
      aiPlanRef.current = null;
      aiThinkUntilRef.current = 0;
      gameResultReported.current = false;
      soloRecordSaved.current = false;
      sprintMilestoneRef.current = 0;
      marginMultRef.current = 1;
      startTimeRef.current = null;
      pausedAccumRef.current = 0;
      pauseStartedRef.current = null;

      rushSolvedRef.current = 0;
      rushMistakesRef.current = 0;
      rushPenaltySecRef.current = 0;
      rushBusyRef.current = false;
      rushUsedCategoriesRef.current.clear();
      rushUsedVariantsRef.current.clear();
      freeTspinsRef.current = 0;
      setRushSolved(0);
      setRushMistakes(0);
      setFreeTspins(0);

      if (mode === 'tspin-rush') {
        const first = generateRushWaveScenario(
          0,
          undefined,
          tspinRushDiffRef.current,
          undefined,
          rushUsedCategoriesRef.current,
          rushUsedVariantsRef.current
        );
        rushUsedCategoriesRef.current.add(first.category);
        if (first.variantKey) rushUsedVariantsRef.current.add(first.variantKey);
        rushScenarioRef.current = first;
        setRushScenario(first);
        playerEngine.loadScenario({
          grid: first.buildGrid(),
          queue: first.queue,
          holdPiece: first.holdPiece ?? null,
          garbageQueue: [],
        });
      } else {
        rushScenarioRef.current = null;
        setRushScenario(null);
      }

      setElapsedSec(0);
      setIsNewRecord(false);
      setIsPaused(false);
      setRematchState('idle');
      setGameMode(mode);
      setIsGameStarted(true);
      setCountdown(3);
      setSessionId((id) => id + 1);
      soundEngine.setBgmLevel(1);
      soundEngine.stopBgm();
      forceRender();
      setTimeout(() => appRef.current?.focus(), 0);
    },
    [clearDrillAutoNext, clearRushTimer, clearInputTimers, playerEngine, cpuEngine, forceRender]
  );

  // Restart ONLY the current puzzle in T-Spin Rush (essential for empty-board 7-Bag builds!)
  const restartCurrentRushPuzzle = useCallback(() => {
    const scenario = rushScenarioRef.current;
    if (!scenario || gameModeRef.current !== 'tspin-rush' || playerEngine.isVictory) return;
    clearRushTimer();
    clearInputTimers();
    if (!rushPracticeModeRef.current) {
      rushMistakesRef.current += 1;
      rushPenaltySecRef.current += 2.5;
      setRushMistakes(rushMistakesRef.current);
      setElapsedSec(getCurrentElapsedSec());
      playerFxRef.current?.triggerMilestone('RETRY +2.5s', 'SAME PUZZLE', '#ff9500');
      soundEngine.playGarbageHit();
    } else {
      playerFxRef.current?.triggerMilestone('RETRY', 'PRACTICE MODE', '#00e5ff');
    }
    playerEngine.loadScenario({
      grid: scenario.buildGrid(),
      queue: scenario.queue,
      holdPiece: scenario.holdPiece ?? null,
      garbageQueue: [],
    });
    forceRender();
    setTimeout(() => appRef.current?.focus(), 0);
  }, [clearRushTimer, clearInputTimers, getCurrentElapsedSec, playerEngine, forceRender]);

  // Skip to another random puzzle in T-Spin Rush Practice Mode (unranked)
  const skipRushPuzzle = useCallback(() => {
    if (
      gameModeRef.current !== 'tspin-rush' ||
      !rushPracticeModeRef.current ||
      playerEngine.isVictory
    ) {
      return;
    }
    clearRushTimer();
    clearInputTimers();
    const prev = rushScenarioRef.current;
    const nextSc = generateRushWaveScenario(
      rushSolvedRef.current,
      prev?.category,
      tspinRushDiffRef.current,
      prev?.variantKey,
      rushUsedCategoriesRef.current,
      rushUsedVariantsRef.current
    );
    rushUsedCategoriesRef.current.add(nextSc.category);
    if (nextSc.variantKey) rushUsedVariantsRef.current.add(nextSc.variantKey);
    rushScenarioRef.current = nextSc;
    setRushScenario(nextSc);
    playerEngine.loadScenario({
      grid: nextSc.buildGrid(),
      queue: nextSc.queue,
      holdPiece: nextSc.holdPiece ?? null,
      garbageQueue: [],
    });
    forceRender();
    setTimeout(() => appRef.current?.focus(), 0);
  }, [clearRushTimer, clearInputTimers, playerEngine, forceRender]);

  const launchTSpinRush = useCallback(
    (practice: boolean) => {
      setShowRushStartChoice(false);
      rushPracticeModeRef.current = practice;
      setRushPracticeMode(practice);
      beginSession('tspin-rush');
    },
    [beginSession]
  );

  // Keyboard shortcuts inside T-Spin Rush start mode choice modal
  useEffect(() => {
    if (!showRushStartChoice || isGameStarted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape') {
        e.preventDefault();
        setShowRushStartChoice(false);
      } else if (e.code === 'Digit1' || e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        launchTSpinRush(false);
      } else if (e.code === 'Digit2') {
        e.preventDefault();
        launchTSpinRush(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showRushStartChoice, isGameStarted, launchTSpinRush]);

  const handleToggleRushPractice = useCallback(() => {
    if (!rushPracticeModeRef.current) {
      rushPracticeModeRef.current = true;
      setRushPracticeMode(true);
      showToast('연습 모드 ON · 힌트 표시 (리더보드 미기록)');
      setTimeout(() => appRef.current?.focus(), 0);
    } else {
      rushPracticeModeRef.current = false;
      setRushPracticeMode(false);
      showToast('실전 기록 모드 시작! (힌트 OFF)');
      beginSession('tspin-rush');
    }
  }, [beginSession, showToast]);

  // Launch interactive tutorial at a given track ('basic' | 'advanced') and lesson index
  const startTutorialStep = useCallback(
    (track: 'basic' | 'advanced', stepIndex: number) => {
      const steps = getStepsForTrack(track);
      const clamped = Math.max(0, Math.min(steps.length - 1, stepIndex));
      const step = steps[clamped];

      clearDrillAutoNext();
      clearInputTimers();
      playerEngine.loadScenario({
        grid: step.buildGrid(),
        queue: step.queue,
        holdPiece: step.holdPiece ?? null,
        garbageQueue: step.garbageQueue ?? [],
      });
      cpuEngine.reset();
      playerFxRef.current?.resetFx();
      bgFxRef.current?.setDanger(false);

      startTimeRef.current = performance.now();
      pausedAccumRef.current = 0;
      pauseStartedRef.current = null;
      tutorialTrackRef.current = track;
      tutorialStepIdxRef.current = clamped;
      isTutorialClearedRef.current = false;

      setTutorialTrack(track);
      setTutorialStepIdx(clamped);
      setIsTutorialCleared(false);
      setElapsedSec(0);
      setIsNewRecord(false);
      setIsPaused(false);
      setGameMode('tutorial');
      setIsGameStarted(true);
      setCountdown(null);
      setSessionId((id) => id + 1);
      soundEngine.stopBgm();
      forceRender();
      setTimeout(() => appRef.current?.focus(), 0);
    },
    [clearDrillAutoNext, clearInputTimers, playerEngine, cpuEngine, forceRender]
  );

  // Launch or continue Infinite T-Spin Practice Drill
  const startDrill = useCallback(
    (existingScenario?: DrillScenario, resetStreak = false, overrideFilter?: DrillFilter) => {
      clearDrillAutoNext();
      clearInputTimers();
      const activeFilter = overrideFilter ?? drillFilterRef.current;
      const scenario =
        existingScenario ??
        generateDrillScenario(
          drillScenarioRef.current?.category,
          activeFilter,
          drillScenarioRef.current?.variantKey
        );

      playerEngine.loadScenario({
        grid: scenario.buildGrid(),
        queue: scenario.queue,
        holdPiece: scenario.holdPiece ?? null,
        garbageQueue: [],
      });
      cpuEngine.reset();
      playerFxRef.current?.resetFx();
      bgFxRef.current?.setDanger(false);

      const now = performance.now();
      startTimeRef.current = now;
      drillStartedAtRef.current = now;
      pausedAccumRef.current = 0;
      pauseStartedRef.current = null;
      tutorialTrackRef.current = 'drill';
      drillScenarioRef.current = scenario;
      drillOutcomeRef.current = 'playing';

      if (resetStreak) {
        drillStreakRef.current = 0;
        setDrillStreak(0);
      }

      setTutorialTrack('drill');
      setDrillScenario(scenario);
      setDrillOutcome('playing');
      setIsTutorialCleared(false);
      setElapsedSec(0);
      setIsNewRecord(false);
      setIsPaused(false);
      setGameMode('tutorial');
      setIsGameStarted(true);
      setCountdown(null);
      setSessionId((id) => id + 1);
      soundEngine.stopBgm();
      forceRender();
      setTimeout(() => appRef.current?.focus(), 0);
    },
    [clearDrillAutoNext, clearInputTimers, playerEngine, cpuEngine, forceRender]
  );

  useEffect(() => {
    startDrillRef.current = startDrill;
  }, [startDrill]);

  const handleSelectDojoTrack = useCallback(
    (nextTrack: TrainingTrack) => {
      if (nextTrack === 'drill') {
        startDrill(undefined, false);
        return;
      }
      const steps = getStepsForTrack(nextTrack);
      const firstIncomplete = steps.findIndex((s) => !completedTutorialIds.includes(s.id));
      startTutorialStep(nextTrack, firstIncomplete >= 0 ? firstIncomplete : 0);
    },
    [completedTutorialIds, startDrill, startTutorialStep]
  );

  // Remote callback registry ref so PeerJS and Socket.IO stay synced with latest handlers
  const remoteHandlersRef = useRef<{
    onOpponentAction: (data: GameActionPayload) => void;
    onGameOver: (data: {
      winner: string;
      loser: string;
      localWon?: boolean;
      winnerSocketId?: string | null;
      loserSocketId?: string | null;
      match?: MatchRecord;
    }) => void;
    onLeaderboardSync: (store: LeaderboardStore) => void;
    onConnectionStatus: (status: 'connecting' | 'ready' | 'reconnecting', msg?: string) => void;
    onReconnected: () => void;
    onOpponentDisconnected: () => void;
  }>({
    onOpponentAction: () => {},
    onGameOver: () => {},
    onLeaderboardSync: () => {},
    onConnectionStatus: () => {},
    onReconnected: () => {},
    onOpponentDisconnected: () => {},
  });

  // Wire engine callbacks (visual FX + background FX + sound + networking + unified leaderboard)
  useEffect(() => {
    const triggerRushMiss = () => {
      const scenario = rushScenarioRef.current;
      if (!scenario || rushBusyRef.current || gameModeRef.current !== 'tspin-rush') return;
      rushBusyRef.current = true;
      if (!rushPracticeModeRef.current) {
        rushMistakesRef.current += 1;
        rushPenaltySecRef.current += 2.5;
        setRushMistakes(rushMistakesRef.current);
        setElapsedSec(getCurrentElapsedSec());
        playerFxRef.current?.triggerMilestone('MISS! +2.5s', 'RETRYING...', '#ff3355');
      } else {
        playerFxRef.current?.triggerMilestone('RETRY', '따라 해 보세요!', '#ff9500');
      }
      soundEngine.playGarbageHit();
      bgFxRef.current?.pulse('#ff3355', 0.9);

      clearRushTimer();
      rushBusyRef.current = true;
      rushTimerRef.current = window.setTimeout(() => {
        rushTimerRef.current = null;
        rushBusyRef.current = false;
        if (gameModeRef.current !== 'tspin-rush' || playerEngine.isVictory) return;
        playerEngine.loadScenario({
          grid: scenario.buildGrid(),
          queue: scenario.queue,
          holdPiece: scenario.holdPiece ?? null,
          garbageQueue: [],
        });
        forceRender();
      }, 280);
    };

    playerEngine.setCallbacks({
      onMove: () => soundEngine.playMove(),
      onRotate: (isTSpin) => soundEngine.playRotate(Boolean(isTSpin)),
      onHold: () => soundEngine.playHold(),
      onLock: () => {
        soundEngine.playLock();
        bgFxRef.current?.setDanger(playerEngine.isDangerState());

        // Check non-clearing failure in Infinite Drill or T-Spin 10 Rush right after lockPiece()
        if (gameModeRef.current === 'tutorial' && tutorialTrackRef.current === 'drill') {
          queueMicrotask(() => {
            if (
              gameModeRef.current !== 'tutorial' ||
              tutorialTrackRef.current !== 'drill' ||
              drillOutcomeRef.current !== 'playing'
            ) {
              return;
            }
            const scenario = drillScenarioRef.current;
            if (scenario && scenario.checkFailed(playerEngine, null)) {
              drillOutcomeRef.current = 'fail';
              drillStreakRef.current = 0;
              setDrillOutcome('fail');
              setDrillStreak(0);
              soundEngine.playGameOver();
            }
          });
        } else if (gameModeRef.current === 'tspin-rush') {
          queueMicrotask(() => {
            if (
              gameModeRef.current !== 'tspin-rush' ||
              rushBusyRef.current ||
              playerEngine.isVictory
            ) {
              return;
            }
            const scenario = rushScenarioRef.current;
            if (scenario && scenario.checkFailed(playerEngine, null)) {
              triggerRushMiss();
            }
          });
        }
      },
      onLockCells: (cells) => playerFxRef.current?.triggerLock(cells),
      onHardDrop: (evt) => {
        soundEngine.playHardDrop();
        playerFxRef.current?.triggerHardDrop(evt);
      },
      onClearEvent: (evt) => {
        playerFxRef.current?.triggerClear(evt);
        bgFxRef.current?.setDanger(playerEngine.isDangerState());

        if (evt.isPerfectClear) {
          soundEngine.playPerfectClear();
          bgFxRef.current?.pulse('#ffd600', 1.15);
        } else if (evt.surgeReleased > 0) {
          soundEngine.playPerfectClear();
          bgFxRef.current?.pulse('#ff9500', 1.1);
        } else if (evt.lines > 0) {
          soundEngine.playClear(
            evt.lines,
            evt.combo,
            evt.isTSpin || evt.isTSpinMini || evt.isAllSpin,
            evt.isB2B
          );
          const pulseColor =
            evt.isTSpin || evt.isTSpinMini
              ? '#c048ff'
              : evt.isAllSpin
                ? COLORS[evt.pieceType]
                : evt.lines >= 4
                  ? '#00e5ff'
                  : COLORS[evt.pieceType];
          const pulseIntensity =
            evt.lines >= 4 || evt.isTSpin || evt.isAllSpin
              ? 0.95
              : Math.min(0.8, 0.32 + evt.lines * 0.14);
          bgFxRef.current?.pulse(pulseColor, pulseIntensity);
        }
        soundEngine.setBgmLevel(playerEngine.level);

        // Training Dojo completion check (Basic / Advanced / Infinite Drill)
        if (gameModeRef.current === 'tutorial') {
          if (tutorialTrackRef.current === 'drill') {
            const scenario = drillScenarioRef.current;
            if (scenario && drillOutcomeRef.current === 'playing') {
              if (scenario.checkComplete(playerEngine, evt)) {
                const clearSec = Math.max(0.1, (performance.now() - drillStartedAtRef.current) / 1000);
                const nextStreak = drillStreakRef.current + 1;
                const prevStats = drillStatsRef.current;
                const nextStats: DrillStats = {
                  bestStreak: Math.max(prevStats.bestStreak, nextStreak),
                  totalSolved: prevStats.totalSolved + 1,
                  totalSec: prevStats.totalSec + clearSec,
                };
                saveDrillStats(nextStats);

                drillOutcomeRef.current = 'success';
                drillStreakRef.current = nextStreak;
                drillStatsRef.current = nextStats;
                setDrillOutcome('success');
                setDrillStreak(nextStreak);
                setDrillStats(nextStats);
                setDrillLastClearSec(clearSec);

                soundEngine.playVictory();
                bgFxRef.current?.pulse('#c048ff', 1.15);

                clearDrillAutoNext();
                drillAutoNextTimerRef.current = window.setTimeout(() => {
                  drillAutoNextTimerRef.current = null;
                  if (
                    gameModeRef.current === 'tutorial' &&
                    tutorialTrackRef.current === 'drill'
                  ) {
                    startDrillRef.current(undefined, false);
                  }
                }, 950);
              } else if (scenario.checkFailed(playerEngine, evt)) {
                drillOutcomeRef.current = 'fail';
                drillStreakRef.current = 0;
                setDrillOutcome('fail');
                setDrillStreak(0);
                soundEngine.playGameOver();
              }
            }
          } else if (!isTutorialClearedRef.current) {
            const step = getStepsForTrack(tutorialTrackRef.current)[tutorialStepIdxRef.current];
            if (step && step.checkComplete(playerEngine, evt)) {
              isTutorialClearedRef.current = true;
              setIsTutorialCleared(true);
              setCompletedTutorialIds(markTutorialStepCompleted(step.id));
              soundEngine.playVictory();
              bgFxRef.current?.pulse('#00e676', 1.15);
            }
          }
        }

        // 40-Line Sprint milestone celebrations (10 / 20 / 30 lines) & final 5 countdown
        if (gameModeRef.current === 'sprint') {
          const cleared = playerEngine.linesCleared;
          const remaining = Math.max(0, SPRINT_TARGET_LINES - cleared);

          if (cleared >= SPRINT_TARGET_LINES) {
            playerEngine.markVictory();
            soundEngine.stopBgm();
            soundEngine.playVictory();
            bgFxRef.current?.pulse('#00e676', 1.2);

            if (!soloRecordSaved.current) {
              soloRecordSaved.current = true;
              const finalSec = getCurrentElapsedSec();
              setElapsedSec(finalSec);
              const pps = finalSec > 0 ? playerEngine.piecesPlaced / finalSec : 0;
              const { store: updated, isNewRecord: nr } = recordSprintAchievement(
                leaderboardRef.current,
                playerNameRef.current || 'Player',
                finalSec,
                pps
              );
              leaderboardRef.current = updated;
              setLeaderboardStore(updated);
              setIsNewRecord(nr);
              if (nr) pushSoloSyncToServer(updated);
            }
          } else {
            // Check 10-line milestones (10 -> 30 LEFT, 20 -> HALFWAY, 30 -> FINAL 10!)
            const milestone = Math.floor(cleared / 10);
            if (milestone > sprintMilestoneRef.current && milestone <= 3) {
              sprintMilestoneRef.current = milestone;
              if (milestone === 1) {
                playerFxRef.current?.triggerMilestone('30 LEFT!', '10 LINES CLEARED', '#00e5ff');
                bgFxRef.current?.pulse('#00e5ff', 0.9);
                soundEngine.playMilestone(1);
              } else if (milestone === 2) {
                playerFxRef.current?.triggerMilestone('HALFWAY!', '20 LINES LEFT', '#c048ff');
                bgFxRef.current?.pulse('#c048ff', 1.0);
                soundEngine.playMilestone(2);
              } else if (milestone === 3) {
                playerFxRef.current?.triggerMilestone('FINAL 10!', 'LAST SPRINT!', '#ffd600');
                bgFxRef.current?.pulse('#ffd600', 1.15);
                soundEngine.playMilestone(3);
                soundEngine.setBgmLevel(10); // Boost BGM tempo for final 10 lines
              }
            } else if (remaining <= 5 && remaining > 0) {
              soundEngine.playFinalTick(remaining);
              bgFxRef.current?.pulse('#ffd600', 0.55);
            }
          }
        }

        // T-Spin Rush: beginner (10) / intermediate (10) / advanced empty-board 7-Bag builds (5)
        if (gameModeRef.current === 'tspin-rush' && !rushBusyRef.current) {
          const scenario = rushScenarioRef.current;
          if (scenario) {
            if (scenario.checkComplete(playerEngine, evt)) {
              const diff = tspinRushDiffRef.current;
              const rushInfo = TSPIN_RUSH_MODES[diff];
              const target = rushInfo.target;
              const nextSolved = rushSolvedRef.current + 1;
              rushSolvedRef.current = nextSolved;
              setRushSolved(nextSolved);

              if (nextSolved >= target) {
                playerEngine.markVictory();
                soundEngine.stopBgm();
                soundEngine.playVictory();
                bgFxRef.current?.pulse('#00e676', 1.25);

                if (!soloRecordSaved.current) {
                  soloRecordSaved.current = true;
                  const finalSec = getCurrentElapsedSec();
                  setElapsedSec(finalSec);
                  // Never record leaderboard when Practice Mode (hints) was used!
                  if (!rushPracticeModeRef.current) {
                    const { store: updated, isNewRecord: nr } = recordTSpinRushAchievement(
                      leaderboardRef.current,
                      playerNameRef.current || 'Player',
                      finalSec,
                      rushMistakesRef.current,
                      diff
                    );
                    leaderboardRef.current = updated;
                    setLeaderboardStore(updated);
                    setIsNewRecord(nr);
                    if (nr) pushSoloSyncToServer(updated);
                  }
                }
              } else {
                const rem = target - nextSolved;
                if (diff === 'beginner' && nextSolved === 3) {
                  playerFxRef.current?.triggerMilestone('WAVE 2!', 'ROOF SETUPS · 7 LEFT', '#c048ff');
                  soundEngine.playMilestone(2);
                } else if (diff !== 'advanced' && nextSolved === 7) {
                  playerFxRef.current?.triggerMilestone('FINAL 3!', 'PRO FINALE!', '#ffd600');
                  soundEngine.playMilestone(3);
                  soundEngine.setBgmLevel(10);
                } else if (diff === 'advanced' && rem === 2) {
                  playerFxRef.current?.triggerMilestone('FINAL 2!', 'TST BUILD FINALE!', '#ffd600');
                  soundEngine.playMilestone(3);
                  soundEngine.setBgmLevel(10);
                } else if (rem <= (target <= 5 ? 2 : 3)) {
                  soundEngine.playFinalTick(rem);
                }

                rushBusyRef.current = true;
                clearRushTimer();
                rushBusyRef.current = true;
                rushTimerRef.current = window.setTimeout(() => {
                  rushTimerRef.current = null;
                  rushBusyRef.current = false;
                  if (gameModeRef.current !== 'tspin-rush' || playerEngine.isVictory) return;
                  const nextSc = generateRushWaveScenario(
                    nextSolved,
                    scenario.category,
                    diff,
                    scenario.variantKey,
                    rushUsedCategoriesRef.current,
                    rushUsedVariantsRef.current
                  );
                  rushUsedCategoriesRef.current.add(nextSc.category);
                  if (nextSc.variantKey) rushUsedVariantsRef.current.add(nextSc.variantKey);
                  rushScenarioRef.current = nextSc;
                  setRushScenario(nextSc);
                  playerEngine.loadScenario({
                    grid: nextSc.buildGrid(),
                    queue: nextSc.queue,
                    holdPiece: nextSc.holdPiece ?? null,
                    garbageQueue: [],
                  });
                  forceRender();
                }, 220);
              }
            } else if (scenario.checkFailed(playerEngine, evt)) {
              triggerRushMiss();
            }
          }
        }

        // Free-Build Challenge (count10: T-Spin x10 / points20: T-Spin 20PT / attack40: All Attacks 40 lines!)
        if (gameModeRef.current === 'tspin-free' && evt.lines >= 1) {
          const rule = tspinFreeRuleRef.current;
          let delta = 0;
          if (rule === 'count10') {
            if (evt.isTSpin) delta = 1;
          } else if (rule === 'points20') {
            if (evt.isTSpinMini) delta = 1;
            else if (evt.isTSpin) delta = Math.min(3, evt.lines);
          } else if (rule === 'attack40') {
            // All battle attacks count: T-Spin, Tetris, Double/Triple, B2B, Combo, Perfect Clear!
            delta = evt.attack;
          }

          if (delta > 0) {
            const ruleInfo = TSPIN_FREE_RULES[rule];
            const prevCount = freeTspinsRef.current;
            const nextCount = prevCount + delta;
            freeTspinsRef.current = nextCount;
            setFreeTspins(nextCount);
            const target = ruleInfo.target;
            const rem = Math.max(0, target - nextCount);

            if (nextCount >= target) {
              playerEngine.markVictory();
              soundEngine.stopBgm();
              soundEngine.playVictory();
              bgFxRef.current?.pulse('#ffd600', 1.25);

              if (!soloRecordSaved.current) {
                soloRecordSaved.current = true;
                const finalSec = getCurrentElapsedSec();
                setElapsedSec(finalSec);
                const pps = finalSec > 0 ? playerEngine.piecesPlaced / finalSec : 0;
                const { store: updated, isNewRecord: nr } = recordTSpinFreeAchievement(
                  leaderboardRef.current,
                  playerNameRef.current || 'Player',
                  finalSec,
                  pps,
                  rule
                );
                leaderboardRef.current = updated;
                setLeaderboardStore(updated);
                setIsNewRecord(nr);
                if (nr) pushSoloSyncToServer(updated);
              }
            } else if (prevCount < target / 2 && nextCount >= target / 2) {
              playerFxRef.current?.triggerMilestone(
                'HALFWAY!',
                `${rem} ${ruleInfo.unitLabel}`,
                '#c048ff'
              );
              bgFxRef.current?.pulse('#c048ff', 1.0);
              soundEngine.playMilestone(2);
            } else if (prevCount < target * 0.72 && nextCount >= target * 0.72) {
              playerFxRef.current?.triggerMilestone(
                ruleInfo.finalLabel,
                `${rem} ${ruleInfo.unitLabel}`,
                '#ffd600'
              );
              bgFxRef.current?.pulse('#ffd600', 1.15);
              soundEngine.playMilestone(3);
              soundEngine.setBgmLevel(10);
            } else if (rem <= (target <= 10 ? 3 : 5) && rem > 0) {
              soundEngine.playFinalTick(rem);
              bgFxRef.current?.pulse('#ffd600', 0.55);
            }
          }
        }
      },
      onAttack: (lines) => {
        if (gameModeRef.current === 'ai') {
          cpuEngine.receiveGarbage(lines);
          bgFxRef.current?.spawnAttackBeam(true, '#00e5ff');
        } else if (gameModeRef.current === 'remote') {
          sendRemoteAction({ type: 'attack', attack: lines });
          bgFxRef.current?.spawnAttackBeam(true, '#00e5ff');
        }
      },
      onGarbageApplied: (lines) => {
        soundEngine.playGarbageHit();
        playerFxRef.current?.triggerGarbageHit(lines);
        bgFxRef.current?.pulse('#ff3355', 0.75);
        bgFxRef.current?.setDanger(playerEngine.isDangerState());
      },
      onGameOver: () => {
        if (gameModeRef.current === 'tspin-rush' && !playerEngine.isVictory) {
          triggerRushMiss();
          return;
        }
        soundEngine.stopBgm();
        soundEngine.playGameOver();
        bgFxRef.current?.setDanger(false);
        if (gameModeRef.current === 'tutorial') {
          if (tutorialTrackRef.current === 'drill') {
            if (drillOutcomeRef.current === 'playing') {
              drillOutcomeRef.current = 'fail';
              drillStreakRef.current = 0;
              setDrillOutcome('fail');
              setDrillStreak(0);
            }
            return;
          }
          // Auto-reset puzzle gracefully if player tops out during tutorial
          showToast('블록이 천장에 닿아 이 단계를 다시 시작합니다');
          const track = tutorialTrackRef.current;
          window.setTimeout(() => startTutorialStep(track, tutorialStepIdxRef.current), 650);
          return;
        }
        if (gameModeRef.current === 'marathon' && !soloRecordSaved.current) {
          soloRecordSaved.current = true;
          const { store: updated, isNewRecord: nr } = recordMarathonAchievement(
            leaderboardRef.current,
            playerNameRef.current || 'Player',
            playerEngine.score,
            playerEngine.level,
            playerEngine.linesCleared
          );
          leaderboardRef.current = updated;
          setLeaderboardStore(updated);
          setIsNewRecord(nr);
          if (nr) pushSoloSyncToServer(updated);
        }
        forceRender();
      },
      onStateChange: () => {
        forceRender();
        syncState();
      },
    });

    cpuEngine.setCallbacks({
      onLockCells: (cells) => cpuFxRef.current?.triggerLock(cells),
      onHardDrop: (evt) => cpuFxRef.current?.triggerHardDrop(evt),
      onClearEvent: (evt) => cpuFxRef.current?.triggerClear(evt),
      onAttack: (lines) => {
        if (gameModeRef.current === 'ai') {
          playerEngine.receiveGarbage(lines);
          bgFxRef.current?.spawnAttackBeam(false, '#ff3366');
        }
      },
      onGarbageApplied: (lines) => {
        cpuFxRef.current?.triggerGarbageHit(lines);
      },
      onGameOver: () => {
        soundEngine.stopBgm();
        soundEngine.playVictory();
        bgFxRef.current?.pulse('#00e676', 1.1);
        bgFxRef.current?.setDanger(false);
        if (gameModeRef.current === 'ai' && !soloRecordSaved.current) {
          soloRecordSaved.current = true;
          const dur = getCurrentElapsedSec();
          const apm = dur > 1 ? (playerEngine.attackSent / dur) * 60 : 0;
          const { store: updated, isNewRecord: nr } = recordAIVictory(
            leaderboardRef.current,
            playerNameRef.current || 'Player',
            aiDifficultyRef.current,
            apm,
            playerEngine.score
          );
          leaderboardRef.current = updated;
          setLeaderboardStore(updated);
          setIsNewRecord(nr);
          if (nr) pushSoloSyncToServer(updated);
        }
        forceRender();
      },
      onStateChange: () => forceRender(),
    });
  }, [
    playerEngine,
    cpuEngine,
    sendRemoteAction,
    syncState,
    forceRender,
    getCurrentElapsedSec,
    pushSoloSyncToServer,
    showToast,
    startTutorialStep,
    clearDrillAutoNext,
    clearRushTimer,
  ]);

  // Cleanup engines & audio on unmount
  useEffect(() => {
    return () => {
      playerEngine.destroy();
      cpuEngine.destroy();
      soundEngine.stopBgm();
      cleanupNetwork();
      clearInputTimers();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [playerEngine, cpuEngine, cleanupNetwork, clearInputTimers]);

  // Detect local server & bidirectionally merge leaderboard when on menu
  useEffect(() => {
    if (gameMode !== 'menu' || !isLocalNetworkHost()) return;

    const s = io({ reconnection: false, timeout: 1500 });
    s.on('connect', () => {
      setNetworkBackend('socket');
      s.emit('sync_leaderboard', leaderboardRef.current);
    });
    s.on('leaderboard_store', (serverStore) => {
      mergeIncomingLeaderboard(serverStore, false);
      s.disconnect();
    });
    s.on('connect_error', () => {
      setNetworkBackend('p2p');
      s.disconnect();
    });

    return () => {
      s.disconnect();
    };
  }, [gameMode, mergeIncomingLeaderboard]);

  // Remote event handlers (Socket.IO & P2P) + Gossip Leaderboard Merge
  useEffect(() => {
    const onGameOver = (data: {
      winner: string;
      loser: string;
      localWon?: boolean;
      winnerSocketId?: string | null;
      loserSocketId?: string | null;
      match?: MatchRecord;
    }) => {
      let didWin = false;
      if (typeof data.localWon === 'boolean') {
        didWin = data.localWon;
      } else if (socketRef.current?.id && (data.winnerSocketId || data.loserSocketId)) {
        didWin = data.winnerSocketId === socketRef.current.id;
      } else {
        didWin = !playerEngine.isGameOver;
      }

      if (didWin) {
        cpuEngine.forceGameOver();
        soundEngine.stopBgm();
        soundEngine.playVictory();
        bgFxRef.current?.pulse('#00e676', 1.1);
      } else {
        playerEngine.forceGameOver();
        soundEngine.stopBgm();
        soundEngine.playGameOver();
      }
      bgFxRef.current?.setDanger(false);

      if (data.match) {
        const updated = recordBattleMatch(leaderboardRef.current, data.match);
        leaderboardRef.current = updated;
        setLeaderboardStore(updated);
      }
      forceRender();
    };

    const onLeaderboardSync = (incoming: LeaderboardStore) => {
      mergeIncomingLeaderboard(incoming, true);
    };

    const onConnectionStatus = (status: 'connecting' | 'ready' | 'reconnecting', msg?: string) => {
      if (status === 'reconnecting') {
        setIsReconnecting(true);
        setConnectionStatusText(msg || '네트워크 재연결 중...');
        setRemoteError('');
      } else if (status === 'ready') {
        setIsReconnecting(false);
        setIsConnecting(false);
        setConnectionStatusText('');
        setRemoteError('');
      } else {
        setIsConnecting(true);
        setConnectionStatusText(msg || '연결 중...');
      }
    };

    const onReconnected = () => {
      setIsReconnecting(false);
      setRemoteError('');
      setConnectionStatusText('');
      showToast('네트워크 연결이 자동으로 복구되었습니다');
      if (gameModeRef.current === 'remote') {
        syncState();
      }
    };

    const onOpponentAction = (data: GameActionPayload) => {
      if (data.type === 'sync' && data.state) {
        cpuEngine.applyRemoteState(data.state);
        forceRender();
      } else if (data.type === 'attack') {
        playerEngine.receiveGarbage(data.attack);
        bgFxRef.current?.spawnAttackBeam(false, '#ff3366');
        forceRender();
      } else if (data.type === 'rematch_request') {
        if (rematchStateRef.current === 'waiting') {
          sendRemoteAction({ type: 'restart' });
          beginSession('remote');
        } else {
          setRematchState('opponent_ready');
        }
      } else if (data.type === 'restart') {
        beginSession('remote');
      }
    };

    const onOpponentDisconnected = () => {
      setRemoteStatus('disconnected');
      soundEngine.stopBgm();
      bgFxRef.current?.setDanger(false);
    };

    remoteHandlersRef.current = {
      onOpponentAction,
      onGameOver,
      onLeaderboardSync,
      onConnectionStatus,
      onReconnected,
      onOpponentDisconnected,
    };

    if (p2pRef.current) {
      p2pRef.current.updateCallbacks({
        onOpponentAction,
        onGameOver,
        onLeaderboardSync,
        onConnectionStatus,
        onReconnected,
        onOpponentDisconnected,
      });
    }

    if (gameMode !== 'remote') return;
    const socket = socketRef.current;
    if (!socket) return;

    socket.on('opponent_action', onOpponentAction);
    socket.on('opponent_disconnected', onOpponentDisconnected);
    socket.on('game_over', onGameOver);
    socket.on('leaderboard_store', onLeaderboardSync);

    return () => {
      socket.off('opponent_action', onOpponentAction);
      socket.off('opponent_disconnected', onOpponentDisconnected);
      socket.off('game_over', onGameOver);
      socket.off('leaderboard_store', onLeaderboardSync);
    };
  }, [
    gameMode,
    cpuEngine,
    playerEngine,
    sendRemoteAction,
    beginSession,
    forceRender,
    mergeIncomingLeaderboard,
    showToast,
    syncState,
  ]);

  // Precision countdown sequence (3 -> 2 -> 1 -> GO! -> play) anchored after first paint
  // Prevents "3 -> 2" from feeling cut short while initial board/canvas/audio mount completes
  useEffect(() => {
    if (!isGameStarted || gameMode === 'tutorial') return;

    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    const timers: number[] = [];

    // Wait two animation frames so the board and "3" are actually painted on screen first
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (cancelled) return;
        setCountdown(3);
        soundEngine.playCountdown(false);

        timers.push(
          window.setTimeout(() => {
            if (cancelled) return;
            setCountdown(2);
            soundEngine.playCountdown(false);
          }, 1000)
        );

        timers.push(
          window.setTimeout(() => {
            if (cancelled) return;
            setCountdown(1);
            soundEngine.playCountdown(false);
          }, 2000)
        );

        timers.push(
          window.setTimeout(() => {
            if (cancelled) return;
            setCountdown(0);
            soundEngine.playCountdown(true);
          }, 3000)
        );

        timers.push(
          window.setTimeout(() => {
            if (cancelled) return;
            setCountdown(null);
            startTimeRef.current = performance.now();
            soundEngine.startBgm();
            syncState();
          }, 3550)
        );
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isGameStarted, gameMode, sessionId, syncState]);

  const isSoloMode =
    gameMode === 'sprint' ||
    gameMode === 'marathon' ||
    gameMode === 'tutorial' ||
    gameMode === 'tspin-rush' ||
    gameMode === 'tspin-free';
  const isOpponentDisconnected =
    gameMode === 'remote' && remoteStatus === 'disconnected' && isGameStarted;
  const isGameOver =
    isGameStarted &&
    gameMode !== 'tutorial' &&
    (playerEngine.isGameOver ||
      (!isSoloMode && cpuEngine.isGameOver) ||
      isOpponentDisconnected);

  const isPlayActive =
    isGameStarted &&
    countdown === null &&
    !isGameOver &&
    !isAttackGuideOpen &&
    !(
      gameMode === 'tutorial' &&
      (tutorialTrack === 'drill' ? drillOutcome !== 'playing' : isTutorialCleared)
    ) &&
    !(isPaused && gameMode !== 'remote');

  // Keep engine lock delay synced with pause state
  useEffect(() => {
    const shouldPauseEngine = !isPlayActive;
    playerEngine.setPaused(shouldPauseEngine);
    cpuEngine.setPaused(shouldPauseEngine);
  }, [isPlayActive, playerEngine, cpuEngine]);

  // Track pause duration so elapsed timer stays accurate
  useEffect(() => {
    if (!isGameStarted || countdown !== null || isGameOver || gameMode === 'remote') return;
    if (isPaused) {
      pauseStartedRef.current = performance.now();
      soundEngine.stopBgm();
    } else if (pauseStartedRef.current !== null) {
      pausedAccumRef.current += performance.now() - pauseStartedRef.current;
      pauseStartedRef.current = null;
      soundEngine.startBgm();
    }
  }, [isPaused, isGameStarted, countdown, isGameOver, gameMode]);

  // Live match timer + TETR.IO Battle Margin Time escalation (90s -> 1.5x, 120s -> 2.0x, 150s -> 2.5x, 180s -> 3.0x)
  useEffect(() => {
    if (!isPlayActive) return;
    const timer = window.setInterval(() => {
      if (startTimeRef.current !== null) {
        const ms = performance.now() - startTimeRef.current - pausedAccumRef.current;
        const rawSec = Math.max(0, ms / 1000);
        const penalty = gameMode === 'tspin-rush' ? rushPenaltySecRef.current : 0;
        setElapsedSec(rawSec + penalty);

        if (gameMode === 'ai' || gameMode === 'remote') {
          const nextMult =
            rawSec >= 180 ? 3 : rawSec >= 150 ? 2.5 : rawSec >= 120 ? 2 : rawSec >= 90 ? 1.5 : 1;
          if (nextMult > marginMultRef.current) {
            marginMultRef.current = nextMult;
            playerEngine.setAttackMultiplier(nextMult);
            cpuEngine.setAttackMultiplier(nextMult);
            playerFxRef.current?.triggerMilestone(
              nextMult >= 3 ? 'SUDDEN DEATH!' : 'MARGIN TIME!',
              `ATTACKS ×${nextMult.toFixed(1)}`,
              '#ff9500'
            );
            bgFxRef.current?.pulse('#ff9500', 1.1);
            soundEngine.playMilestone(3);
            soundEngine.setBgmLevel(Math.max(playerEngine.level, 10));
            forceRender();
          }
        }
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [isPlayActive, gameMode, sessionId, playerEngine, cpuEngine, forceRender]);

  // Dynamic gravity loop based on level (slow, relaxed pace in tutorial/rush modes)
  const playerLevel = playerEngine.level;
  useEffect(() => {
    if (!isPlayActive) return;
    const gravityMs =
      gameMode === 'tutorial'
        ? 2400
        : gameMode === 'tspin-rush'
          ? 1200
          : getGravityMs(playerLevel);
    const interval = window.setInterval(() => {
      playerEngine.move(0, 1);
      forceRender();
      syncState();
    }, gravityMs);
    return () => window.clearInterval(interval);
  }, [isPlayActive, gameMode, playerLevel, playerEngine, forceRender, syncState]);

  // Human-like step-by-step AI loop
  useEffect(() => {
    if (!isPlayActive || gameMode !== 'ai') return;
    const config = AI_DIFFICULTIES[aiDifficulty];

    const interval = window.setInterval(() => {
      if (playerEngine.isGameOver || cpuEngine.isGameOver) return;
      const now = performance.now();
      if (now < aiThinkUntilRef.current) return;

      if (!aiPlanRef.current) {
        aiPlanRef.current = TetrisAI.planMove(cpuEngine, aiDifficulty);
        aiThinkUntilRef.current = now + config.thinkDelayMs;
        return;
      }

      const locked = TetrisAI.executeStep(cpuEngine, aiPlanRef.current);
      if (locked) {
        aiPlanRef.current = null;
        aiThinkUntilRef.current = now + config.thinkDelayMs;
      }
      forceRender();
    }, config.stepIntervalMs);

    return () => window.clearInterval(interval);
  }, [isPlayActive, gameMode, aiDifficulty, cpuEngine, playerEngine, forceRender]);

  // Report remote match result + share deterministic MatchRecord for unified leaderboard
  useEffect(() => {
    if (!isGameOver || gameMode !== 'remote' || gameResultReported.current) return;
    gameResultReported.current = true;
    const myName = playerName || 'Player';
    const theirName = opponentName || 'Opponent';
    const dur = getCurrentElapsedSec();
    const myApm = dur > 1 ? Number(((playerEngine.attackSent / dur) * 60).toFixed(1)) : 0;
    const theirApm = dur > 1 ? Number(((cpuEngine.attackSent / dur) * 60).toFixed(1)) : 0;

    if (socketRef.current) {
      if (playerEngine.isGameOver) {
        const match: MatchRecord = {
          id: createMatchId(theirName, myName),
          timestamp: Date.now(),
          winner: theirName,
          loser: myName,
          winnerLines: cpuEngine.linesCleared,
          loserLines: playerEngine.linesCleared,
          winnerApm: theirApm,
          loserApm: myApm,
          durationSec: Number(dur.toFixed(1)),
        };
        socketRef.current.emit('game_result', {
          winner: theirName,
          loser: myName,
          room: roomRef.current,
          reporterLost: true,
          match,
        });
      } else if (isOpponentDisconnected) {
        const match: MatchRecord = {
          id: createMatchId(myName, theirName),
          timestamp: Date.now(),
          winner: myName,
          loser: theirName,
          winnerLines: playerEngine.linesCleared,
          loserLines: cpuEngine.linesCleared,
          winnerApm: myApm,
          loserApm: theirApm,
          durationSec: Number(dur.toFixed(1)),
        };
        socketRef.current.emit('game_result', {
          winner: myName,
          loser: theirName,
          room: roomRef.current,
          reporterLost: false,
          match,
        });
      }
    } else if (p2pRef.current) {
      if (playerEngine.isGameOver) {
        const match: MatchRecord = {
          id: createMatchId(theirName, myName),
          timestamp: Date.now(),
          winner: theirName,
          loser: myName,
          winnerLines: cpuEngine.linesCleared,
          loserLines: playerEngine.linesCleared,
          winnerApm: theirApm,
          loserApm: myApm,
          durationSec: Number(dur.toFixed(1)),
        };
        p2pRef.current.sendGameOver(theirName, myName, match);
        const updated = recordBattleMatch(leaderboardRef.current, match);
        leaderboardRef.current = updated;
        queueMicrotask(() => setLeaderboardStore(updated));
        p2pRef.current.sendLeaderboardSync(updated);
      } else if (isOpponentDisconnected) {
        const match: MatchRecord = {
          id: createMatchId(myName, theirName),
          timestamp: Date.now(),
          winner: myName,
          loser: theirName,
          winnerLines: playerEngine.linesCleared,
          loserLines: cpuEngine.linesCleared,
          winnerApm: myApm,
          loserApm: theirApm,
          durationSec: Number(dur.toFixed(1)),
        };
        const updated = recordBattleMatch(leaderboardRef.current, match);
        leaderboardRef.current = updated;
        queueMicrotask(() => setLeaderboardStore(updated));
      }
    }
  }, [
    isGameOver,
    gameMode,
    playerEngine.isGameOver,
    playerEngine.attackSent,
    playerEngine.linesCleared,
    cpuEngine.attackSent,
    cpuEngine.linesCleared,
    isOpponentDisconnected,
    playerName,
    opponentName,
    getCurrentElapsedSec,
  ]);

  // Helper: execute horizontal DAS/ARR with proper latest-direction priority
  const stopHorizontalAutoShift = useCallback(() => {
    if (dasTimerRef.current !== null) {
      window.clearTimeout(dasTimerRef.current);
      dasTimerRef.current = null;
    }
    if (arrTimerRef.current !== null) {
      window.clearInterval(arrTimerRef.current);
      arrTimerRef.current = null;
    }
  }, []);

  const startHorizontalAutoShift = useCallback(
    (dir: 'left' | 'right') => {
      stopHorizontalAutoShift();
      const dx = dir === 'left' ? -1 : 1;

      dasTimerRef.current = window.setTimeout(() => {
        if (handling.arr === 0) {
          while (playerEngine.move(dx, 0)) {
            // instant slide
          }
          forceRender();
          syncState();
          arrTimerRef.current = window.setInterval(() => {
            if (playerEngine.move(dx, 0)) {
              while (playerEngine.move(dx, 0)) {
                // snap again
              }
              forceRender();
              syncState();
            }
          }, 16);
        } else {
          arrTimerRef.current = window.setInterval(() => {
            if (playerEngine.move(dx, 0)) {
              forceRender();
              syncState();
            }
          }, handling.arr);
        }
      }, handling.das);
    },
    [stopHorizontalAutoShift, handling.das, handling.arr, playerEngine, forceRender, syncState]
  );

  const stopSoftDrop = useCallback(() => {
    if (softDropTimerRef.current !== null) {
      window.clearInterval(softDropTimerRef.current);
      softDropTimerRef.current = null;
    }
  }, []);

  const startSoftDrop = useCallback(() => {
    stopSoftDrop();
    if (handling.sdf >= 40) {
      playerEngine.softDropToFloor();
      forceRender();
      syncState();
      softDropTimerRef.current = window.setInterval(() => {
        if (playerEngine.softDropToFloor() > 0) {
          forceRender();
          syncState();
        }
      }, 24);
    } else {
      const intervalMs = Math.max(16, Math.round(getGravityMs(playerEngine.level) / handling.sdf));
      playerEngine.move(0, 1, true);
      forceRender();
      syncState();
      softDropTimerRef.current = window.setInterval(() => {
        if (playerEngine.move(0, 1, true)) {
          forceRender();
          syncState();
        }
      }, intervalMs);
    }
  }, [stopSoftDrop, handling.sdf, playerEngine, forceRender, syncState]);

  // Keyboard listener with blur safety, 180 rotate, pause, and directional DAS priority
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (isSettingsOpen) return;

      if (isAttackGuideOpen) {
        if (e.code === 'Escape' && !e.repeat) {
          e.preventDefault();
          setIsAttackGuideOpen(false);
        }
        return;
      }

      const allBoundKeys = Object.values(bindings).flat();
      if (allBoundKeys.includes(e.code) && (e.code.startsWith('Arrow') || e.code === 'Space')) {
        e.preventDefault();
      }

      if (bindings.pause.includes(e.code) && isGameStarted && !isGameOver && countdown === null) {
        if (!e.repeat) {
          setIsPaused((prev) => !prev);
          clearInputTimers();
        }
        return;
      }

      // Quick restart hotkey (R) during solo / AI / Training Dojo / Rush (single puzzle reset!)
      if (
        e.code === 'KeyR' &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !allBoundKeys.includes('KeyR') &&
        isPlayActive &&
        gameMode !== 'remote'
      ) {
        e.preventDefault();
        if (gameMode === 'tutorial') {
          if (tutorialTrackRef.current === 'drill') {
            startDrillRef.current(drillScenarioRef.current ?? undefined, false);
          } else {
            startTutorialStep(tutorialTrackRef.current, tutorialStepIdxRef.current);
          }
        } else if (gameMode === 'tspin-rush') {
          restartCurrentRushPuzzle();
        } else {
          beginSession(gameMode);
        }
        return;
      }

      // Skip puzzle hotkey (N) in T-Spin Rush Practice Mode
      if (
        e.code === 'KeyN' &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !allBoundKeys.includes('KeyN') &&
        isPlayActive &&
        gameMode === 'tspin-rush' &&
        rushPracticeModeRef.current
      ) {
        e.preventDefault();
        skipRushPuzzle();
        return;
      }

      if (!isPlayActive) return;
      if (keysPressedRef.current.has(e.code)) return;
      keysPressedRef.current.add(e.code);

      if (bindings.left.includes(e.code)) {
        horizOrderRef.current = horizOrderRef.current.filter((d) => d !== 'left');
        horizOrderRef.current.push('left');
        playerEngine.move(-1, 0);
        forceRender();
        syncState();
        startHorizontalAutoShift('left');
      } else if (bindings.right.includes(e.code)) {
        horizOrderRef.current = horizOrderRef.current.filter((d) => d !== 'right');
        horizOrderRef.current.push('right');
        playerEngine.move(1, 0);
        forceRender();
        syncState();
        startHorizontalAutoShift('right');
      } else if (bindings.down.includes(e.code)) {
        startSoftDrop();
      } else if (bindings.rotateCW.includes(e.code)) {
        playerEngine.rotate(true);
        forceRender();
        syncState();
      } else if (bindings.rotateCCW.includes(e.code)) {
        playerEngine.rotate(false);
        forceRender();
        syncState();
      } else if (bindings.rotate180.includes(e.code)) {
        playerEngine.rotate180();
        forceRender();
        syncState();
      } else if (bindings.hardDrop.includes(e.code)) {
        playerEngine.hardDrop();
        forceRender();
        syncState();
      } else if (bindings.hold.includes(e.code)) {
        playerEngine.hold();
        forceRender();
        syncState();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.code);

      if (bindings.left.includes(e.code)) {
        horizOrderRef.current = horizOrderRef.current.filter((d) => d !== 'left');
        const nextDir = horizOrderRef.current[horizOrderRef.current.length - 1];
        if (nextDir && isPlayActive) startHorizontalAutoShift(nextDir);
        else stopHorizontalAutoShift();
      } else if (bindings.right.includes(e.code)) {
        horizOrderRef.current = horizOrderRef.current.filter((d) => d !== 'right');
        const nextDir = horizOrderRef.current[horizOrderRef.current.length - 1];
        if (nextDir && isPlayActive) startHorizontalAutoShift(nextDir);
        else stopHorizontalAutoShift();
      } else if (bindings.down.includes(e.code)) {
        stopSoftDrop();
      }
    };

    const onWindowBlur = () => {
      clearInputTimers();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [
    bindings,
    isSettingsOpen,
    isAttackGuideOpen,
    isGameStarted,
    isGameOver,
    countdown,
    isPlayActive,
    gameMode,
    playerEngine,
    forceRender,
    syncState,
    startHorizontalAutoShift,
    stopHorizontalAutoShift,
    startSoftDrop,
    stopSoftDrop,
    clearInputTimers,
    beginSession,
    startTutorialStep,
    restartCurrentRushPuzzle,
    skipRushPuzzle,
  ]);

  // Prevent iOS Safari pinch zoom, text selection, callout & double-tap zoom across full game arena
  useEffect(() => {
    if (!isGameStarted || isPaused || isGameOver || isSettingsOpen) return;

    const preventDefault = (e: Event) => e.preventDefault();
    const preventArenaTouch = (e: Event) => {
      if (
        (e.target as HTMLElement)?.closest?.(
          '.tutorial-topbar-wrap, .tutorial-topbar, .rush-topbar, .tutorial-clear-backdrop, .drill-success-toast, button'
        )
      ) {
        return;
      }
      e.preventDefault();
    };
    const arenaEl = touchArenaRef.current;

    document.addEventListener('gesturestart', preventDefault, { passive: false });
    document.addEventListener('gesturechange', preventDefault, { passive: false });
    document.addEventListener('gestureend', preventDefault, { passive: false });
    document.addEventListener('selectstart', preventDefault);

    if (arenaEl) {
      arenaEl.addEventListener('touchstart', preventArenaTouch, { passive: false });
      arenaEl.addEventListener('touchmove', preventArenaTouch, { passive: false });
    }

    return () => {
      document.removeEventListener('gesturestart', preventDefault);
      document.removeEventListener('gesturechange', preventDefault);
      document.removeEventListener('gestureend', preventDefault);
      document.removeEventListener('selectstart', preventDefault);
      if (arenaEl) {
        arenaEl.removeEventListener('touchstart', preventArenaTouch);
        arenaEl.removeEventListener('touchmove', preventArenaTouch);
      }
    };
  }, [isGameStarted, isPaused, isGameOver, isSettingsOpen]);

  const haptic = (ms = 8) => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(ms);
      }
    } catch {
      // ignore unsupported browsers
    }
  };

  const runTouchAction = useCallback(
    (
      action:
        | 'left'
        | 'right'
        | 'down'
        | 'rotateCW'
        | 'rotateCCW'
        | 'rotate180'
        | 'hardDrop'
        | 'hold'
    ) => {
      if (!isPlayActive) return;
      if (action === 'left') {
        haptic(5);
        playerEngine.move(-1, 0);
      } else if (action === 'right') {
        haptic(5);
        playerEngine.move(1, 0);
      } else if (action === 'down') {
        playerEngine.move(0, 1, true);
      } else if (action === 'rotateCW') {
        haptic(8);
        playerEngine.rotate(true);
      } else if (action === 'rotateCCW') {
        haptic(8);
        playerEngine.rotate(false);
      } else if (action === 'rotate180') {
        haptic(12);
        playerEngine.rotate180();
      } else if (action === 'hardDrop') {
        haptic(16);
        playerEngine.hardDrop();
      } else if (action === 'hold') {
        haptic(10);
        playerEngine.hold();
      }
      forceRender();
      syncState();
    },
    [isPlayActive, playerEngine, forceRender, syncState]
  );

  const handleArenaPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!isPlayActive || e.pointerType === 'mouse') return;
    if (
      (e.target as HTMLElement)?.closest?.(
        '.tutorial-topbar-wrap, .tutorial-topbar, .rush-topbar, .tutorial-clear-backdrop, .drill-success-toast, button'
      )
    ) {
      return;
    }
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unavailable for secondary pointer
    }

    const now = performance.now();
    activePointersRef.current.set(e.pointerId, {
      startX: e.clientX,
      startY: e.clientY,
      startTime: now,
    });

    // Multi-touch mode (e.g., hold left thumb + tap or swipe down with right thumb):
    // - Tap 2nd finger -> CCW rotate (or 180° when Two-Way Rotate is ON)
    // - Swipe down 2nd finger -> 100% SAFE Soft Drop (never triggers Hard Drop!)
    if (activePointersRef.current.size >= 2) {
      gestureRef.current = null;
      twoFingerStateRef.current = {
        active: true,
        hadMultiTouch: true,
        secondaryId: e.pointerId,
        secondaryStartX: e.clientX,
        secondaryStartY: e.clientY,
        secondaryLastX: e.clientX,
        secondaryLastY: e.clientY,
        secondaryStartTime: now,
        secondaryMoved: false,
      };
      return;
    }

    if (activePointersRef.current.size === 1) {
      twoFingerStateRef.current = {
        active: false,
        hadMultiTouch: false,
        secondaryId: null,
        secondaryStartX: 0,
        secondaryStartY: 0,
        secondaryLastX: 0,
        secondaryLastY: 0,
        secondaryStartTime: 0,
        secondaryMoved: false,
      };
      gestureRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastStepX: e.clientX,
        lastStepY: e.clientY,
        startTime: now,
        moved: false,
        horizontalMoved: false,
        softDropSteps: 0,
        holdTriggered: false,
      };
    }
  };

  const handleArenaPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const tf = twoFingerStateRef.current;
    if (tf.active || tf.hadMultiTouch) {
      e.preventDefault();
      if (!isPlayActive || !tf.active || e.pointerId !== tf.secondaryId) return;

      // 2nd-finger swipe while holding 1st finger: ultra-responsive safe Soft Drop (NO Hard Drop!)
      const softStepPx = Math.max(16, Math.min(24, window.innerHeight / 38));
      const cellPx = Math.max(26, Math.min(35, window.innerWidth / 12.5));
      const dx = e.clientX - tf.secondaryLastX;
      const dy = e.clientY - tf.secondaryLastY;

      if (dy >= softStepPx && dy >= Math.abs(dx) * 0.85) {
        const steps = Math.trunc(dy / softStepPx);
        for (let i = 0; i < steps; i++) {
          runTouchAction('down');
        }
        tf.secondaryLastY += steps * softStepPx;
        tf.secondaryLastX = e.clientX;
        tf.secondaryMoved = true;
        return;
      }

      if (Math.abs(dx) >= cellPx) {
        const steps = Math.trunc(dx / cellPx);
        const dir = steps > 0 ? 'right' : 'left';
        for (let i = 0; i < Math.abs(steps); i++) {
          runTouchAction(dir);
        }
        tf.secondaryLastX += steps * cellPx;
        tf.secondaryLastY = e.clientY;
        tf.secondaryMoved = true;
      }
      return;
    }

    const g = gestureRef.current;
    if (!g || !isPlayActive || g.pointerId !== e.pointerId) return;
    e.preventDefault();

    // Tuned horizontal step width for steadier 1-cell micro-adjustments on mobile
    const cellPx = Math.max(26, Math.min(35, window.innerWidth / 12.5));
    const dx = e.clientX - g.lastStepX;
    const dy = e.clientY - g.lastStepY;

    const horizThreshold = g.horizontalMoved ? cellPx : cellPx * 0.82;
    if (Math.abs(dx) >= horizThreshold) {
      const stepSize = g.horizontalMoved ? cellPx : horizThreshold;
      const steps = Math.trunc(dx / stepSize);
      const dir = steps > 0 ? 'right' : 'left';
      for (let i = 0; i < Math.abs(steps); i++) {
        runTouchAction(dir);
      }
      g.lastStepX += steps * stepSize;
      g.lastStepY = e.clientY;
      g.moved = true;
      g.horizontalMoved = true;
      return;
    }

    // Require stronger downward intent while adjusting left/right so pieces don't slip downward accidentally
    const downThreshold = g.horizontalMoved ? cellPx * 1.45 : cellPx * 0.92;
    if (dy >= downThreshold && Math.abs(dx) < cellPx * 0.65) {
      const steps = Math.trunc(dy / downThreshold);
      for (let i = 0; i < steps; i++) {
        runTouchAction('down');
      }
      g.lastStepY += steps * downThreshold;
      g.softDropSteps += steps;
      g.moved = true;
    }

    const totalDy = e.clientY - g.startY;
    const totalDx = Math.abs(e.clientX - g.startX);
    if (!g.holdTriggered && !g.horizontalMoved && totalDy < -48 && totalDx < 42) {
      g.holdTriggered = true;
      g.moved = true;
      runTouchAction('hold');
    }
  };

  const handleArenaPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    activePointersRef.current.delete(e.pointerId);

    const tf = twoFingerStateRef.current;
    if (tf.active || tf.hadMultiTouch) {
      // Secondary finger released without dragging -> trigger CCW (default) or 180° (Two-Way ON)
      if (
        tf.active &&
        e.pointerId === tf.secondaryId &&
        !tf.secondaryMoved &&
        performance.now() - tf.secondaryStartTime < 320 &&
        Math.hypot(e.clientX - tf.secondaryStartX, e.clientY - tf.secondaryStartY) < 24
      ) {
        runTouchAction(visualSettings.mobileTwoWayRotate ? 'rotate180' : 'rotateCCW');
      }

      if (e.pointerId === tf.secondaryId) {
        tf.active = false;
        tf.secondaryId = null;
      }

      // Keep hadMultiTouch true until the anchor finger also lifts so releasing left thumb never fires a stray CW tap!
      if (activePointersRef.current.size === 0) {
        twoFingerStateRef.current = {
          active: false,
          hadMultiTouch: false,
          secondaryId: null,
          secondaryStartX: 0,
          secondaryStartY: 0,
          secondaryLastX: 0,
          secondaryLastY: 0,
          secondaryStartTime: 0,
          secondaryMoved: false,
        };
      }
      return;
    }

    const g = gestureRef.current;
    if (!g || !isPlayActive || g.pointerId !== e.pointerId) return;
    gestureRef.current = null;

    const elapsed = Math.max(1, performance.now() - g.startTime);
    const totalDx = e.clientX - g.startX;
    const totalDy = e.clientY - g.startY;
    const dist = Math.hypot(totalDx, totalDy);

    const verticalVelocity = totalDy / elapsed;
    // Fast downward flick triggers Hard Drop (for safe Soft Drop without Hard Drop, hold 1 finger + swipe down with 2nd finger)
    if (
      !g.holdTriggered &&
      totalDy > 44 &&
      Math.abs(totalDx) < totalDy * 0.68 &&
      (verticalVelocity > 0.42 || (elapsed < 230 && totalDy > 50))
    ) {
      runTouchAction('hardDrop');
      return;
    }

    // Short tap: default is 1-way CW (↻) anywhere; when enabled in Settings, Left half = CCW (↺) / Right half = CW (↻)
    if (!g.moved && dist < 16 && elapsed < 260) {
      if (visualSettings.mobileTwoWayRotate) {
        const isLeftHalf = e.clientX < window.innerWidth / 2;
        runTouchAction(isLeftHalf ? 'rotateCCW' : 'rotateCW');
      } else {
        runTouchAction('rotateCW');
      }
    }
  };

  const handleArenaPointerCancel = (e: React.PointerEvent<HTMLElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size === 0) {
      twoFingerStateRef.current = {
        active: false,
        hadMultiTouch: false,
        secondaryId: null,
        secondaryStartX: 0,
        secondaryStartY: 0,
        secondaryLastX: 0,
        secondaryLastY: 0,
        secondaryStartTime: 0,
        secondaryMoved: false,
      };
    }
    gestureRef.current = null;
  };

  // Menu & Settings handlers
  const handlePlayerNameChange = (name: string) => {
    setPlayerName(name);
    savePlayerName(name);
  };

  const handleChangeBindings = (next: KeyBindings) => {
    setBindings(next);
    saveBindings(next);
  };

  const handleChangeHandling = (next: HandlingSettings) => {
    setHandling(next);
    saveHandling(next);
  };

  const handleChangeAudio = (next: Partial<AudioSettings>) => {
    soundEngine.updateSettings(next);
    setAudioSettings(soundEngine.getSettings());
  };

  const handleChangeVisual = (next: Partial<VisualSettings>) => {
    const updated = { ...visualSettings, ...next };
    setVisualSettings(updated);
    saveVisualSettings(updated);
  };

  const handleCreateRoom = (reclaimCode?: string) => {
    cleanupNetwork();
    setRemoteError('');
    setLobbyView('create');
    const name = playerName || 'Player';

    if (networkBackend === 'socket') {
      const socket = io();
      socketRef.current = socket;
      socket.emit('create_room', { name });
      socket.emit('sync_leaderboard', leaderboardRef.current);

      socket.on('room_created', (data) => {
        roomRef.current = data.room;
        setRoomCode(data.room);
        setGameMode('remote');
        setRemoteStatus('waiting');
        saveActiveRoomSession({ roomCode: data.room, role: 'host', backend: 'socket' });
        setSavedRoomSession(loadActiveRoomSession());
      });

      socket.on('game_start', (data) => {
        const opp = data.opponentName || 'Opponent';
        setOpponentName(opp);
        roomRef.current = data.room;
        setRemoteStatus('connected');
        saveActiveRoomSession({
          roomCode: data.room,
          role: 'host',
          backend: 'socket',
          opponentName: opp,
        });
        setSavedRoomSession(loadActiveRoomSession());
        beginSession('remote');
      });
    } else {
      setIsConnecting(true);
      if (reclaimCode) {
        setRoomCode(reclaimCode);
      }
      const client = new TetrisP2PClient({
        onRoomCreated: (code) => {
          roomRef.current = code;
          setRoomCode(code);
          setIsConnecting(false);
          setGameMode('remote');
          setRemoteStatus('waiting');
          saveActiveRoomSession({ roomCode: code, role: 'host', backend: 'p2p' });
          setSavedRoomSession(loadActiveRoomSession());
        },
        onGameStart: (room, oppName) => {
          const opp = oppName || 'Opponent';
          setOpponentName(opp);
          roomRef.current = room;
          setRemoteStatus('connected');
          saveActiveRoomSession({
            roomCode: room,
            role: 'host',
            backend: 'p2p',
            opponentName: opp,
          });
          setSavedRoomSession(loadActiveRoomSession());
          // Immediately exchange leaderboards upon peer connection!
          client.sendLeaderboardSync(leaderboardRef.current);
          beginSession('remote');
        },
        onOpponentAction: (payload) => remoteHandlersRef.current.onOpponentAction(payload),
        onGameOver: (data) => remoteHandlersRef.current.onGameOver(data),
        onLeaderboardSync: (store) => remoteHandlersRef.current.onLeaderboardSync(store),
        onConnectionStatus: (st, msg) => remoteHandlersRef.current.onConnectionStatus(st, msg),
        onReconnected: () => remoteHandlersRef.current.onReconnected(),
        onOpponentDisconnected: () => remoteHandlersRef.current.onOpponentDisconnected(),
        onError: (msg) => {
          setRemoteError(msg);
          setIsConnecting(false);
          setIsReconnecting(false);
        },
      });
      p2pRef.current = client;
      client.createRoom(name, reclaimCode);
    }
  };

  const handleRequestCreateRoom = () => {
    if (
      networkBackend === 'p2p' &&
      savedRoomSession &&
      savedRoomSession.role === 'host'
    ) {
      setShowCreateRoomChoice(true);
      return;
    }
    handleCreateRoom();
  };

  const handleOpenJoin = () => {
    cleanupNetwork();
    setRemoteError('');
    setRoomCodeInput('');
    setLobbyView('join');

    if (networkBackend === 'socket') {
      const socket = io();
      socketRef.current = socket;
      socket.on('room_list', (rooms) => {
        setAvailableRooms(rooms);
      });
      socket.emit('list_rooms');
    }
  };

  const handleJoinRoomCode = (code: string) => {
    cleanupNetwork();
    setRemoteError('');
    setIsConnecting(true);
    const name = playerName || 'Player';

    const client = new TetrisP2PClient({
      onGameStart: (room, oppName) => {
        const opp = oppName || 'Opponent';
        setOpponentName(opp);
        roomRef.current = room;
        setIsConnecting(false);
        setRemoteStatus('connected');
        saveActiveRoomSession({
          roomCode: room,
          role: 'guest',
          backend: 'p2p',
          opponentName: opp,
        });
        setSavedRoomSession(loadActiveRoomSession());
        // Immediately exchange leaderboards upon peer connection!
        client.sendLeaderboardSync(leaderboardRef.current);
        beginSession('remote');
      },
      onOpponentAction: (payload) => remoteHandlersRef.current.onOpponentAction(payload),
      onGameOver: (data) => remoteHandlersRef.current.onGameOver(data),
      onLeaderboardSync: (store) => remoteHandlersRef.current.onLeaderboardSync(store),
      onConnectionStatus: (st, msg) => remoteHandlersRef.current.onConnectionStatus(st, msg),
      onReconnected: () => remoteHandlersRef.current.onReconnected(),
      onOpponentDisconnected: () => remoteHandlersRef.current.onOpponentDisconnected(),
      onError: (msg) => {
        setRemoteError(msg);
        setIsConnecting(false);
        setIsReconnecting(false);
        setGameMode('menu');
      },
    });
    p2pRef.current = client;
    client.joinRoom(code, name);
  };

  const handleJoinSocketRoom = (code: string) => {
    if (!socketRef.current) return;
    const name = playerName || 'Player';
    setGameMode('remote');
    setRemoteError('');

    socketRef.current.off('join_error');
    socketRef.current.off('game_start');

    socketRef.current.on('join_error', (data) => {
      setRemoteError(data.message);
    });

    socketRef.current.on('game_start', (data) => {
      setOpponentName(data.opponentName || 'Opponent');
      roomRef.current = data.room;
      setRemoteStatus('connected');
      socketRef.current?.emit('sync_leaderboard', leaderboardRef.current);
      beginSession('remote');
    });

    socketRef.current.emit('join_room', { name, room: code });
  };

  const handleRejoinSavedRoom = () => {
    const saved = savedRoomSession;
    if (!saved) return;
    if (saved.role === 'host') {
      handleCreateRoom(saved.roomCode);
    } else {
      setLobbyView('join');
      setRoomCodeInput(saved.roomCode);
      handleJoinRoomCode(saved.roomCode);
    }
  };

  const handleDismissSavedRoom = () => {
    clearActiveRoomSession();
    setSavedRoomSession(null);
  };

  const handleReturnToMenu = () => {
    clearDrillAutoNext();
    clearRushTimer();
    clearInputTimers();
    soundEngine.stopBgm();
    bgFxRef.current?.setDanger(false);
    cleanupNetwork();
    clearActiveRoomSession();
    setSavedRoomSession(null);
    playerEngine.reset();
    cpuEngine.reset();
    setIsGameStarted(false);
    setIsPaused(false);
    setCountdown(null);
    setLobbyView('none');
    setRemoteError('');
    setGameMode('menu');
    setRemoteStatus('disconnected');
    setRematchState('idle');
    if (window.location.search.includes('room=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  const handleRestart = () => {
    if (gameMode === 'remote') {
      if (isOpponentDisconnected) {
        handleReturnToMenu();
        return;
      }
      if (rematchState === 'opponent_ready') {
        sendRemoteAction({ type: 'restart' });
        beginSession('remote');
      } else {
        setRematchState('waiting');
        sendRemoteAction({ type: 'rematch_request' });
      }
      return;
    }

    beginSession(gameMode);
  };

  const handleResetLeaderboard = () => {
    if (!window.confirm('저장된 모든 리더보드(1v1 · 40L · 마라톤 · VS AI)를 초기화할까요?')) return;
    const empty = clearLeaderboardStore();
    leaderboardRef.current = empty;
    setLeaderboardStore(empty);

    if (networkBackend === 'socket') {
      const s = io({ reconnection: false, timeout: 1500 });
      s.on('connect', () => s.emit('reset_leaderboard'));
      s.on('leaderboard_store', () => s.disconnect());
      s.on('connect_error', () => s.disconnect());
    }
  };

  const handleManualReconnect = () => {
    setRemoteError('');
    if (p2pRef.current) {
      p2pRef.current.manualReconnect();
    } else if (lobbyView === 'create') {
      handleCreateRoom();
    }
  };

  const handleCopyCode = () => {
    if (!roomCode) return;
    navigator.clipboard
      ?.writeText(roomCode)
      .then(() => {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      })
      .catch(() => {});
  };

  const handleCopyInviteLink = () => {
    if (!roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    navigator.clipboard
      ?.writeText(url)
      .then(() => {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      })
      .catch(() => {});
  };

  const renderModeIcon = () => {
    if (gameMode === 'sprint' || gameMode === 'tspin-rush') return <IconBolt size={14} />;
    if (gameMode === 'marathon') return <IconInfinity size={14} />;
    if (gameMode === 'remote') return <IconGlobe size={14} />;
    if (gameMode === 'tutorial' || gameMode === 'tspin-free') return <IconBook size={14} />;
    return <IconBot size={14} />;
  };

  const activeTrackSteps =
    tutorialTrack === 'advanced' ? ADVANCED_TUTORIAL_STEPS : BASIC_TUTORIAL_STEPS;
  const activeTutorialStep = activeTrackSteps[tutorialStepIdx] ?? activeTrackSteps[0];

  const rushModeInfo = TSPIN_RUSH_MODES[tspinRushDiff];
  const freeRuleInfo = TSPIN_FREE_RULES[tspinFreeRule];

  const modeBadgeLabel =
    gameMode === 'sprint'
      ? '40L SPRINT'
      : gameMode === 'tspin-rush'
        ? `${rushModeInfo.title} ${rushSolved}/${rushModeInfo.target}`
        : gameMode === 'tspin-free'
          ? `${freeRuleInfo.title} · ${freeTspins}/${freeRuleInfo.target}`
          : gameMode === 'marathon'
            ? 'MARATHON'
            : gameMode === 'tutorial'
              ? tutorialTrack === 'drill'
                ? 'T-SPIN DRILL'
                : `${tutorialTrack === 'advanced' ? 'ADV' : 'BASIC'} ${tutorialStepIdx + 1}/${activeTrackSteps.length}`
              : gameMode === 'ai'
                ? `VS AI · ${AI_DIFFICULTIES[aiDifficulty].label.toUpperCase()}`
                : gameMode === 'remote'
                  ? 'ONLINE 1v1'
                  : 'NEON TETRIS';

  return (
    <div
      className={`App ${isGameStarted ? 'in-game' : 'in-menu'}`}
      ref={appRef}
      tabIndex={0}
      onClick={() => {
        if (isGameStarted && !isSettingsOpen && !isPaused) {
          appRef.current?.focus();
        }
      }}
    >
      {/* INTERACTIVE CYBER BACKGROUND CANVAS */}
      <BackgroundCanvas
        ref={bgFxRef}
        enabled={visualSettings.animatedBg}
        level={isGameStarted ? playerEngine.level : 1}
      />

      {/* LEADERBOARD SYNC / RECONNECT TOAST */}
      {(syncToast || (isGameStarted && isReconnecting)) && (
        <div className={`sync-toast ${isGameStarted && isReconnecting && !syncToast ? 'warn' : ''}`} role="status">
          <IconSync size={14} className={isReconnecting ? 'spin' : ''} />
          <span>{syncToast || connectionStatusText || '네트워크 재연결 중...'}</span>
        </div>
      )}

      {/* START MENU OVERLAY */}
      {!isGameStarted && (
        <StartMenu
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          aiDifficulty={aiDifficulty}
          onSelectDifficulty={setAiDifficulty}
          tspinRushDiff={tspinRushDiff}
          onSelectTSpinRushDiff={setTspinRushDiff}
          tspinFreeRule={tspinFreeRule}
          onSelectTSpinFreeRule={setTspinFreeRule}
          lobbyView={lobbyView}
          networkBackend={networkBackend}
          roomCode={roomCode}
          roomCodeInput={roomCodeInput}
          onRoomCodeInputChange={setRoomCodeInput}
          availableRooms={availableRooms}
          remoteError={remoteError}
          connectionStatusText={connectionStatusText}
          isReconnecting={isReconnecting}
          isConnecting={isConnecting}
          copiedCode={copiedCode}
          copiedLink={copiedLink}
          leaderboardStore={leaderboardStore}
          completedTutorialCount={completedTutorialIds.length}
          savedRoomSession={savedRoomSession}
          animatedBg={visualSettings.animatedBg}
          onRejoinSavedRoom={handleRejoinSavedRoom}
          onDismissSavedRoom={handleDismissSavedRoom}
          onStartAI={() => beginSession('ai')}
          onStartSprint={() => beginSession('sprint')}
          onStartMarathon={() => beginSession('marathon')}
          onStartTSpinRush={() => setShowRushStartChoice(true)}
          onStartTSpinFree={() => beginSession('tspin-free')}
          onStartTutorial={() => {
            const basicNext = BASIC_TUTORIAL_STEPS.findIndex(
              (s) => !completedTutorialIds.includes(s.id)
            );
            if (basicNext >= 0) {
              startTutorialStep('basic', basicNext);
              return;
            }
            const advNext = ADVANCED_TUTORIAL_STEPS.findIndex(
              (s) => !completedTutorialIds.includes(s.id)
            );
            if (advNext >= 0) {
              startTutorialStep('advanced', advNext);
              return;
            }
            startDrill(undefined, false);
          }}
          onStartTSpinDojo={() => {
            const advNext = ADVANCED_TUTORIAL_STEPS.findIndex(
              (s) => !completedTutorialIds.includes(s.id)
            );
            if (advNext >= 0) {
              startTutorialStep('advanced', advNext);
            } else {
              startDrill(undefined, false);
            }
          }}
          onOpenAttackGuide={() => setIsAttackGuideOpen(true)}
          onCreateRoom={handleRequestCreateRoom}
          onOpenJoin={handleOpenJoin}
          onJoinRoomCode={handleJoinRoomCode}
          onJoinSocketRoom={handleJoinSocketRoom}
          onReclaimHostCode={(code) => handleCreateRoom(code)}
          onManualReconnect={handleManualReconnect}
          onCopyCode={handleCopyCode}
          onCopyInviteLink={handleCopyInviteLink}
          onBackFromLobby={handleReturnToMenu}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      )}

      {/* TOP HUD BAR & ARENA */}
      {isGameStarted && (
        <>
          <header className="game-header">
            <div className="header-left">
              <span className="header-brand">NEON TETRIS</span>
              <span className="mode-pill">
                {renderModeIcon()}
                <span>{modeBadgeLabel}</span>
              </span>
            </div>

            <div className="header-timer">{formatTime(elapsedSec)}</div>

            <div className="header-actions">
              {!isGameOver && (
                <button
                  type="button"
                  className="hud-btn"
                  tabIndex={-1}
                  aria-label={isPaused ? '재개' : '일시정지'}
                  onClick={() => {
                    clearInputTimers();
                    setIsPaused((p) => !p);
                  }}
                >
                  {isPaused ? <IconPlay size={16} /> : <IconPause size={16} />}
                  <span className="hud-btn-label">{isPaused ? '재개' : '메뉴'}</span>
                </button>
              )}
              <button
                type="button"
                className={`hud-btn ${audioSettings.muted ? 'muted' : ''}`}
                tabIndex={-1}
                aria-label={audioSettings.muted ? '음소거 해제' : '음소거'}
                onClick={() => handleChangeAudio({ muted: !audioSettings.muted })}
              >
                {audioSettings.muted ? <IconVolumeOff size={16} /> : <IconVolumeOn size={16} />}
                <span className="hud-btn-label">{audioSettings.muted ? '음소거' : '사운드'}</span>
              </button>
              <button
                type="button"
                className="hud-btn icon-only"
                tabIndex={-1}
                aria-label="설정"
                onClick={() => {
                  clearInputTimers();
                  if (gameMode !== 'remote' && !isGameOver) {
                    setIsPaused(true);
                  }
                  setIsSettingsOpen(true);
                }}
              >
                <IconSettings size={16} />
              </button>
            </div>
          </header>

          {/* GAME ARENA (Full-area touch gesture target on mobile) */}
          <main
            ref={touchArenaRef}
            className={`game-container ${
              gameMode === 'tutorial'
                ? 'tutorial-layout'
                : gameMode === 'tspin-rush'
                  ? 'rush-layout'
                  : isSoloMode
                    ? 'solo-layout'
                    : 'battle-layout'
            }`}
            onPointerDown={handleArenaPointerDown}
            onPointerMove={handleArenaPointerMove}
            onPointerUp={handleArenaPointerUp}
            onPointerCancel={handleArenaPointerCancel}
            onContextMenu={(e) => e.preventDefault()}
          >
            {gameMode === 'tutorial' && (
              <TutorialTopBar
                track={tutorialTrack}
                onSelectTrack={handleSelectDojoTrack}
                step={activeTutorialStep}
                stepIndex={tutorialStepIdx}
                trackTotal={activeTrackSteps.length}
                completedIds={completedTutorialIds}
                onSelectStep={(idx) =>
                  startTutorialStep(tutorialTrack === 'advanced' ? 'advanced' : 'basic', idx)
                }
                onRetryStep={() =>
                  tutorialTrack === 'drill'
                    ? startDrill(drillScenario ?? undefined, false)
                    : startTutorialStep(
                        tutorialTrack === 'advanced' ? 'advanced' : 'basic',
                        tutorialStepIdx
                      )
                }
                onOpenGuideModal={() => setIsAttackGuideOpen(true)}
                drillScenario={drillScenario}
                drillFilter={drillFilter}
                onSelectDrillFilter={(nextFilter) => {
                  setDrillFilter(nextFilter);
                  drillFilterRef.current = nextFilter;
                  startDrill(undefined, false, nextFilter);
                }}
                drillHintsOn={drillHintsOn}
                onToggleDrillHints={() => setDrillHintsOn((v) => !v)}
                drillStreak={drillStreak}
                drillStats={drillStats}
                onNextDrill={() => startDrill(undefined, false)}
              />
            )}

            {gameMode === 'tspin-rush' && (
              <RushTopBar
                difficultyLabel={rushModeInfo.shortLabel}
                solved={rushSolved}
                target={rushModeInfo.target}
                scenario={rushScenario}
                mistakes={rushMistakes}
                practiceMode={rushPracticeMode}
                onTogglePracticeMode={handleToggleRushPractice}
                onRestartPuzzle={restartCurrentRushPuzzle}
                onSkipPuzzle={skipRushPuzzle}
              />
            )}

            <div className="player-side">
              <TetrisBoard
                ref={playerFxRef}
                engine={playerEngine}
                title={
                  gameMode === 'tutorial'
                    ? tutorialTrack === 'drill'
                      ? 'T-SPIN DOJO'
                      : 'TRAINING BOARD'
                    : gameMode === 'tspin-rush'
                      ? rushScenario?.title || 'T-SPIN 10 RUSH'
                      : gameMode === 'tspin-free'
                        ? freeRuleInfo.title
                        : playerName || 'PLAYER'
                }
                subtitle={
                  gameMode === 'tutorial'
                    ? tutorialTrack === 'drill'
                      ? drillScenario?.badge || 'DRILL'
                      : activeTutorialStep.badge
                    : gameMode === 'tspin-rush'
                      ? `${rushModeInfo.shortLabel} · ${rushScenario?.badge || 'RUSH'}${rushMistakes > 0 ? ` · MISS ${rushMistakes}` : ''}`
                      : gameMode === 'tspin-free'
                        ? freeRuleInfo.summary
                        : gameMode === 'sprint'
                          ? '40L TARGET'
                          : `LV.${playerEngine.level}`
                }
                isBattle={!isSoloMode || gameMode === 'tutorial'}
                elapsedSec={elapsedSec}
                sprintTarget={gameMode === 'sprint' ? SPRINT_TARGET_LINES : undefined}
                goalProgress={
                  gameMode === 'tspin-rush'
                    ? {
                        current: rushSolved,
                        target: rushModeInfo.target,
                        unitLabel: rushModeInfo.unitLabel,
                        finalLabel: rushModeInfo.finalLabel,
                        accent: 'purple',
                      }
                    : gameMode === 'tspin-free'
                      ? {
                          current: freeTspins,
                          target: freeRuleInfo.target,
                          unitLabel: freeRuleInfo.unitLabel,
                          finalLabel: freeRuleInfo.finalLabel,
                          accent: 'purple',
                        }
                      : undefined
                }
                countdown={countdown}
                hideWatermark={gameMode === 'tutorial'}
                targetCells={
                  gameMode === 'tutorial'
                    ? tutorialTrack === 'drill'
                      ? drillHintsOn && drillOutcome === 'playing' && drillScenario
                        ? drillScenario.getTargetCells(playerEngine)
                        : undefined
                      : !isTutorialCleared
                        ? activeTutorialStep.getTargetCells
                          ? activeTutorialStep.getTargetCells(playerEngine)
                          : activeTutorialStep.targetCells
                        : undefined
                    : gameMode === 'tspin-rush' && rushPracticeMode && rushScenario && !isGameOver
                      ? rushScenario.getTargetCells(playerEngine)
                      : undefined
                }
                livePrompt={
                  gameMode === 'tutorial'
                    ? tutorialTrack === 'drill'
                      ? drillHintsOn && drillOutcome === 'playing' && drillScenario
                        ? drillScenario.getLivePrompt(playerEngine)
                        : null
                      : !isTutorialCleared
                        ? activeTutorialStep.getLivePrompt(playerEngine)
                        : null
                    : gameMode === 'tspin-rush' && rushPracticeMode && rushScenario && !isGameOver
                      ? rushScenario.getLivePrompt(playerEngine)
                      : null
                }
                clearOverlay={
                  gameMode === 'tutorial' ? (
                    tutorialTrack === 'drill' ? (
                      drillOutcome !== 'playing' && drillScenario ? (
                        <DrillFeedbackOverlay
                          status={drillOutcome}
                          goalLabel={drillScenario.goalLabel}
                          clearSec={drillLastClearSec}
                          streak={drillStreak}
                          hintsOn={drillHintsOn}
                          shortcutsEnabled={!isSettingsOpen && !isAttackGuideOpen && !isPaused}
                          onRetry={() => startDrill(drillScenario, false)}
                          onNext={() => startDrill(undefined, false)}
                          onEnableHints={() => {
                            setDrillHintsOn(true);
                            startDrill(drillScenario, false);
                          }}
                        />
                      ) : undefined
                    ) : isTutorialCleared ? (
                      <TutorialClearOverlay
                        track={tutorialTrack}
                        step={activeTutorialStep}
                        stepIndex={tutorialStepIdx}
                        trackTotal={activeTrackSteps.length}
                        shortcutsEnabled={!isSettingsOpen && !isAttackGuideOpen && !isPaused}
                        onNextStep={() => startTutorialStep(tutorialTrack, tutorialStepIdx + 1)}
                        onRetryStep={() => startTutorialStep(tutorialTrack, tutorialStepIdx)}
                        onAdvanceTrack={() => {
                          if (tutorialTrack === 'basic') {
                            startTutorialStep('advanced', 0);
                          } else {
                            startDrill(undefined, false);
                          }
                        }}
                      />
                    ) : undefined
                  ) : undefined
                }
                mobileOpponent={
                  !isSoloMode
                    ? {
                        engine: cpuEngine,
                        title:
                          gameMode === 'remote'
                            ? opponentName || 'OPP'
                            : AI_DIFFICULTIES[aiDifficulty].label.toUpperCase(),
                      }
                    : undefined
                }
              />
            </div>

            {!isSoloMode && (
              <div className="cpu-side">
                <TetrisBoard
                  ref={cpuFxRef}
                  engine={cpuEngine}
                  title={
                    gameMode === 'remote'
                      ? opponentName || 'OPPONENT'
                      : `AI (${AI_DIFFICULTIES[aiDifficulty].label})`
                  }
                  subtitle={gameMode === 'remote' ? 'ONLINE' : 'BOT'}
                  isBattle={true}
                  elapsedSec={elapsedSec}
                  isCompact={true}
                />
              </div>
            )}
          </main>

          {/* MOBILE GESTURE HINT BAR */}
          {!isGameOver && !isPaused && (
            <div className="mobile-gesture-hint" aria-hidden="true">
              {visualSettings.mobileTwoWayRotate ? (
                <>
                  <span>좌탭 ↺</span>
                  <span>우탭 ↻</span>
                  <span>2손탭 180°</span>
                </>
              ) : (
                <>
                  <span>탭 ↻</span>
                  <span>2손탭 ↺</span>
                </>
              )}
              <span>2손↓ 소프트</span>
              <span>↓플릭 드롭</span>
              <span>↑홀드</span>
            </div>
          )}

          {/* KEYBOARD HINTS */}
          <footer className="controls-bar">
            <span>
              <kbd>{getKeyDisplayName(bindings.left[0])}</kbd>
              <kbd>{getKeyDisplayName(bindings.right[0])}</kbd> 이동
            </span>
            <span>
              <kbd>{getKeyDisplayName(bindings.rotateCW[0])}</kbd>
              <kbd>{getKeyDisplayName(bindings.rotateCCW[0])}</kbd>
              <kbd>{getKeyDisplayName(bindings.rotate180[0])}</kbd> 회전
            </span>
            <span>
              <kbd>{getKeyDisplayName(bindings.down[0])}</kbd> 소프트드롭
            </span>
            <span>
              <kbd>{getKeyDisplayName(bindings.hardDrop[0])}</kbd> 하드드롭
            </span>
            <span>
              <kbd>{getKeyDisplayName(bindings.hold[0])}</kbd> 홀드
            </span>
            {gameMode !== 'remote' && (
              <span>
                <kbd>R</kbd> 다시하기
              </span>
            )}
            <span>
              <kbd>{getKeyDisplayName(bindings.pause[0])}</kbd> 메뉴
            </span>
          </footer>
        </>
      )}

      {/* PAUSE MODAL */}
      {isGameStarted && isPaused && !isGameOver && !isSettingsOpen && (
        <PauseModal
          gameMode={gameMode}
          onResume={() => {
            setIsPaused(false);
            setTimeout(() => appRef.current?.focus(), 0);
          }}
          onRestart={() =>
            gameMode === 'tutorial'
              ? tutorialTrack === 'drill'
                ? startDrill(drillScenario ?? undefined, false)
                : startTutorialStep(
                    tutorialTrack === 'advanced' ? 'advanced' : 'basic',
                    tutorialStepIdx
                  )
              : beginSession(gameMode)
          }
          onOpenSettings={() => setIsSettingsOpen(true)}
          onQuitToMenu={handleReturnToMenu}
        />
      )}

      {/* GAME OVER MODAL */}
      {isGameOver && (
        <GameOverModal
          gameMode={gameMode}
          playerEngine={playerEngine}
          cpuEngine={cpuEngine}
          playerName={playerName}
          opponentName={opponentName}
          leaderboardStore={leaderboardStore}
          isOpponentDisconnected={isOpponentDisconnected}
          elapsedSec={elapsedSec}
          isNewRecord={isNewRecord}
          rematchState={rematchState}
          rushSolved={rushSolved}
          rushMistakes={rushMistakes}
          rushDifficulty={tspinRushDiff}
          isPracticeMode={gameMode === 'tspin-rush' && rushPracticeMode}
          onStartRanked={() => {
            rushPracticeModeRef.current = false;
            setRushPracticeMode(false);
            beginSession('tspin-rush');
          }}
          freeTspins={freeTspins}
          freeTspinRule={tspinFreeRule}
          shortcutsEnabled={!isSettingsOpen && !isAttackGuideOpen}
          onRestart={handleRestart}
          onReturnToMenu={handleReturnToMenu}
        />
      )}

      {/* ATTACK GUIDE MODAL */}
      {isAttackGuideOpen && (
        <AttackGuideModal
          onClose={() => setIsAttackGuideOpen(false)}
          onStartTutorial={
            gameMode !== 'tutorial'
              ? () => {
                  setIsAttackGuideOpen(false);
                  const advNext = ADVANCED_TUTORIAL_STEPS.findIndex(
                    (s) => !completedTutorialIds.includes(s.id)
                  );
                  if (advNext >= 0) {
                    startTutorialStep('advanced', advNext);
                  } else {
                    startDrill(undefined, false);
                  }
                }
              : undefined
          }
        />
      )}

      {/* T-SPIN RUSH START CHOICE MODAL (Ranked vs Practice Mode) */}
      {!isGameStarted && showRushStartChoice && (
        <div className="modal-backdrop" onClick={() => setShowRushStartChoice(false)}>
          <div
            className="glass-modal rush-choice-modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="T-Spin 러시 시작 방식 선택"
          >
            <span className="banner-kicker pink">PUZZLE RUSH</span>
            <h2>T-Spin 러시 시작</h2>

            <div className="rush-choice-diffs">
              {(['beginner', 'intermediate', 'advanced'] as TSpinRushDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`rush-choice-diff-btn ${tspinRushDiff === d ? 'active' : ''}`}
                  onClick={() => setTspinRushDiff(d)}
                >
                  <strong>{TSPIN_RUSH_MODES[d].shortLabel}</strong>
                  <span>{TSPIN_RUSH_MODES[d].target}문제</span>
                </button>
              ))}
            </div>

            <p className="rush-choice-summary">{TSPIN_RUSH_MODES[tspinRushDiff].summary}</p>

            <div className="rush-choice-cards">
              <button
                type="button"
                className="rush-mode-card ranked"
                onClick={() => launchTSpinRush(false)}
              >
                <div className="rush-mode-card-head">
                  <strong>실전 모드</strong>
                  <span className="rush-mode-tag ranked">랭킹 기록</span>
                </div>
                <p>힌트 없이 타임어택에 도전합니다. 클리어 시 리더보드에 기록됩니다.</p>
                <div className="rush-mode-meta">
                  <span>실수 +2.5초</span>
                  <kbd>Enter / 1</kbd>
                </div>
              </button>

              <button
                type="button"
                className="rush-mode-card practice"
                onClick={() => launchTSpinRush(true)}
              >
                <div className="rush-mode-card-head">
                  <strong>연습 모드</strong>
                  <span className="rush-mode-tag practice">힌트 가이드</span>
                </div>
                <p>정답 칸과 조작 힌트를 보며 익힙니다. 문제 스킵 가능 (기록 미저장)</p>
                <div className="rush-mode-meta">
                  <span>힌트 ON · N 스킵</span>
                  <kbd>2</kbd>
                </div>
              </button>
            </div>

            <button
              type="button"
              className="btn-ghost rush-choice-cancel"
              onClick={() => setShowRushStartChoice(false)}
            >
              취소 (ESC)
            </button>
          </div>
        </div>
      )}

      {/* CREATE ROOM CHOICE MODAL (when a previous host room session exists) */}
      {!isGameStarted && showCreateRoomChoice && savedRoomSession && (
        <div className="modal-backdrop" onClick={() => setShowCreateRoomChoice(false)}>
          <div className="glass-modal room-choice-modal" onClick={(e) => e.stopPropagation()}>
            <h2>이전 방을 이어서 열까요?</h2>
            <p className="pause-hint">
              직전에 만든 방 코드 <strong>{savedRoomSession.roomCode}</strong>가 남아 있습니다.
              같은 코드로 열면 이미 공유한 초대 링크로 바로 입장할 수 있습니다.
            </p>
            <div className="pause-actions">
              <button
                type="button"
                className="btn-accent blue"
                onClick={() => {
                  const prevCode = savedRoomSession.roomCode;
                  setShowCreateRoomChoice(false);
                  handleCreateRoom(prevCode);
                }}
              >
                이전 방 ({savedRoomSession.roomCode}) 다시 열기
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setShowCreateRoomChoice(false);
                  handleCreateRoom();
                }}
              >
                새 방 코드로 만들기
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setShowCreateRoomChoice(false)}
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FIRST-TIME PLAYER NICKNAME PROMPT */}
      {!isGameStarted && showNamePrompt && (
        <WelcomeNameModal
          defaultName={playerName}
          onConfirm={(chosen) => {
            const finalName = confirmPlayerName(chosen);
            setPlayerName(finalName);
            setShowNamePrompt(false);
          }}
          onSkip={() => {
            const finalName = confirmPlayerName(playerName);
            setPlayerName(finalName);
            setShowNamePrompt(false);
          }}
        />
      )}

      {/* SETTINGS MODAL */}
      {isSettingsOpen && (
        <SettingsModal
          bindings={bindings}
          handling={handling}
          audio={audioSettings}
          visual={visualSettings}
          onChangeBindings={handleChangeBindings}
          onChangeHandling={handleChangeHandling}
          onChangeAudio={handleChangeAudio}
          onChangeVisual={handleChangeVisual}
          onResetLeaderboard={handleResetLeaderboard}
          onClose={() => {
            setIsSettingsOpen(false);
            if (isGameStarted) setTimeout(() => appRef.current?.focus(), 0);
          }}
        />
      )}
    </div>
  );
}

export default App;
