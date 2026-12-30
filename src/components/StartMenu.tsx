import React, { useState } from 'react';
import {
  AI_DIFFICULTIES,
  type AIDifficulty,
} from '../constants';
import { formatTime, type LeaderboardEntry, type SoloRecords } from '../storage';

interface StartMenuProps {
  playerName: string;
  onPlayerNameChange: (name: string) => void;
  aiDifficulty: AIDifficulty;
  onSelectDifficulty: (diff: AIDifficulty) => void;
  lobbyView: 'none' | 'create' | 'join';
  networkBackend: 'socket' | 'p2p';
  roomCode: string;
  roomCodeInput: string;
  onRoomCodeInputChange: (val: string) => void;
  availableRooms: Array<{ code: string; hostName: string }>;
  remoteError: string;
  isConnecting: boolean;
  copiedCode: boolean;
  copiedLink: boolean;
  leaderboardData: LeaderboardEntry[];
  soloRecords: SoloRecords;
  onStartAI: () => void;
  onStartSprint: () => void;
  onStartMarathon: () => void;
  onCreateRoom: () => void;
  onOpenJoin: () => void;
  onJoinRoomCode: (code: string) => void;
  onJoinSocketRoom: (code: string) => void;
  onCopyCode: () => void;
  onCopyInviteLink: () => void;
  onBackFromLobby: () => void;
  onOpenSettings: () => void;
  onResetLeaderboard: () => void;
}

const StartMenu: React.FC<StartMenuProps> = ({
  playerName,
  onPlayerNameChange,
  aiDifficulty,
  onSelectDifficulty,
  lobbyView,
  networkBackend,
  roomCode,
  roomCodeInput,
  onRoomCodeInputChange,
  availableRooms,
  remoteError,
  isConnecting,
  copiedCode,
  copiedLink,
  leaderboardData,
  soloRecords,
  onStartAI,
  onStartSprint,
  onStartMarathon,
  onCreateRoom,
  onOpenJoin,
  onJoinRoomCode,
  onJoinSocketRoom,
  onCopyCode,
  onCopyInviteLink,
  onBackFromLobby,
  onOpenSettings,
  onResetLeaderboard,
}) => {
  const [mobileTab, setMobileTab] = useState<'play' | 'rank'>('play');

  return (
    <div className="start-screen-overlay">
      <div className="start-screen-modal">
        <div className="brand-header">
          <div className="brand-badge">SRS+ · 7-BAG · BATTLE EDITION</div>
          <h1 className="title">
            NEON <span>TETRIS</span>
          </h1>
          <p className="subtitle">Modern 1v1 Battle &amp; Solo Arcade</p>
        </div>

        {lobbyView === 'none' && (
          <>
            <div className="mobile-menu-tabs">
              <button
                type="button"
                className={`mobile-tab-btn ${mobileTab === 'play' ? 'active' : ''}`}
                onClick={() => setMobileTab('play')}
              >
                🎮 플레이
              </button>
              <button
                type="button"
                className={`mobile-tab-btn ${mobileTab === 'rank' ? 'active' : ''}`}
                onClick={() => setMobileTab('rank')}
              >
                🏆 리더보드
              </button>
            </div>

            <div className={`menu-layout mobile-tab-${mobileTab}`}>
            {/* LEFT COLUMN: PLAYER & MODES */}
            <div className="menu-primary-col">
              <div className="profile-bar">
                <label htmlFor="player-name-input">PLAYER</label>
                <input
                  id="player-name-input"
                  type="text"
                  placeholder="Enter your name"
                  value={playerName}
                  onChange={(e) => onPlayerNameChange(e.target.value)}
                  maxLength={12}
                  className="name-input"
                />
                <button
                  type="button"
                  className="btn-icon-pill"
                  onClick={onOpenSettings}
                  title="Settings"
                >
                  ⚙️ 설정
                </button>
              </div>

              {/* VS AI SECTION */}
              <div className="mode-card featured">
                <div className="mode-card-head">
                  <div>
                    <h3>🤖 VS AI 배틀</h3>
                    <p>{AI_DIFFICULTIES[aiDifficulty].description}</p>
                  </div>
                  <button type="button" className="btn-primary lg" onClick={onStartAI}>
                    PLAY
                  </button>
                </div>
                <div className="difficulty-pills">
                  {(Object.keys(AI_DIFFICULTIES) as AIDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      className={`diff-pill ${aiDifficulty === diff ? 'active' : ''}`}
                      onClick={() => onSelectDifficulty(diff)}
                    >
                      {AI_DIFFICULTIES[diff].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* SOLO MODES */}
              <div className="mode-grid-2">
                <button type="button" className="mode-tile sprint" onClick={onStartSprint}>
                  <span className="tile-tag">SOLO</span>
                  <strong>⚡ 40L 스프린트</strong>
                  <small>
                    {soloRecords.bestSprintSec !== null
                      ? `최고 기록 ${formatTime(soloRecords.bestSprintSec)}`
                      : '40라인 최단 시간 도전'}
                  </small>
                </button>

                <button type="button" className="mode-tile marathon" onClick={onStartMarathon}>
                  <span className="tile-tag">SOLO</span>
                  <strong>♾️ 마라톤</strong>
                  <small>
                    {soloRecords.bestMarathonScore > 0
                      ? `최고 ${soloRecords.bestMarathonScore.toLocaleString()}점`
                      : '레벨 가속 무한 스코어 어택'}
                  </small>
                </button>
              </div>

              {/* ONLINE 1v1 */}
              <div className="mode-card online">
                <div className="online-head">
                  <h3>🌐 온라인 1v1 대전</h3>
                  <span className="network-pill">
                    {networkBackend === 'p2p' ? 'P2P Room Code' : 'Local Server'}
                  </span>
                </div>
                <div className="online-btn-row">
                  <button type="button" className="btn-accent blue" onClick={onCreateRoom}>
                    방 만들기
                  </button>
                  <button type="button" className="btn-accent green" onClick={onOpenJoin}>
                    방 참가하기
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: LEADERBOARD */}
            <div className="menu-side-col">
              <div className="leaderboard-card">
                <div className="leaderboard-head">
                  <h3>🏆 Leaderboard</h3>
                  {leaderboardData.length > 0 && (
                    <button type="button" className="btn-mini-ghost" onClick={onResetLeaderboard}>
                      Reset
                    </button>
                  )}
                </div>

                {leaderboardData.length === 0 ? (
                  <div className="empty-state">
                    <p>아직 1v1 전적이 없습니다</p>
                    <small>온라인 대전을 완료하면 승/패가 기록됩니다</small>
                  </div>
                ) : (
                  <table className="leaderboard-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Player</th>
                        <th>W</th>
                        <th>L</th>
                        <th>%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const myIdx = leaderboardData.findIndex((e) => e.name === playerName);
                        const top5 = leaderboardData.slice(0, 5);
                        const displayEntries = top5.map((entry, idx) => ({ entry, rank: idx + 1 }));
                        let showEllipsis = false;

                        if (myIdx >= 5) {
                          if (myIdx > 5) showEllipsis = true;
                          displayEntries.push({ entry: leaderboardData[myIdx], rank: myIdx + 1 });
                        }

                        return displayEntries.map(({ entry, rank }, i) => {
                          const total = entry.wins + entry.losses;
                          const winRate = total > 0 ? Math.round((entry.wins / total) * 100) : 0;
                          const isMe = entry.name === playerName;
                          const needsEllipsis = showEllipsis && i === displayEntries.length - 1;

                          return (
                            <React.Fragment key={entry.name}>
                              {needsEllipsis && (
                                <tr>
                                  <td colSpan={5} className="ellipsis-row">
                                    •••
                                  </td>
                                </tr>
                              )}
                              <tr className={isMe ? 'is-me' : ''}>
                                <td className={rank <= 3 ? 'top-rank' : ''}>{rank}</td>
                                <td className="player-col">{entry.name}</td>
                                <td className="win-col">{entry.wins}</td>
                                <td className="loss-col">{entry.losses}</td>
                                <td className="rate-col">{winRate}%</td>
                              </tr>
                            </React.Fragment>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
          </>
        )}

        {/* CREATE ROOM LOBBY */}
        {lobbyView === 'create' && (
          <div className="lobby-panel">
            <h3>방 생성됨 · 상대방 대기 중</h3>
            {remoteError ? (
              <p className="error-text">{remoteError}</p>
            ) : (
              <p className="status-text">
                {isConnecting ? '방 코드를 발급하는 중...' : '상대방이 입장하면 게임이 자동으로 시작됩니다'}
              </p>
            )}

            {roomCode && (
              <div className="room-code-card">
                <span className="room-code-label">ROOM CODE</span>
                <div className="room-code-value">{roomCode}</div>
                <div className="room-code-actions">
                  <button type="button" className="btn-accent blue" onClick={onCopyCode}>
                    {copiedCode ? '✓ 코드 복사됨' : '코드 복사'}
                  </button>
                  <button type="button" className="btn-ghost" onClick={onCopyInviteLink}>
                    {copiedLink ? '✓ 초대 링크 복사됨' : '🔗 초대 링크 복사'}
                  </button>
                </div>
              </div>
            )}

            <button type="button" className="btn-ghost" onClick={onBackFromLobby}>
              ← 메뉴로 돌아가기
            </button>
          </div>
        )}

        {/* JOIN ROOM LOBBY */}
        {lobbyView === 'join' && (
          <div className="lobby-panel">
            <h3>{networkBackend === 'p2p' ? '방 코드 입력' : '참가 가능한 방 목록'}</h3>
            {remoteError && <p className="error-text">{remoteError}</p>}

            {networkBackend === 'p2p' ? (
              <form
                className="join-code-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const code = roomCodeInput.trim().toUpperCase();
                  if (code && !isConnecting) onJoinRoomCode(code);
                }}
              >
                <input
                  type="text"
                  placeholder="ROOM CODE"
                  value={roomCodeInput}
                  onChange={(e) => onRoomCodeInputChange(e.target.value.toUpperCase())}
                  maxLength={8}
                  autoFocus
                  className="code-input"
                />
                <button
                  type="submit"
                  className="btn-accent green"
                  disabled={isConnecting || !roomCodeInput.trim()}
                >
                  {isConnecting ? '연결 중...' : '입장'}
                </button>
              </form>
            ) : (
              <div className="room-list-box">
                {availableRooms.length === 0 ? (
                  <p className="empty-room-text">현재 대기 중인 방이 없습니다</p>
                ) : (
                  availableRooms.map((room) => (
                    <button
                      key={room.code}
                      type="button"
                      className="room-list-item"
                      onClick={() => onJoinSocketRoom(room.code)}
                    >
                      <span className="room-host">{room.hostName}</span>
                      <span className="room-join-tag">{room.code} · JOIN ▶</span>
                    </button>
                  ))
                )}
              </div>
            )}

            <button type="button" className="btn-ghost" onClick={onBackFromLobby}>
              ← 메뉴로 돌아가기
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default StartMenu;
