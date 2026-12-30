import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import './App.css';
import { TetrisEngine } from './engine';
import { TetrisAI, type AIPlan } from './ai';
import TetrisBoard, { type BoardFxHandle } from './components/TetrisBoard';
import StartMenu from './components/StartMenu';
import SettingsModal from './components/SettingsModal';
import GameOverModal from './components/GameOverModal';
import PauseModal from './components/PauseModal';
import {
  AI_DIFFICULTIES,
  SPRINT_TARGET_LINES,
  getGravityMs,
  type AIDifficulty,
  type AudioSettings,
  type GameMode,
  type HandlingSettings,
  type KeyBindings,
} from './constants';
import { TetrisP2PClient, type GameActionPayload } from './p2p';
import { soundEngine } from './sound';
import {
  clearLocalLeaderboard,
  formatTime,
  getKeyDisplayName,
  isLocalNetworkHost,
  loadBindings,
  loadHandling,
  loadLocalLeaderboard,
  loadPlayerName,
  loadSoloRecords,
  recordLocalLeaderboard,
  saveBindings,
  saveHandling,
  savePlayerName,
  updateSoloRecords,
  type LeaderboardEntry,
  type SoloRecords,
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
    holdTriggered: boolean;
  } | null>(null);

  // Settings
  const [bindings, setBindings] = useState<KeyBindings>(loadBindings);
  const [handling, setHandling] = useState<HandlingSettings>(loadHandling);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => soundEngine.getSettings());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Game session state
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [gameMode, setGameMode] = useState<GameMode>('menu');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('normal');
  const [sessionId, setSessionId] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isNewRecord, setIsNewRecord] = useState(false);
  const [soloRecords, setSoloRecords] = useState<SoloRecords>(loadSoloRecords);

  // Networking & lobby state
  const [playerName, setPlayerName] = useState(loadPlayerName);
  const [opponentName, setOpponentName] = useState('');
  const [remoteStatus, setRemoteStatus] = useState<'disconnected' | 'waiting' | 'connected'>('disconnected');
  const [availableRooms, setAvailableRooms] = useState<Array<{ code: string; hostName: string }>>([]);
  const [remoteError, setRemoteError] = useState('');
  const [lobbyView, setLobbyView] = useState<'none' | 'create' | 'join'>(() =>
    readInviteRoomFromUrl() ? 'join' : 'none'
  );
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>(loadLocalLeaderboard);
  const [networkBackend, setNetworkBackend] = useState<'socket' | 'p2p'>(() =>
    isLocalNetworkHost() ? 'socket' : 'p2p'
  );
  const [roomCode, setRoomCode] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState(readInviteRoomFromUrl);
  const [isConnecting, setIsConnecting] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [rematchState, setRematchState] = useState<'idle' | 'waiting' | 'opponent_ready'>('idle');

  const socketRef = useRef<Socket | null>(null);
  const p2pRef = useRef<TetrisP2PClient | null>(null);
  const roomRef = useRef<string | null>(null);
  const gameModeRef = useRef<GameMode>(gameMode);
  const gameResultReported = useRef(false);
  const soloRecordSaved = useRef(false);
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
    rematchStateRef.current = rematchState;
  }, [rematchState]);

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

  // Begin or restart a match cleanly with 3-2-1-GO countdown
  const beginSession = useCallback(
    (mode: GameMode) => {
      clearInputTimers();
      playerEngine.reset();
      cpuEngine.reset();
      playerFxRef.current?.resetFx();
      cpuFxRef.current?.resetFx();
      aiPlanRef.current = null;
      aiThinkUntilRef.current = 0;
      gameResultReported.current = false;
      soloRecordSaved.current = false;
      startTimeRef.current = null;
      pausedAccumRef.current = 0;
      pauseStartedRef.current = null;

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
    [clearInputTimers, playerEngine, cpuEngine, forceRender]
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
    }) => void;
    onOpponentDisconnected: () => void;
  }>({
    onOpponentAction: () => {},
    onGameOver: () => {},
    onOpponentDisconnected: () => {},
  });

  // Wire engine callbacks (visual FX + sound + networking + sprint clear)
  useEffect(() => {
    playerEngine.setCallbacks({
      onMove: () => soundEngine.playMove(),
      onRotate: (isTSpin) => soundEngine.playRotate(Boolean(isTSpin)),
      onHold: () => soundEngine.playHold(),
      onLock: () => soundEngine.playLock(),
      onLockCells: (cells) => playerFxRef.current?.triggerLock(cells),
      onHardDrop: (evt) => {
        soundEngine.playHardDrop();
        playerFxRef.current?.triggerHardDrop(evt);
      },
      onClearEvent: (evt) => {
        playerFxRef.current?.triggerClear(evt);
        if (evt.isPerfectClear) {
          soundEngine.playPerfectClear();
        } else if (evt.lines > 0) {
          soundEngine.playClear(evt.lines, evt.combo, evt.isTSpin || evt.isTSpinMini, evt.isB2B);
        }
        soundEngine.setBgmLevel(playerEngine.level);

        // 40-Line Sprint completion check
        if (gameModeRef.current === 'sprint' && playerEngine.linesCleared >= SPRINT_TARGET_LINES) {
          playerEngine.markVictory();
          soundEngine.stopBgm();
          soundEngine.playVictory();
          if (!soloRecordSaved.current) {
            soloRecordSaved.current = true;
            const finalSec =
              startTimeRef.current !== null
                ? Math.max(0.01, (performance.now() - startTimeRef.current - pausedAccumRef.current) / 1000)
                : 0.01;
            setElapsedSec(finalSec);
            const { records, isNewRecord: nr } = updateSoloRecords({ sprintSec: finalSec });
            setSoloRecords(records);
            setIsNewRecord(nr);
          }
        }
      },
      onAttack: (lines) => {
        if (gameModeRef.current === 'ai') {
          cpuEngine.receiveGarbage(lines);
        } else if (gameModeRef.current === 'remote') {
          sendRemoteAction({ type: 'attack', attack: lines });
        }
      },
      onGarbageApplied: (lines) => {
        soundEngine.playGarbageHit();
        playerFxRef.current?.triggerGarbageHit(lines);
      },
      onGameOver: () => {
        soundEngine.stopBgm();
        soundEngine.playGameOver();
        if (gameModeRef.current === 'marathon' && !soloRecordSaved.current) {
          soloRecordSaved.current = true;
          const { records, isNewRecord: nr } = updateSoloRecords({
            marathonScore: playerEngine.score,
            marathonLines: playerEngine.linesCleared,
          });
          setSoloRecords(records);
          setIsNewRecord(nr);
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
        }
      },
      onGarbageApplied: (lines) => {
        cpuFxRef.current?.triggerGarbageHit(lines);
      },
      onGameOver: () => {
        soundEngine.stopBgm();
        soundEngine.playVictory();
        forceRender();
      },
      onStateChange: () => forceRender(),
    });
  }, [playerEngine, cpuEngine, sendRemoteAction, syncState, forceRender]);

  // Cleanup engines & audio on unmount
  useEffect(() => {
    return () => {
      playerEngine.destroy();
      cpuEngine.destroy();
      soundEngine.stopBgm();
      cleanupNetwork();
      clearInputTimers();
    };
  }, [playerEngine, cpuEngine, cleanupNetwork, clearInputTimers]);

  // Detect local server & load leaderboard on menu
  useEffect(() => {
    if (gameMode !== 'menu' || !isLocalNetworkHost()) return;

    const s = io({ reconnection: false, timeout: 1500 });
    s.on('connect', () => {
      setNetworkBackend('socket');
      s.emit('get_leaderboard');
    });
    s.on('leaderboard_data', (data) => {
      setLeaderboardData(data);
      s.disconnect();
    });
    s.on('connect_error', () => {
      setNetworkBackend('p2p');
      setLeaderboardData(loadLocalLeaderboard());
      s.disconnect();
    });

    return () => {
      s.disconnect();
    };
  }, [gameMode]);

  // Remote event handlers (Socket.IO & P2P)
  useEffect(() => {
    const onGameOver = (data: {
      winner: string;
      loser: string;
      localWon?: boolean;
      winnerSocketId?: string | null;
      loserSocketId?: string | null;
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
      } else {
        playerEngine.forceGameOver();
        soundEngine.stopBgm();
        soundEngine.playGameOver();
      }

      if (p2pRef.current) {
        setLeaderboardData(recordLocalLeaderboard(data.winner, data.loser));
      }
      forceRender();
    };

    const onOpponentAction = (data: GameActionPayload) => {
      if (data.type === 'sync' && data.state) {
        cpuEngine.applyRemoteState(data.state);
        forceRender();
      } else if (data.type === 'attack') {
        playerEngine.receiveGarbage(data.attack);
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
    };

    remoteHandlersRef.current = {
      onOpponentAction,
      onGameOver,
      onOpponentDisconnected,
    };

    if (p2pRef.current) {
      p2pRef.current.updateCallbacks({
        onOpponentAction,
        onGameOver,
        onOpponentDisconnected,
      });
    }

    if (gameMode !== 'remote') return;
    const socket = socketRef.current;
    if (!socket) return;

    socket.on('opponent_action', onOpponentAction);
    socket.on('opponent_disconnected', onOpponentDisconnected);
    socket.on('game_over', onGameOver);

    return () => {
      socket.off('opponent_action', onOpponentAction);
      socket.off('opponent_disconnected', onOpponentDisconnected);
      socket.off('game_over', onGameOver);
    };
  }, [gameMode, cpuEngine, playerEngine, sendRemoteAction, beginSession, forceRender]);

  // Countdown sequence (3 -> 2 -> 1 -> GO! -> play)
  useEffect(() => {
    if (!isGameStarted || countdown === null) return;
    soundEngine.playCountdown(countdown === 0);

    const timer = window.setTimeout(
      () => {
        if (countdown > 0) {
          setCountdown(countdown - 1);
        } else {
          setCountdown(null);
          startTimeRef.current = performance.now();
          soundEngine.startBgm();
          syncState();
        }
      },
      countdown === 0 ? 450 : 720
    );

    return () => window.clearTimeout(timer);
  }, [isGameStarted, countdown, syncState]);

  const isSoloMode = gameMode === 'sprint' || gameMode === 'marathon';
  const isOpponentDisconnected =
    gameMode === 'remote' && remoteStatus === 'disconnected' && isGameStarted;
  const isGameOver =
    isGameStarted &&
    (playerEngine.isGameOver ||
      (!isSoloMode && cpuEngine.isGameOver) ||
      isOpponentDisconnected);

  const isPlayActive =
    isGameStarted &&
    countdown === null &&
    !isGameOver &&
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

  // Live match timer (updates every 50ms while active)
  useEffect(() => {
    if (!isPlayActive) return;
    const timer = window.setInterval(() => {
      if (startTimeRef.current !== null) {
        const ms = performance.now() - startTimeRef.current - pausedAccumRef.current;
        setElapsedSec(Math.max(0, ms / 1000));
      }
    }, 50);
    return () => window.clearInterval(timer);
  }, [isPlayActive, sessionId]);

  // Dynamic gravity loop based on level
  const playerLevel = playerEngine.level;
  useEffect(() => {
    if (!isPlayActive) return;
    const gravityMs = getGravityMs(playerLevel);
    const interval = window.setInterval(() => {
      playerEngine.move(0, 1);
      forceRender();
      syncState();
    }, gravityMs);
    return () => window.clearInterval(interval);
  }, [isPlayActive, playerLevel, playerEngine, forceRender, syncState]);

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

  // Report remote match result for leaderboard
  useEffect(() => {
    if (!isGameOver || gameMode !== 'remote' || gameResultReported.current) return;
    gameResultReported.current = true;
    const myName = playerName || 'Player';
    const theirName = opponentName || 'Opponent';

    if (socketRef.current) {
      if (playerEngine.isGameOver) {
        socketRef.current.emit('game_result', {
          winner: theirName,
          loser: myName,
          room: roomRef.current,
          reporterLost: true,
        });
      } else if (isOpponentDisconnected) {
        socketRef.current.emit('game_result', {
          winner: myName,
          loser: theirName,
          room: roomRef.current,
          reporterLost: false,
        });
      }
    } else if (p2pRef.current) {
      if (playerEngine.isGameOver) {
        p2pRef.current.sendGameOver(theirName, myName);
        const updated = recordLocalLeaderboard(theirName, myName);
        queueMicrotask(() => setLeaderboardData(updated));
      } else if (isOpponentDisconnected) {
        const updated = recordLocalLeaderboard(myName, theirName);
        queueMicrotask(() => setLeaderboardData(updated));
      }
    }
  }, [isGameOver, gameMode, playerEngine.isGameOver, isOpponentDisconnected, playerName, opponentName]);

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
          // Instant ARR: snap to wall immediately, then keep checking on short tick
          while (playerEngine.move(dx, 0)) {
            // keep sliding
          }
          forceRender();
          syncState();
          arrTimerRef.current = window.setInterval(() => {
            if (playerEngine.move(dx, 0)) {
              while (playerEngine.move(dx, 0)) {
                // snap again after piece spawns/drops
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
    isGameStarted,
    isGameOver,
    countdown,
    isPlayActive,
    playerEngine,
    forceRender,
    syncState,
    startHorizontalAutoShift,
    stopHorizontalAutoShift,
    startSoftDrop,
    stopSoftDrop,
    clearInputTimers,
  ]);

  // Prevent iOS Safari pinch zoom, text selection, callout & double-tap zoom across full game arena
  useEffect(() => {
    if (!isGameStarted || isPaused || isGameOver || isSettingsOpen) return;

    const preventDefault = (e: Event) => e.preventDefault();
    const arenaEl = touchArenaRef.current;

    document.addEventListener('gesturestart', preventDefault, { passive: false });
    document.addEventListener('gesturechange', preventDefault, { passive: false });
    document.addEventListener('gestureend', preventDefault, { passive: false });
    document.addEventListener('selectstart', preventDefault);

    if (arenaEl) {
      arenaEl.addEventListener('touchstart', preventDefault, { passive: false });
      arenaEl.addEventListener('touchmove', preventDefault, { passive: false });
    }

    return () => {
      document.removeEventListener('gesturestart', preventDefault);
      document.removeEventListener('gesturechange', preventDefault);
      document.removeEventListener('gestureend', preventDefault);
      document.removeEventListener('selectstart', preventDefault);
      if (arenaEl) {
        arenaEl.removeEventListener('touchstart', preventDefault);
        arenaEl.removeEventListener('touchmove', preventDefault);
      }
    };
  }, [isGameStarted, isPaused, isGameOver, isSettingsOpen]);

  // Subtle haptic feedback for touch gestures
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
    (action: 'left' | 'right' | 'down' | 'rotateCW' | 'hardDrop' | 'hold') => {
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
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    gestureRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastStepX: e.clientX,
      lastStepY: e.clientY,
      startTime: performance.now(),
      moved: false,
      horizontalMoved: false,
      holdTriggered: false,
    };
  };

  const handleArenaPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const g = gestureRef.current;
    if (!g || !isPlayActive || g.pointerId !== e.pointerId) return;
    e.preventDefault();

    const cellPx = Math.max(22, Math.min(32, window.innerWidth / 14));
    const dx = e.clientX - g.lastStepX;
    const dy = e.clientY - g.lastStepY;

    // Horizontal drag: move 1 column per step
    if (Math.abs(dx) >= cellPx) {
      const steps = Math.trunc(dx / cellPx);
      const dir = steps > 0 ? 'right' : 'left';
      for (let i = 0; i < Math.abs(steps); i++) {
        runTouchAction(dir);
      }
      g.lastStepX += steps * cellPx;
      g.lastStepY = e.clientY; // reset vertical accumulator while sliding horizontally
      g.moved = true;
      g.horizontalMoved = true;
      return;
    }

    // Gentle downward drag: soft drop 1 row per step
    if (dy >= cellPx * 0.9 && Math.abs(dx) < cellPx * 0.75) {
      const steps = Math.trunc(dy / (cellPx * 0.9));
      for (let i = 0; i < steps; i++) {
        runTouchAction('down');
      }
      g.lastStepY += steps * cellPx * 0.9;
      g.moved = true;
    }

    // Upward swipe: Hold
    const totalDy = e.clientY - g.startY;
    const totalDx = Math.abs(e.clientX - g.startX);
    if (!g.holdTriggered && !g.horizontalMoved && totalDy < -48 && totalDx < 42) {
      g.holdTriggered = true;
      g.moved = true;
      runTouchAction('hold');
    }
  };

  const handleArenaPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const g = gestureRef.current;
    if (!g || !isPlayActive || g.pointerId !== e.pointerId) return;
    gestureRef.current = null;

    const elapsed = Math.max(1, performance.now() - g.startTime);
    const totalDx = e.clientX - g.startX;
    const totalDy = e.clientY - g.startY;
    const dist = Math.hypot(totalDx, totalDy);

    // Fast downward flick -> Hard Drop
    const verticalVelocity = totalDy / elapsed;
    if (
      !g.holdTriggered &&
      totalDy > 44 &&
      Math.abs(totalDx) < totalDy * 0.68 &&
      (verticalVelocity > 0.42 || (elapsed < 230 && totalDy > 52))
    ) {
      runTouchAction('hardDrop');
      return;
    }

    // Short tap anywhere -> Rotate CW
    if (!g.moved && dist < 16 && elapsed < 260) {
      runTouchAction('rotateCW');
    }
  };

  const handleArenaPointerCancel = () => {
    gestureRef.current = null;
  };

  // Menu & Lobby actions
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

  const handleCreateRoom = () => {
    cleanupNetwork();
    setRemoteError('');
    setLobbyView('create');
    const name = playerName || 'Player';

    if (networkBackend === 'socket') {
      const socket = io();
      socketRef.current = socket;
      socket.emit('create_room', { name });

      socket.on('room_created', (data) => {
        roomRef.current = data.room;
        setRoomCode(data.room);
        setGameMode('remote');
        setRemoteStatus('waiting');
      });

      socket.on('game_start', (data) => {
        setOpponentName(data.opponentName || 'Opponent');
        roomRef.current = data.room;
        setRemoteStatus('connected');
        beginSession('remote');
      });
    } else {
      setIsConnecting(true);
      const client = new TetrisP2PClient({
        onRoomCreated: (code) => {
          roomRef.current = code;
          setRoomCode(code);
          setIsConnecting(false);
          setGameMode('remote');
          setRemoteStatus('waiting');
        },
        onGameStart: (room, oppName) => {
          setOpponentName(oppName || 'Opponent');
          roomRef.current = room;
          setRemoteStatus('connected');
          beginSession('remote');
        },
        onOpponentAction: (payload) => remoteHandlersRef.current.onOpponentAction(payload),
        onGameOver: (data) => remoteHandlersRef.current.onGameOver(data),
        onOpponentDisconnected: () => remoteHandlersRef.current.onOpponentDisconnected(),
        onError: (msg) => {
          setRemoteError(msg);
          setIsConnecting(false);
        },
      });
      p2pRef.current = client;
      client.createRoom(name);
    }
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
        setOpponentName(oppName || 'Opponent');
        roomRef.current = room;
        setIsConnecting(false);
        setRemoteStatus('connected');
        beginSession('remote');
      },
      onOpponentAction: (payload) => remoteHandlersRef.current.onOpponentAction(payload),
      onGameOver: (data) => remoteHandlersRef.current.onGameOver(data),
      onOpponentDisconnected: () => remoteHandlersRef.current.onOpponentDisconnected(),
      onError: (msg) => {
        setRemoteError(msg);
        setIsConnecting(false);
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
      beginSession('remote');
    });

    socketRef.current.emit('join_room', { name, room: code });
  };

  const handleReturnToMenu = () => {
    clearInputTimers();
    soundEngine.stopBgm();
    cleanupNetwork();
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
    if (!isLocalNetworkHost()) {
      setLeaderboardData(loadLocalLeaderboard());
    }
    // Remove ?room= query param if present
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
    if (!window.confirm('리더보드 기록을 초기화할까요?')) return;
    if (networkBackend === 'socket') {
      const s = io({ reconnection: false, timeout: 1500 });
      s.on('connect', () => s.emit('reset_leaderboard'));
      s.on('leaderboard_data', (data) => {
        setLeaderboardData(data);
        s.disconnect();
      });
      s.on('connect_error', () => {
        clearLocalLeaderboard();
        setLeaderboardData([]);
        s.disconnect();
      });
    } else {
      clearLocalLeaderboard();
      setLeaderboardData([]);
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

  const modeBadgeLabel =
    gameMode === 'sprint'
      ? '⚡ 40L SPRINT'
      : gameMode === 'marathon'
        ? '♾️ MARATHON'
        : gameMode === 'ai'
          ? `🤖 VS AI · ${AI_DIFFICULTIES[aiDifficulty].label.toUpperCase()}`
          : gameMode === 'remote'
            ? '🌐 ONLINE 1v1'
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
      {/* START MENU OVERLAY */}
      {!isGameStarted && (
        <StartMenu
          playerName={playerName}
          onPlayerNameChange={handlePlayerNameChange}
          aiDifficulty={aiDifficulty}
          onSelectDifficulty={setAiDifficulty}
          lobbyView={lobbyView}
          networkBackend={networkBackend}
          roomCode={roomCode}
          roomCodeInput={roomCodeInput}
          onRoomCodeInputChange={setRoomCodeInput}
          availableRooms={availableRooms}
          remoteError={remoteError}
          isConnecting={isConnecting}
          copiedCode={copiedCode}
          copiedLink={copiedLink}
          leaderboardData={leaderboardData}
          soloRecords={soloRecords}
          onStartAI={() => beginSession('ai')}
          onStartSprint={() => beginSession('sprint')}
          onStartMarathon={() => beginSession('marathon')}
          onCreateRoom={handleCreateRoom}
          onOpenJoin={handleOpenJoin}
          onJoinRoomCode={handleJoinRoomCode}
          onJoinSocketRoom={handleJoinSocketRoom}
          onCopyCode={handleCopyCode}
          onCopyInviteLink={handleCopyInviteLink}
          onBackFromLobby={handleReturnToMenu}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onResetLeaderboard={handleResetLeaderboard}
        />
      )}

      {/* TOP HUD BAR & ARENA (only rendered during active game so nothing bleeds blurred behind start menu) */}
      {isGameStarted && (
        <>
          <header className="game-header">
            <div className="header-left">
              <span className="header-brand">NEON TETRIS</span>
              <span className="mode-pill">{modeBadgeLabel}</span>
            </div>

            <div className="header-timer">{formatTime(elapsedSec)}</div>

            <div className="header-actions">
              {!isGameOver && (
                <button
                  type="button"
                  className="hud-btn"
                  tabIndex={-1}
                  onClick={() => {
                    clearInputTimers();
                    setIsPaused((p) => !p);
                  }}
                >
                  {isPaused ? '▶ 재개' : '⏸ 메뉴'}
                </button>
              )}
              <button
                type="button"
                className="hud-btn"
                tabIndex={-1}
                onClick={() => handleChangeAudio({ muted: !audioSettings.muted })}
              >
                {audioSettings.muted ? '🔇 음소거' : '🔊 사운드'}
              </button>
              <button
                type="button"
                className="hud-btn"
                tabIndex={-1}
                onClick={() => {
                  clearInputTimers();
                  if (gameMode !== 'remote' && !isGameOver) {
                    setIsPaused(true);
                  }
                  setIsSettingsOpen(true);
                }}
              >
                ⚙️
              </button>
            </div>
          </header>

          {/* GAME ARENA (Full-area touch gesture target on mobile) */}
          <main
            ref={touchArenaRef}
            className={`game-container ${isSoloMode ? 'solo-layout' : 'battle-layout'}`}
            onPointerDown={handleArenaPointerDown}
            onPointerMove={handleArenaPointerMove}
            onPointerUp={handleArenaPointerUp}
            onPointerCancel={handleArenaPointerCancel}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="player-side">
              <TetrisBoard
                ref={playerFxRef}
                engine={playerEngine}
                title={playerName || 'PLAYER'}
                subtitle={gameMode === 'sprint' ? '40L TARGET' : `LV.${playerEngine.level}`}
                isBattle={!isSoloMode}
                elapsedSec={elapsedSec}
                sprintTarget={gameMode === 'sprint' ? SPRINT_TARGET_LINES : undefined}
                countdown={countdown}
                mobileOpponent={
                  !isSoloMode
                    ? {
                        engine: cpuEngine,
                        title:
                          gameMode === 'remote'
                            ? opponentName || 'OPP'
                            : `AI·${AI_DIFFICULTIES[aiDifficulty].label}`,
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
                  title={gameMode === 'remote' ? opponentName || 'OPPONENT' : `AI (${AI_DIFFICULTIES[aiDifficulty].label})`}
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
              <span>탭: 회전</span>
              <span>드래그: 이동/드롭</span>
              <span>↓플릭: 하드드롭</span>
              <span>↑스와이프: 홀드</span>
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
          onRestart={() => beginSession(gameMode)}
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
          opponentName={opponentName}
          isOpponentDisconnected={isOpponentDisconnected}
          elapsedSec={elapsedSec}
          isNewRecord={isNewRecord}
          rematchState={rematchState}
          onRestart={handleRestart}
          onReturnToMenu={handleReturnToMenu}
        />
      )}

      {/* SETTINGS MODAL */}
      {isSettingsOpen && (
        <SettingsModal
          bindings={bindings}
          handling={handling}
          audio={audioSettings}
          onChangeBindings={handleChangeBindings}
          onChangeHandling={handleChangeHandling}
          onChangeAudio={handleChangeAudio}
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
