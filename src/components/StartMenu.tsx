import React, { useState } from 'react';
import { AI_DIFFICULTIES, type AIDifficulty } from '../constants';
import { computeBattleRankings, type LeaderboardStore } from '../leaderboard';
import { TUTORIAL_STEPS } from '../tutorial';
import { formatTime, type ActiveRoomSession } from '../storage';
import LeaderboardPanel from './LeaderboardPanel';
import {
  IconBolt,
  IconBook,
  IconBot,
  IconClose,
  IconCopy,
  IconGamepad,
  IconGlobe,
  IconInfinity,
  IconLink,
  IconPlay,
  IconRefresh,
  IconSettings,
  IconSwords,
  IconTrophy,
} from './Icons';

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
  connectionStatusText?: string;
  isReconnecting?: boolean;
  isConnecting: boolean;
  copiedCode: boolean;
  copiedLink: boolean;
  leaderboardStore: LeaderboardStore;
  completedTutorialCount: number;
  savedRoomSession: ActiveRoomSession | null;
  onRejoinSavedRoom: () => void;
  onDismissSavedRoom: () => void;
  onStartAI: () => void;
  onStartSprint: () => void;
  onStartMarathon: () => void;
  onStartTutorial: () => void;
  onOpenAttackGuide: () => void;
  onCreateRoom: () => void;
  onOpenJoin: () => void;
  onJoinRoomCode: (code: string) => void;
  onJoinSocketRoom: (code: string) => void;
  onReclaimHostCode: (code: string) => void;
  onManualReconnect: () => void;
  onCopyCode: () => void;
  onCopyInviteLink: () => void;
  onBackFromLobby: () => void;
  onOpenSettings: () => void;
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
  connectionStatusText,
  isReconnecting,
  isConnecting,
  copiedCode,
  copiedLink,
  leaderboardStore,
  completedTutorialCount,
  savedRoomSession,
  onRejoinSavedRoom,
  onDismissSavedRoom,
  onStartAI,
  onStartSprint,
  onStartMarathon,
  onStartTutorial,
  onOpenAttackGuide,
  onCreateRoom,
  onOpenJoin,
  onJoinRoomCode,
  onJoinSocketRoom,
  onReclaimHostCode,
  onManualReconnect,
  onCopyCode,
  onCopyInviteLink,
  onBackFromLobby,
  onOpenSettings,
}) => {
  const [mobileTab, setMobileTab] = useState<'play' | 'rank'>('play');
  const [reclaimInput, setReclaimInput] = useState('');
  const trimmedName = playerName.trim();
  const mySolo = leaderboardStore.solo[trimmedName];
  const myBattle = computeBattleRankings(leaderboardStore).find((e) => e.name === trimmedName);
  const totalTutorials = TUTORIAL_STEPS.length;
  const tutPct = Math.round((completedTutorialCount / totalTutorials) * 100);

  return (
    <div className="home-screen">
      {/* FULL-SCREEN LAUNCHER TOP BAR */}
      <div className="home-topbar">
        <div className="home-brand">
          <h1 className="home-title">
            NEON <span>TETRIS</span>
          </h1>
          <span className="home-tagline">SRS+ · 7-BAG · BATTLE ARCADE</span>
        </div>

        <div className="home-profile-controls">
          <div className="profile-input-wrap">
            <label htmlFor="player-name-input">PLAYER</label>
            <input
              id="player-name-input"
              type="text"
              placeholder="닉네임"
              value={playerName}
              onChange={(e) => onPlayerNameChange(e.target.value)}
              maxLength={12}
              className="name-input"
            />
          </div>
          <button
            type="button"
            className="btn-icon-pill"
            onClick={onOpenSettings}
            title="설정"
            aria-label="설정"
          >
            <IconSettings size={16} />
            <span className="btn-text-desktop">설정</span>
          </button>
        </div>
      </div>

      {/* REJOIN PREVIOUS ROOM BANNER (if host/guest reloaded or app was killed in background) */}
      {lobbyView === 'none' && savedRoomSession && (
        <div className="rejoin-room-banner">
          <div className="rejoin-info">
            <IconRefresh size={16} className="rejoin-icon" />
            <div>
              <strong>
                이전 방 ({savedRoomSession.roomCode})에 다시 접속할 수 있어요
              </strong>
              <small>
                {savedRoomSession.role === 'host'
                  ? '같은 방 코드로 호스트 방을 다시 열어 상대방과 연결합니다'
                  : '이전에 참가했던 방으로 바로 재접속을 시도합니다'}
              </small>
            </div>
          </div>
          <div className="rejoin-actions">
            <button type="button" className="btn-accent blue sm" onClick={onRejoinSavedRoom}>
              다시 접속
            </button>
            <button
              type="button"
              className="icon-close-btn sm"
              onClick={onDismissSavedRoom}
              aria-label="배너 닫기"
            >
              <IconClose size={14} />
            </button>
          </div>
        </div>
      )}

      {/* MOBILE SEGMENTED NAVIGATION (Fixed position, zero layout shift) */}
      {lobbyView === 'none' && (
        <div className="mobile-menu-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'play'}
            className={`mobile-tab-btn ${mobileTab === 'play' ? 'active' : ''}`}
            onClick={() => setMobileTab('play')}
          >
            <IconGamepad size={15} />
            <span>플레이</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === 'rank'}
            className={`mobile-tab-btn ${mobileTab === 'rank' ? 'active' : ''}`}
            onClick={() => setMobileTab('rank')}
          >
            <IconTrophy size={15} />
            <span>리더보드</span>
          </button>
        </div>
      )}

      {/* MAIN CONTENT STAGE */}
      <div className="home-body">
        {lobbyView === 'none' && (
          <div className={`menu-layout mobile-tab-${mobileTab}`}>
            {/* LEFT COLUMN: GAME MODES */}
            <div className="menu-primary-col">
              {/* VS AI SECTION */}
              <div className="mode-card featured">
                <div className="mode-card-head">
                  <div className="mode-heading">
                    <div className="mode-icon-box cyan">
                      <IconBot size={20} />
                    </div>
                    <div>
                      <h3>VS AI 배틀</h3>
                      <p>{AI_DIFFICULTIES[aiDifficulty].description}</p>
                    </div>
                  </div>
                  <button type="button" className="btn-primary lg" onClick={onStartAI}>
                    <IconPlay size={15} />
                    <span>PLAY</span>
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
                  <div className="tile-head">
                    <span className="tile-tag">SOLO</span>
                    <IconBolt size={16} className="tile-icon cyan" />
                  </div>
                  <strong>40L 스프린트</strong>
                  <small>
                    {mySolo?.bestSprintSec != null
                      ? `내 최고 ${formatTime(mySolo.bestSprintSec)}`
                      : '40라인 최단 시간 도전'}
                  </small>
                </button>

                <button type="button" className="mode-tile marathon" onClick={onStartMarathon}>
                  <div className="tile-head">
                    <span className="tile-tag">SOLO</span>
                    <IconInfinity size={16} className="tile-icon purple" />
                  </div>
                  <strong>마라톤</strong>
                  <small>
                    {mySolo && mySolo.bestMarathonScore > 0
                      ? `내 최고 ${mySolo.bestMarathonScore.toLocaleString()}점`
                      : '레벨 가속 무한 스코어 어택'}
                  </small>
                </button>
              </div>

              {/* ONLINE 1v1 */}
              <div className="mode-card online">
                <div className="online-head">
                  <div className="mode-heading">
                    <div className="mode-icon-box green">
                      <IconGlobe size={18} />
                    </div>
                    <h3>온라인 1v1 대전</h3>
                  </div>
                  <span className="network-pill">
                    {networkBackend === 'p2p' ? 'P2P · 자동 병합' : 'Local Server'}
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

              {/* MASTER TUTORIAL & ATTACK GUIDE CARD */}
              <div className="mode-card tutorial-entry">
                <div className="mode-card-head">
                  <div className="mode-heading">
                    <div className="mode-icon-box gold">
                      <IconBook size={18} />
                    </div>
                    <div>
                      <div className="tut-card-title-row">
                        <h3>마스터 튜토리얼</h3>
                        {completedTutorialCount < totalTutorials && (
                          <span className="new-pill">추천</span>
                        )}
                      </div>
                      <p>기본 조작 · 가비지 상쇄 · T-Spin · B2B 실습 ({completedTutorialCount}/{totalTutorials})</p>
                    </div>
                  </div>
                </div>
                <div className="mini-progress-track">
                  <div className="mini-progress-fill gold" style={{ width: `${tutPct}%` }} />
                </div>
                <div className="online-btn-row">
                  <button type="button" className="btn-accent gold" onClick={onStartTutorial}>
                    <IconPlay size={14} />
                    <span>{completedTutorialCount > 0 ? '이어서 실습' : '튜토리얼 시작'}</span>
                  </button>
                  <button type="button" className="btn-ghost" onClick={onOpenAttackGuide}>
                    <IconSwords size={14} />
                    <span>1v1 공격표</span>
                  </button>
                </div>
              </div>

              {/* MY SUMMARY BAR (Fills bottom space cleanly on mobile & shows quick career stats) */}
              <div className="my-career-strip">
                <div className="career-stat">
                  <span>ELO</span>
                  <strong>{myBattle ? myBattle.rating : 1000}</strong>
                </div>
                <div className="career-stat">
                  <span>40L BEST</span>
                  <strong>
                    {mySolo?.bestSprintSec != null ? formatTime(mySolo.bestSprintSec) : '--:--'}
                  </strong>
                </div>
                <div className="career-stat">
                  <span>MARATHON</span>
                  <strong>
                    {mySolo && mySolo.bestMarathonScore > 0
                      ? mySolo.bestMarathonScore.toLocaleString()
                      : '0'}
                  </strong>
                </div>
                <div className="career-stat">
                  <span>AI MAX</span>
                  <strong>
                    {mySolo?.aiBestDifficulty
                      ? AI_DIFFICULTIES[mySolo.aiBestDifficulty].label.toUpperCase()
                      : '-'}
                  </strong>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: UNIFIED MULTI-MODE LEADERBOARD */}
            <div className="menu-side-col">
              <LeaderboardPanel
                store={leaderboardStore}
                playerName={playerName.trim()}
              />
            </div>
          </div>
        )}

        {/* CREATE ROOM LOBBY */}
        {lobbyView === 'create' && (
          <div className="lobby-stage">
            <div className="lobby-panel">
              <h3>방 생성됨 · 상대방 대기 중</h3>
              {remoteError ? (
                <p className="error-text">{remoteError}</p>
              ) : isReconnecting ? (
                <p className="reconnecting-text">
                  {connectionStatusText || '백그라운드 복귀 감지 · 같은 방 코드로 재연결 중...'}
                </p>
              ) : (
                <p className="status-text">
                  {isConnecting
                    ? '방 코드를 발급하는 중...'
                    : '다른 앱에 링크를 공유하고 돌아와도 방이 자동 복구됩니다'}
                </p>
              )}

              {roomCode && (
                <div className="room-code-card">
                  <span className="room-code-label">ROOM CODE</span>
                  <div className="room-code-value">{roomCode}</div>
                  <div className="room-code-actions">
                    <button type="button" className="btn-accent blue" onClick={onCopyCode}>
                      <IconCopy size={15} />
                      <span>{copiedCode ? '코드 복사됨' : '코드 복사'}</span>
                    </button>
                    <button type="button" className="btn-ghost" onClick={onCopyInviteLink}>
                      <IconLink size={15} />
                      <span>{copiedLink ? '초대 링크 복사됨' : '초대 링크 복사'}</span>
                    </button>
                  </div>
                </div>
              )}

              {networkBackend === 'p2p' && (
                <form
                  className="reclaim-host-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = reclaimInput.trim().toUpperCase();
                    if (/^[A-Z0-9]{4,8}$/.test(clean)) {
                      onReclaimHostCode(clean);
                      setReclaimInput('');
                    }
                  }}
                >
                  <input
                    type="text"
                    value={reclaimInput}
                    onChange={(e) => setReclaimInput(e.target.value.toUpperCase())}
                    placeholder="이전 방 코드 입력 (방장 복구)"
                    maxLength={8}
                    className="reclaim-code-input"
                  />
                  <button
                    type="submit"
                    className="btn-ghost sm"
                    disabled={!/^[A-Z0-9]{4,8}$/.test(reclaimInput.trim())}
                  >
                    이 코드로 열기
                  </button>
                </form>
              )}

              <div className="lobby-footer-actions">
                {(remoteError || isReconnecting || roomCode) && networkBackend === 'p2p' && (
                  <button type="button" className="btn-ghost" onClick={onManualReconnect}>
                    <IconRefresh size={15} />
                    <span>연결 새로고침</span>
                  </button>
                )}
                <button type="button" className="btn-ghost" onClick={onBackFromLobby}>
                  ← 메뉴로 돌아가기
                </button>
              </div>
            </div>
          </div>
        )}

        {/* JOIN ROOM LOBBY */}
        {lobbyView === 'join' && (
          <div className="lobby-stage">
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
                        <span className="room-join-tag">{room.code} · JOIN</span>
                      </button>
                    ))
                  )}
                </div>
              )}

              <button type="button" className="btn-ghost" onClick={onBackFromLobby}>
                ← 메뉴로 돌아가기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StartMenu;
