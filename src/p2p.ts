// PeerJS (WebRTC P2P) networking client with iOS background auto-recovery & Gossip Leaderboard Sync
import type { TetrisEngine } from './engine';
import type { LeaderboardStore, MatchRecord } from './leaderboard';

export interface PeerDataConnection {
  open: boolean;
  send(data: unknown): void;
  close(): void;
  on(event: 'open', cb: () => void): void;
  on(event: 'data', cb: (data: unknown) => void): void;
  on(event: 'close', cb: () => void): void;
  on(event: 'error', cb: (err: { type?: string; message?: string }) => void): void;
}

export interface PeerInstance {
  id: string;
  disconnected?: boolean;
  destroyed?: boolean;
  connect(id: string, options?: { reliable?: boolean }): PeerDataConnection;
  reconnect(): void;
  destroy(): void;
  on(event: 'open', cb: (id: string) => void): void;
  on(event: 'connection', cb: (conn: PeerDataConnection) => void): void;
  on(event: 'error', cb: (err: { type?: string; message?: string }) => void): void;
  on(event: 'disconnected', cb: () => void): void;
  on(event: 'close', cb: () => void): void;
}

interface PeerConstructor {
  new (id?: string): PeerInstance;
}

declare global {
  interface Window {
    Peer?: PeerConstructor;
  }
}

export type SyncedEngineState = ReturnType<TetrisEngine['getSyncSnapshot']>;

export interface SyncPayload {
  type: 'sync';
  state: SyncedEngineState;
}

export interface AttackPayload {
  type: 'attack';
  attack: number;
}

export interface RestartPayload {
  type: 'restart';
}

export interface RematchRequestPayload {
  type: 'rematch_request';
}

export type GameActionPayload =
  | SyncPayload
  | AttackPayload
  | RestartPayload
  | RematchRequestPayload;

type P2PMessage =
  | { kind: 'hello'; name: string }
  | { kind: 'resume'; name: string }
  | { kind: 'resumed' }
  | { kind: 'game_start'; room: string; opponentName: string }
  | { kind: 'room_full' }
  | { kind: 'game_action'; payload: GameActionPayload }
  | { kind: 'game_over'; winner: string; loser: string; senderLost: boolean; match?: MatchRecord }
  | { kind: 'leaderboard_sync'; store: LeaderboardStore }
  | { kind: 'leave' };

export type P2PConnectionStatus = 'connecting' | 'ready' | 'reconnecting';

export interface P2PCallbacks {
  onRoomCreated?: (code: string) => void;
  onGameStart: (room: string, opponentName: string) => void;
  onOpponentAction: (payload: GameActionPayload) => void;
  onGameOver: (data: {
    winner: string;
    loser: string;
    localWon: boolean;
    match?: MatchRecord;
  }) => void;
  onLeaderboardSync?: (store: LeaderboardStore) => void;
  onConnectionStatus?: (status: P2PConnectionStatus, message?: string) => void;
  onReconnected?: () => void;
  onOpponentDisconnected: () => void;
  onError: (message: string) => void;
}

const PEER_PREFIX = 'ppodoru-tetris-1v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TRANSIENT_ERROR_TYPES = new Set([
  'network',
  'disconnected',
  'server-error',
  'socket-error',
  'socket-closed',
  'webrtc',
]);
const DISCONNECT_GRACE_MS = 25000;

export function generateRoomCode(length = 6): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}

function isP2PMessage(data: unknown): data is P2PMessage {
  return typeof data === 'object' && data !== null && 'kind' in data;
}

export class TetrisP2PClient {
  private peer: PeerInstance | null = null;
  private conn: PeerDataConnection | null = null;
  private callbacks: P2PCallbacks;
  private destroyed = false;

  private role: 'host' | 'guest' | null = null;
  private roomCode = '';
  private playerName = '';
  private hasGameStarted = false;
  private hasCreatedRoom = false;
  private opponentLeftExplicitly = false;
  private retryCount = 0;

  private connectTimeout: number | null = null;
  private reconnectTimer: number | null = null;
  private disconnectGraceTimer: number | null = null;

  private readonly handleForegroundBound: () => void;

  constructor(callbacks: P2PCallbacks) {
    this.callbacks = callbacks;
    this.handleForegroundBound = () => {
      if (this.destroyed) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      this.recoverConnection();
    };
    this.attachLifecycleListeners();
  }

  private attachLifecycleListeners() {
    if (typeof window === 'undefined') return;
    document.addEventListener('visibilitychange', this.handleForegroundBound);
    window.addEventListener('pageshow', this.handleForegroundBound);
    window.addEventListener('online', this.handleForegroundBound);
  }

  private detachLifecycleListeners() {
    if (typeof window === 'undefined') return;
    document.removeEventListener('visibilitychange', this.handleForegroundBound);
    window.removeEventListener('pageshow', this.handleForegroundBound);
    window.removeEventListener('online', this.handleForegroundBound);
  }

  private clearConnectTimeout() {
    if (this.connectTimeout !== null) {
      window.clearTimeout(this.connectTimeout);
      this.connectTimeout = null;
    }
  }

  private clearReconnectTimer() {
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private clearDisconnectGrace() {
    if (this.disconnectGraceTimer !== null) {
      window.clearTimeout(this.disconnectGraceTimer);
      this.disconnectGraceTimer = null;
    }
  }

  private teardownPeerOnly() {
    try {
      this.peer?.destroy();
    } catch {
      // ignore
    }
    this.peer = null;
  }

  createRoom(playerName: string, preferredCode?: string) {
    if (!window.Peer) {
      this.callbacks.onError('P2P 모듈을 불러오지 못했습니다. 인터넷 연결을 확인하세요.');
      return;
    }

    this.role = 'host';
    this.playerName = playerName || 'Player 1';
    this.roomCode = preferredCode ? preferredCode.trim().toUpperCase() : generateRoomCode(6);
    this.retryCount = 0;
    this.hasCreatedRoom = false;
    this.hasGameStarted = false;
    this.opponentLeftExplicitly = false;

    const isReclaiming = Boolean(preferredCode);
    this.callbacks.onConnectionStatus?.(
      'connecting',
      isReclaiming ? `기존 방(${this.roomCode}) 복구 중...` : '방 코드를 발급하는 중...'
    );
    this.openHostPeer(isReclaiming);
  }

  private openHostPeer(isRecovery: boolean) {
    if (this.destroyed || !window.Peer) return;
    this.clearReconnectTimer();
    this.teardownPeerOnly();

    const code = this.roomCode;
    const peer = new window.Peer(PEER_PREFIX + code);
    this.peer = peer;

    peer.on('open', () => {
      if (this.destroyed || this.peer !== peer) return;
      this.retryCount = 0;
      this.callbacks.onConnectionStatus?.('ready');

      if (!this.hasCreatedRoom) {
        this.hasCreatedRoom = true;
        this.callbacks.onRoomCreated?.(code);
      } else if (isRecovery) {
        this.callbacks.onReconnected?.();
      }
    });

    peer.on('connection', (incoming) => {
      if (this.destroyed || this.peer !== peer) {
        incoming.close();
        return;
      }

      // If another player tries to enter an already-active healthy match, reject
      if (this.conn && this.conn.open && this.hasGameStarted && this.disconnectGraceTimer === null) {
        incoming.on('open', () => {
          incoming.send({ kind: 'room_full' } satisfies P2PMessage);
          setTimeout(() => incoming.close(), 100);
        });
        return;
      }

      this.clearDisconnectGrace();
      this.conn = incoming;
      this.bindConnection(incoming, true, code, this.playerName);
    });

    peer.on('disconnected', () => {
      if (this.destroyed || this.peer !== peer) return;
      this.callbacks.onConnectionStatus?.('reconnecting', '네트워크 재연결 중...');
      if (typeof document === 'undefined' || !document.hidden) {
        this.scheduleRecovery(600);
      }
    });

    peer.on('error', (err) => {
      if (this.destroyed || this.peer !== peer) return;

      if (err.type === 'unavailable-id') {
        if (!this.hasCreatedRoom && !isRecovery) {
          // Brand new room collided with an existing room code -> pick a new code
          this.roomCode = generateRoomCode(6);
          this.openHostPeer(false);
          return;
        }
        // Recovering or reclaiming our own room code: old socket on PeerJS server may take a few seconds to expire
        if (this.retryCount < 10) {
          this.callbacks.onConnectionStatus?.(
            'reconnecting',
            `기존 방 코드(${this.roomCode}) 회수 대기 중... (${this.retryCount + 1}/10)`
          );
          this.scheduleRecovery(1500);
          return;
        }
        // Still occupied after retries -> generate a fresh code cleanly so user isn't stuck
        this.roomCode = generateRoomCode(6);
        this.retryCount = 0;
        this.hasCreatedRoom = false;
        this.openHostPeer(false);
        return;
      }

      if (err.type && TRANSIENT_ERROR_TYPES.has(err.type)) {
        this.callbacks.onConnectionStatus?.('reconnecting', '네트워크 복구 대기 중...');
        if (typeof document === 'undefined' || !document.hidden) {
          this.scheduleRecovery(1200);
        }
        return;
      }

      this.callbacks.onError(`연결 오류: ${err.type || 'unknown'}`);
    });
  }

  joinRoom(rawCode: string, playerName: string) {
    if (!window.Peer) {
      this.callbacks.onError('P2P 모듈을 불러오지 못했습니다. 인터넷 연결을 확인하세요.');
      return;
    }

    const code = rawCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,8}$/.test(code)) {
      this.callbacks.onError('유효한 방 코드를 입력해 주세요.');
      return;
    }

    this.role = 'guest';
    this.roomCode = code;
    this.playerName = playerName || 'Player 2';
    this.retryCount = 0;
    this.hasGameStarted = false;
    this.opponentLeftExplicitly = false;

    this.callbacks.onConnectionStatus?.('connecting', '방에 연결하는 중...');
    this.openGuestPeer(false);
  }

  private openGuestPeer(isResume: boolean) {
    if (this.destroyed || !window.Peer) return;
    this.clearReconnectTimer();
    this.clearConnectTimeout();
    this.teardownPeerOnly();

    const code = this.roomCode;
    const peer = new window.Peer();
    this.peer = peer;

    if (!isResume) {
      this.connectTimeout = window.setTimeout(() => {
        if (!this.conn?.open && !this.destroyed) {
          this.callbacks.onError('방을 찾을 수 없거나 연결 시간이 초과되었습니다.');
          this.disconnect();
        }
      }, 12000);
    }

    peer.on('open', () => {
      if (this.destroyed || this.peer !== peer) return;
      const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
      this.conn = conn;
      this.bindConnection(conn, false, code, this.playerName, isResume);
    });

    peer.on('disconnected', () => {
      if (this.destroyed || this.peer !== peer) return;
      if (this.hasGameStarted && !this.opponentLeftExplicitly) {
        this.callbacks.onConnectionStatus?.('reconnecting', '연결 복구 중...');
        if (typeof document === 'undefined' || !document.hidden) {
          this.scheduleRecovery(800);
        }
      }
    });

    peer.on('error', (err) => {
      if (this.destroyed || this.peer !== peer) return;
      this.clearConnectTimeout();

      if (isResume && this.hasGameStarted && !this.opponentLeftExplicitly && this.retryCount < 14) {
        this.scheduleRecovery(1500);
        return;
      }

      if (err.type === 'peer-unavailable') {
        this.callbacks.onError('방을 찾을 수 없습니다. 방 코드를 다시 확인하세요.');
      } else if (err.type && TRANSIENT_ERROR_TYPES.has(err.type) && this.hasGameStarted) {
        this.callbacks.onConnectionStatus?.('reconnecting', '네트워크 복구 중...');
        this.scheduleRecovery(1200);
      } else {
        this.callbacks.onError(`연결 오류: ${err.type || 'unknown'}`);
      }
    });
  }

  private scheduleRecovery(delayMs: number) {
    if (this.destroyed || this.reconnectTimer !== null) return;
    this.retryCount++;
    const backoff = Math.min(4000, delayMs + Math.min(this.retryCount, 5) * 350);
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.recoverConnection();
    }, backoff);
  }

  recoverConnection() {
    if (this.destroyed || !this.role || this.opponentLeftExplicitly) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.callbacks.onConnectionStatus?.('reconnecting', '네트워크 오프라인 · 연결 대기 중...');
      return;
    }

    if (this.role === 'host') {
      // If signaling is still healthy and either waiting or connected, nothing to do
      if (this.peer && !this.peer.destroyed && !this.peer.disconnected) {
        if (!this.hasGameStarted || this.conn?.open) {
          this.callbacks.onConnectionStatus?.('ready');
          return;
        }
      }

      this.callbacks.onConnectionStatus?.('reconnecting', '방 연결 복구 중...');

      // First try lightweight PeerJS reconnect if peer object is alive
      if (this.peer && !this.peer.destroyed && this.peer.disconnected && this.retryCount <= 2) {
        try {
          this.peer.reconnect();
          this.scheduleRecovery(2000);
          return;
        } catch {
          // Fall through to full host peer rebuild
        }
      }

      // Rebuild Peer with the exact same room code
      this.openHostPeer(true);
      return;
    }

    if (this.role === 'guest' && this.hasGameStarted) {
      if (this.conn?.open) {
        this.callbacks.onConnectionStatus?.('ready');
        return;
      }
      this.callbacks.onConnectionStatus?.('reconnecting', '방에 다시 연결하는 중...');
      this.openGuestPeer(true);
    }
  }

  manualReconnect() {
    if (this.destroyed) return;
    this.clearReconnectTimer();
    this.retryCount = 0;
    if (this.role === 'host') {
      this.callbacks.onConnectionStatus?.('reconnecting', '방 연결 새로고침 중...');
      this.openHostPeer(true);
    } else if (this.role === 'guest' && this.roomCode) {
      this.callbacks.onConnectionStatus?.('reconnecting', '다시 연결하는 중...');
      this.openGuestPeer(this.hasGameStarted);
    }
  }

  private handleUnexpectedConnDrop() {
    if (this.destroyed || this.opponentLeftExplicitly) return;

    if (!this.hasGameStarted) {
      // Connection dropped before match started (still in lobby)
      if (this.role === 'host') {
        this.conn = null;
        this.recoverConnection();
      }
      return;
    }

    // During active match: give a grace window for iOS background switch & auto-resume
    this.callbacks.onConnectionStatus?.('reconnecting', '연결 일시 끊김 · 자동 복구 중...');
    if (this.disconnectGraceTimer === null) {
      this.disconnectGraceTimer = window.setTimeout(() => {
        this.disconnectGraceTimer = null;
        if (!this.destroyed && (!this.conn || !this.conn.open)) {
          this.callbacks.onOpponentDisconnected();
        }
      }, DISCONNECT_GRACE_MS);
    }

    if (typeof document === 'undefined' || !document.hidden) {
      this.scheduleRecovery(900);
    }
  }

  private bindConnection(
    conn: PeerDataConnection,
    isHost: boolean,
    roomCode: string,
    playerName: string,
    isResume = false
  ) {
    conn.on('open', () => {
      if (this.destroyed || this.conn !== conn) return;
      this.clearConnectTimeout();
      this.clearDisconnectGrace();
      this.clearReconnectTimer();
      this.retryCount = 0;
      this.callbacks.onConnectionStatus?.('ready');

      if (!isHost) {
        if (isResume) {
          conn.send({ kind: 'resume', name: playerName || 'Player 2' } satisfies P2PMessage);
        } else {
          conn.send({ kind: 'hello', name: playerName || 'Player 2' } satisfies P2PMessage);
        }
      }
    });

    conn.on('data', (raw) => {
      if (this.destroyed || !isP2PMessage(raw)) return;

      switch (raw.kind) {
        case 'hello':
          if (isHost) {
            const guestName = (raw.name || 'Player 2').slice(0, 16);
            this.hasGameStarted = true;
            conn.send({
              kind: 'game_start',
              room: roomCode,
              opponentName: playerName || 'Player 1',
            } satisfies P2PMessage);
            this.callbacks.onGameStart(roomCode, guestName);
          }
          break;
        case 'resume':
          if (isHost) {
            this.clearDisconnectGrace();
            this.callbacks.onConnectionStatus?.('ready');
            if (!this.hasGameStarted) {
              // Host refreshed/reopened the room while guest was auto-reconnecting -> cleanly start a fresh match!
              const guestName = (raw.name || 'Player 2').slice(0, 16);
              this.hasGameStarted = true;
              conn.send({
                kind: 'game_start',
                room: roomCode,
                opponentName: playerName || 'Player 1',
              } satisfies P2PMessage);
              this.callbacks.onGameStart(roomCode, guestName);
            } else {
              conn.send({ kind: 'resumed' } satisfies P2PMessage);
              this.callbacks.onReconnected?.();
            }
          }
          break;
        case 'resumed':
          if (!isHost) {
            this.clearDisconnectGrace();
            this.callbacks.onConnectionStatus?.('ready');
            this.callbacks.onReconnected?.();
          }
          break;
        case 'game_start':
          if (!isHost) {
            this.clearConnectTimeout();
            this.hasGameStarted = true;
            this.callbacks.onGameStart(
              raw.room || roomCode,
              (raw.opponentName || 'Player 1').slice(0, 16)
            );
          }
          break;
        case 'room_full':
          this.clearConnectTimeout();
          this.callbacks.onError('이미 인원이 가득 찬 방입니다.');
          this.disconnect();
          break;
        case 'game_action':
          this.callbacks.onOpponentAction(raw.payload);
          break;
        case 'game_over':
          this.callbacks.onGameOver({
            winner: raw.winner,
            loser: raw.loser,
            localWon: Boolean(raw.senderLost),
            match: raw.match,
          });
          break;
        case 'leaderboard_sync':
          if (raw.store) {
            this.callbacks.onLeaderboardSync?.(raw.store);
          }
          break;
        case 'leave':
          this.opponentLeftExplicitly = true;
          this.clearDisconnectGrace();
          this.clearReconnectTimer();
          this.callbacks.onOpponentDisconnected();
          break;
      }
    });

    conn.on('close', () => {
      if (this.destroyed || this.conn !== conn) return;
      this.clearConnectTimeout();
      this.handleUnexpectedConnDrop();
    });

    conn.on('error', () => {
      if (this.destroyed || this.conn !== conn) return;
      this.clearConnectTimeout();
      this.handleUnexpectedConnDrop();
    });
  }

  sendAction(payload: GameActionPayload) {
    if (this.conn?.open) {
      this.conn.send({ kind: 'game_action', payload } satisfies P2PMessage);
    }
  }

  sendLeaderboardSync(store: LeaderboardStore) {
    if (this.conn?.open) {
      this.conn.send({ kind: 'leaderboard_sync', store } satisfies P2PMessage);
    }
  }

  sendGameOver(winner: string, loser: string, match?: MatchRecord) {
    if (this.conn?.open) {
      this.conn.send({
        kind: 'game_over',
        winner,
        loser,
        senderLost: true,
        match,
      } satisfies P2PMessage);
    }
  }

  updateCallbacks(callbacks: Partial<P2PCallbacks>) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  disconnect() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.detachLifecycleListeners();
    this.clearConnectTimeout();
    this.clearReconnectTimer();
    this.clearDisconnectGrace();
    try {
      if (this.conn?.open) {
        this.conn.send({ kind: 'leave' } satisfies P2PMessage);
      }
    } catch {
      // ignore send failure during teardown
    }
    try {
      this.conn?.close();
    } catch {
      // ignore
    }
    this.teardownPeerOnly();
    this.conn = null;
  }
}
