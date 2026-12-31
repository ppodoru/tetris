import { Server } from "socket.io";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LEADERBOARD_FILE = path.join(__dirname, 'leaderboard.json');

const PORT = 3001;
const io = new Server(PORT, {
  cors: {
    origin: "*",
  }
});

const DIFFICULTY_RANK = { easy: 1, normal: 2, hard: 3, master: 4 };
const MAX_MATCHES = 400;

// Track rooms: roomCode -> { players: [{ id, name }], started: bool }
const rooms = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function getAvailableRooms() {
  const list = [];
  for (const [code, data] of rooms) {
    if (!data.started && data.players.length === 1) {
      list.push({ code, hostName: data.players[0].name });
    }
  }
  return list;
}

function broadcastRoomList() {
  io.emit('room_list', getAvailableRooms());
}

// --- Unified v2 Leaderboard Store (auto-migrates v1 format) ---
function createEmptyStore() {
  return { version: 2, matches: {}, solo: {}, legacyBattle: {} };
}

function normalizeStore(raw) {
  const store = createEmptyStore();
  if (!raw || typeof raw !== 'object') return store;

  if (raw.version === 2) {
    if (raw.matches && typeof raw.matches === 'object') {
      store.matches = { ...raw.matches };
    }
    if (raw.solo && typeof raw.solo === 'object') {
      store.solo = { ...raw.solo };
    }
    if (raw.legacyBattle && typeof raw.legacyBattle === 'object') {
      store.legacyBattle = { ...raw.legacyBattle };
    }
    return store;
  }

  // Migrate v1 { playerName: { wins, losses } }
  for (const [name, stats] of Object.entries(raw)) {
    if (stats && typeof stats === 'object') {
      store.legacyBattle[name] = {
        wins: Math.max(0, Number(stats.wins) || 0),
        losses: Math.max(0, Number(stats.losses) || 0),
      };
    }
  }
  return store;
}

function mergeStores(baseRaw, incRaw) {
  const base = normalizeStore(baseRaw);
  const inc = normalizeStore(incRaw);

  const merged = {
    version: 2,
    matches: { ...base.matches },
    solo: { ...base.solo },
    legacyBattle: { ...base.legacyBattle },
  };

  for (const [id, m] of Object.entries(inc.matches)) {
    if (!merged.matches[id] && m && m.winner && m.loser) {
      merged.matches[id] = m;
    }
  }

  // Prune to latest MAX_MATCHES
  const matchEntries = Object.entries(merged.matches);
  if (matchEntries.length > MAX_MATCHES) {
    matchEntries.sort((a, b) => (b[1].timestamp || 0) - (a[1].timestamp || 0));
    merged.matches = Object.fromEntries(matchEntries.slice(0, MAX_MATCHES));
  }

  for (const [name, s] of Object.entries(inc.solo)) {
    if (!s || typeof s !== 'object') continue;
    const cur = merged.solo[name];
    if (!cur) {
      merged.solo[name] = { ...s, name };
      continue;
    }
    const next = { ...cur };
    if (typeof s.bestSprintSec === 'number' && s.bestSprintSec > 0) {
      if (cur.bestSprintSec == null || s.bestSprintSec < cur.bestSprintSec) {
        next.bestSprintSec = s.bestSprintSec;
        next.sprintPps = s.sprintPps || 0;
        next.sprintAt = s.sprintAt || Date.now();
      }
    }
    if ((s.bestMarathonScore || 0) > (cur.bestMarathonScore || 0)) {
      next.bestMarathonScore = s.bestMarathonScore;
      next.marathonLevel = s.marathonLevel || 1;
      next.marathonLines = s.marathonLines || 0;
      next.marathonAt = s.marathonAt || Date.now();
    }
    if ((s.aiWins || 0) > (cur.aiWins || 0)) {
      next.aiWins = s.aiWins;
    }
    if (
      s.aiBestDifficulty &&
      DIFFICULTY_RANK[s.aiBestDifficulty] > (DIFFICULTY_RANK[cur.aiBestDifficulty] || 0)
    ) {
      next.aiBestDifficulty = s.aiBestDifficulty;
      next.aiAt = s.aiAt || Date.now();
    }
    next.aiBestApm = Math.max(cur.aiBestApm || 0, s.aiBestApm || 0);
    next.aiBestScore = Math.max(cur.aiBestScore || 0, s.aiBestScore || 0);
    next.updatedAt = Math.max(cur.updatedAt || 0, s.updatedAt || 0);
    merged.solo[name] = next;
  }

  for (const [name, lb] of Object.entries(inc.legacyBattle)) {
    const cur = merged.legacyBattle[name];
    if (!cur) {
      merged.legacyBattle[name] = { ...lb };
    } else {
      merged.legacyBattle[name] = {
        wins: Math.max(cur.wins || 0, lb.wins || 0),
        losses: Math.max(cur.losses || 0, lb.losses || 0),
      };
    }
  }

  return merged;
}

function loadLeaderboard() {
  try {
    if (fs.existsSync(LEADERBOARD_FILE)) {
      return normalizeStore(JSON.parse(fs.readFileSync(LEADERBOARD_FILE, 'utf-8')));
    }
  } catch (e) {
    console.error('Failed to load leaderboard:', e);
  }
  return createEmptyStore();
}

function saveLeaderboard(data) {
  fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(data, null, 2));
}

let leaderboard = loadLeaderboard();
const resultRecordedRooms = new Set();

io.on("connection", (socket) => {
  console.log("Player connected:", socket.id);

  socket.on("create_room", ({ name }) => {
    let code = generateRoomCode();
    while (rooms.has(code)) {
      code = generateRoomCode();
    }

    rooms.set(code, {
      players: [{ id: socket.id, name: (name || 'Player 1').slice(0, 16) }],
      started: false
    });

    socket.join(code);
    socket.emit("room_created", { room: code });
    broadcastRoomList();
    console.log(`Room ${code} created by ${name} (${socket.id})`);
  });

  socket.on("join_room", ({ name, room }) => {
    const roomCode = String(room || '').trim().toUpperCase();
    const roomData = rooms.get(roomCode);

    if (!roomData) {
      socket.emit("join_error", { message: "방을 찾을 수 없습니다." });
      return;
    }

    if (roomData.players.length >= 2) {
      socket.emit("join_error", { message: "이미 인원이 가득 찬 방입니다." });
      return;
    }

    if (roomData.started) {
      socket.emit("join_error", { message: "이미 진행 중인 게임입니다." });
      return;
    }

    roomData.players.push({ id: socket.id, name: (name || 'Player 2').slice(0, 16) });
    socket.join(roomCode);

    const [host, guest] = roomData.players;

    io.to(host.id).emit("game_start", {
      room: roomCode,
      opponentName: guest.name
    });
    io.to(guest.id).emit("game_start", {
      room: roomCode,
      opponentName: host.name
    });

    roomData.started = true;
    resultRecordedRooms.delete(roomCode);
    broadcastRoomList();
    console.log(`Room ${roomCode}: ${guest.name} joined. Game starting!`);
  });

  socket.on("list_rooms", () => {
    socket.emit("room_list", getAvailableRooms());
  });

  socket.on("game_action", (data) => {
    if (data?.room) {
      if (data.type === 'restart') {
        resultRecordedRooms.delete(data.room);
      }
      socket.to(data.room).emit("opponent_action", data);
    }
  });

  // Bidirectional leaderboard merge between client and server
  socket.on("sync_leaderboard", (clientStore) => {
    leaderboard = loadLeaderboard();
    if (clientStore && typeof clientStore === 'object') {
      leaderboard = mergeStores(leaderboard, clientStore);
      saveLeaderboard(leaderboard);
    }
    io.emit("leaderboard_store", leaderboard);
  });

  socket.on("get_leaderboard", () => {
    leaderboard = loadLeaderboard();
    socket.emit("leaderboard_store", leaderboard);
  });

  socket.on("game_result", ({ winner, loser, room, reporterLost, match }) => {
    if (room) {
      if (resultRecordedRooms.has(room)) {
        return;
      }
      resultRecordedRooms.add(room);
    }

    leaderboard = loadLeaderboard();
    const record = match && match.id
      ? match
      : {
          id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          timestamp: Date.now(),
          winner: winner || 'Player',
          loser: loser || 'Opponent',
          winnerLines: 0,
          loserLines: 0,
          winnerApm: 0,
          loserApm: 0,
          durationSec: 0,
        };

    leaderboard = mergeStores(leaderboard, {
      version: 2,
      matches: { [record.id]: record },
      solo: {},
      legacyBattle: {},
    });
    saveLeaderboard(leaderboard);
    console.log(`Result: ${winner} beat ${loser} (room: ${room})`);

    if (room) {
      const roomData = rooms.get(room);
      let winnerSocketId = null;
      let loserSocketId = null;
      if (roomData) {
        const other = roomData.players.find((p) => p.id !== socket.id);
        if (reporterLost) {
          loserSocketId = socket.id;
          winnerSocketId = other?.id ?? null;
        } else {
          winnerSocketId = socket.id;
          loserSocketId = other?.id ?? null;
        }
      }
      io.to(room).emit("game_over", { winner, loser, winnerSocketId, loserSocketId, match: record });
    }
    io.emit("leaderboard_store", leaderboard);
  });

  socket.on("reset_leaderboard", () => {
    leaderboard = createEmptyStore();
    saveLeaderboard(leaderboard);
    resultRecordedRooms.clear();
    console.log("Leaderboard reset by:", socket.id);
    io.emit("leaderboard_store", leaderboard);
  });

  socket.on("disconnecting", () => {
    for (const room of socket.rooms) {
      if (room !== socket.id && rooms.has(room)) {
        socket.to(room).emit("opponent_disconnected");
        rooms.delete(room);
        broadcastRoomList();
        console.log(`Room ${room} closed (player disconnected)`);
      }
    }
  });

  socket.on("disconnect", () => {
    console.log("Player disconnected:", socket.id);
  });

  socket.on("leave_room", (room) => {
    socket.to(room).emit("opponent_disconnected");
    socket.leave(room);
    rooms.delete(room);
    broadcastRoomList();
    console.log(`Room ${room} closed (player left)`);
  });
});

console.log(`Socket.IO matchmaker server running on port ${PORT}`);
