// PeerJS (WebRTC P2P) networking client for serverless 1v1 Tetris multiplayer
import type { TetrisEngine } from './engine';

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
  connect(id: string, options?: { reliable?: boolean }): PeerDataConnection;
  destroy(): void;
  on(event: 'open', cb: (id: string) => void): void;
  on(event: 'connection', cb: (conn: PeerDataConnection) => void): void;
  on(event: 'error', cb: (err: { type?: string; message?: string }) => void): void;
  on(event: 'disconnected', cb: () => void): void;
}

interface PeerConstructor {
  new (id?: string): PeerInstance;
}

declare global {
  interface Window {
    Peer?: PeerConstructor;
  }
}

export type SyncedEngineState = Pick<
  TetrisEngine,
  | 'grid'
  | 'currentPiece'
  | 'holdPiece'
  | 'nextQueue'
  | 'score'
  | 'linesCleared'
  | 'combo'
  | 'isGameOver'
  | 'b2b'
  | 'garbageQueue'
>;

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

export type GameActionPayload = SyncPayload | AttackPayload | RestartPayload;

type P2PMessage =
  | { kind: 'hello'; name: string }
  | { kind: 'game_start'; room: string; opponentName: string }
  | { kind: 'room_full' }
  | { kind: 'game_action'; payload: GameActionPayload }
  | { kind: 'game_over'; winner: string; loser: string }
  | { kind: 'leave' };

export interface P2PCallbacks {
  onRoomCreated?: (code: string) => void;
  onGameStart: (room: string, opponentName: string) => void;
  onOpponentAction: (payload: GameActionPayload) => void;
  onGameOver: (data: { winner: string; loser: string }) => void;
  onOpponentDisconnected: () => void;
  onError: (message: string) => void;
}

const PEER_PREFIX = 'ppodoru-tetris-1v1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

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
  private connectTimeout: number | null = null;

  constructor(callbacks: P2PCallbacks) {
    this.callbacks = callbacks;
  }

  private clearConnectTimeout() {
    if (this.connectTimeout !== null) {
      window.clearTimeout(this.connectTimeout);
      this.connectTimeout = null;
    }
  }

  createRoom(playerName: string) {
    if (!window.Peer) {
      this.callbacks.onError('P2P module failed to load. Check your internet connection.');
      return;
    }

    const code = generateRoomCode(6);
    const peer = new window.Peer(PEER_PREFIX + code);
    this.peer = peer;

    peer.on('open', () => {
      if (this.destroyed) return;
      this.callbacks.onRoomCreated?.(code);
    });

    peer.on('connection', (incoming) => {
      if (this.destroyed) {
        incoming.close();
        return;
      }
      if (this.conn && this.conn.open) {
        incoming.on('open', () => {
          incoming.send({ kind: 'room_full' } satisfies P2PMessage);
          setTimeout(() => incoming.close(), 100);
        });
        return;
      }

      this.conn = incoming;
      this.bindConnection(incoming, true, code, playerName);
    });

    peer.on('error', (err) => {
      if (this.destroyed) return;
      if (err.type === 'unavailable-id') {
        this.disconnect();
        this.destroyed = false;
        this.createRoom(playerName);
        return;
      }
      this.callbacks.onError(`Connection error: ${err.type || 'unknown'}`);
    });
  }

  joinRoom(rawCode: string, playerName: string) {
    if (!window.Peer) {
      this.callbacks.onError('P2P module failed to load. Check your internet connection.');
      return;
    }

    const code = rawCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,8}$/.test(code)) {
      this.callbacks.onError('Please enter a valid room code.');
      return;
    }

    const peer = new window.Peer();
    this.peer = peer;

    this.connectTimeout = window.setTimeout(() => {
      if (!this.conn?.open && !this.destroyed) {
        this.callbacks.onError('Room not found or connection timed out.');
        this.disconnect();
      }
    }, 12000);

    peer.on('open', () => {
      if (this.destroyed) return;
      const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
      this.conn = conn;
      this.bindConnection(conn, false, code, playerName);
    });

    peer.on('error', (err) => {
      if (this.destroyed) return;
      this.clearConnectTimeout();
      if (err.type === 'peer-unavailable') {
        this.callbacks.onError('Room not found. Check the room code.');
      } else {
        this.callbacks.onError(`Connection error: ${err.type || 'unknown'}`);
      }
    });
  }

  private bindConnection(
    conn: PeerDataConnection,
    isHost: boolean,
    roomCode: string,
    playerName: string
  ) {
    conn.on('open', () => {
      if (this.destroyed) return;
      if (!isHost) {
        this.clearConnectTimeout();
        conn.send({ kind: 'hello', name: playerName || 'Player 2' } satisfies P2PMessage);
      }
    });

    conn.on('data', (raw) => {
      if (this.destroyed || !isP2PMessage(raw)) return;

      switch (raw.kind) {
        case 'hello':
          if (isHost) {
            const guestName = (raw.name || 'Player 2').slice(0, 16);
            conn.send({
              kind: 'game_start',
              room: roomCode,
              opponentName: playerName || 'Player 1',
            } satisfies P2PMessage);
            this.callbacks.onGameStart(roomCode, guestName);
          }
          break;
        case 'game_start':
          if (!isHost) {
            this.clearConnectTimeout();
            this.callbacks.onGameStart(raw.room || roomCode, (raw.opponentName || 'Player 1').slice(0, 16));
          }
          break;
        case 'room_full':
          this.clearConnectTimeout();
          this.callbacks.onError('Room is already full.');
          this.disconnect();
          break;
        case 'game_action':
          this.callbacks.onOpponentAction(raw.payload);
          break;
        case 'game_over':
          this.callbacks.onGameOver({ winner: raw.winner, loser: raw.loser });
          break;
        case 'leave':
          this.callbacks.onOpponentDisconnected();
          break;
      }
    });

    conn.on('close', () => {
      if (this.destroyed) return;
      this.clearConnectTimeout();
      this.callbacks.onOpponentDisconnected();
    });

    conn.on('error', () => {
      if (this.destroyed) return;
      this.clearConnectTimeout();
      this.callbacks.onOpponentDisconnected();
    });
  }

  sendAction(payload: GameActionPayload) {
    if (this.conn?.open) {
      this.conn.send({ kind: 'game_action', payload } satisfies P2PMessage);
    }
  }

  sendGameOver(winner: string, loser: string) {
    if (this.conn?.open) {
      this.conn.send({ kind: 'game_over', winner, loser } satisfies P2PMessage);
    }
  }

  updateCallbacks(callbacks: Partial<P2PCallbacks>) {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  disconnect() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.clearConnectTimeout();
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
    try {
      this.peer?.destroy();
    } catch {
      // ignore
    }
    this.conn = null;
    this.peer = null;
  }
}
