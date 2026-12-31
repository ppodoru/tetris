import React, { useState } from 'react';
import {
  AI_DIFFICULTIES,
  TSPIN_FREE_RULES,
  TSPIN_RUSH_MODES,
  type AIDifficulty,
  type TSpinFreeRule,
  type TSpinRushDifficulty,
} from '../constants';
import { computeBattleRankings, type LeaderboardStore } from '../leaderboard';
import { TUTORIAL_STEPS } from '../tutorial';
import { formatTime, type ActiveRoomSession } from '../storage';
import LeaderboardPanel from './LeaderboardPanel';
import AttractDemo from './AttractDemo';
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
  tspinRushDiff: TSpinRushDifficulty;
  onSelectTSpinRushDiff: (diff: TSpinRushDifficulty) => void;
  tspinFreeRule: TSpinFreeRule;
  onSelectTSpinFreeRule: (rule: TSpinFreeRule) => void;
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
  animatedBg: boolean;
  onRejoinSavedRoom: () => void;
  onDismissSavedRoom: () => void;
  onStartAI: () => void;
  onStartSprint: () => void;
  onStartMarathon: () => void;
  onStartTSpinRush: () => void;
  onStartTSpinFree: () => void;
  onStartTutorial: () => void;
  onStartTSpinDojo: () => void;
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

// Custom stylized 3D neon tetromino emblem SVG for the game title
const BrandEmblem: React.FC = () => (
  <svg
    className="brand-emblem-svg"
    viewBox="0 0 44 44"
    width="40"
    height="40"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="blkCyan" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#5efcff" />
        <stop offset="100%" stopColor="#00a8e8" />
      </linearGradient>
      <linearGradient id="blkPurple" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#e28aff" />
        <stop offset="100%" stopColor="#9929ea" />
      </linearGradient>
      <linearGradient id="blkPink" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ff7597" />
        <stop offset="100%" stopColor="#ff1e56" />
      </linearGradient>
      <linearGradient id="blkGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fff07c" />
        <stop offset="100%" stopColor="#ff9f00" />
      </linearGradient>
    </defs>
    {/* Stylized T + accent tetromino cluster */}
    <rect x="16" y="4" width="12" height="12" rx="2.5" fill="url(#blkCyan)" />
    <rect x="4" y="18" width="12" height="12" rx="2.5" fill="url(#blkPurple)" />
    <rect x="16" y="18" width="12" height="12" rx="2.5" fill="url(#blkPink)" />
    <rect x="28" y="18" width="12" height="12" rx="2.5" fill="url(#blkPurple)" />
    <rect x="16" y="32" width="12" height="8" rx="2" fill="url(#blkGold)" opacity="0.92" />
  </svg>
);

const StartMenu: React.FC<StartMenuProps> = ({
  playerName,
  onPlayerNameChange,
  aiDifficulty,
  onSelectDifficulty,
  tspinRushDiff,
  onSelectTSpinRushDiff,
  tspinFreeRule,
  onSelectTSpinFreeRule,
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
  animatedBg,
  onRejoinSavedRoom,
  onDismissSavedRoom,
  onStartAI,
  onStartSprint,
  onStartMarathon,
  onStartTSpinRush,
  onStartTSpinFree,
  onStartTutorial,
  onStartTSpinDojo,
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
  const myElo = myBattle ? myBattle.rating : 1000;
  const avatarInitial = (trimmedName || 'P').slice(0, 1).toUpperCase();
  const totalTutorials = TUTORIAL_STEPS.length;
  const tutPct = Math.round((completedTutorialCount / totalTutorials) * 100);
  const myTspinRushBest =
    tspinRushDiff === 'intermediate'
      ? mySolo?.bestTspinRushMidSec
      : tspinRushDiff === 'advanced'
        ? mySolo?.bestTspinRushAdvSec
        : mySolo?.bestTspinRushSec;
  const myTspinFreeBest =
    tspinFreeRule === 'points20'
      ? mySolo?.bestTspinPtsSec
      : tspinFreeRule === 'attack40'
        ? mySolo?.bestTspinAtkSec
        : mySolo?.bestTspinFreeSec;

  return (
    <div className="home-screen">
      {/* LIVE HOLOGRAPHIC AI DEMO RUNNING BEHIND HOME SCREEN */}
      <AttractDemo enabled={animatedBg} />

      {/* ARCADE LAUNCHER TOP BAR */}
      <div className="home-topbar">
        <button
          type="button"
          className="home-brand-wrap home-brand-btn"
          onClick={() => window.location.reload()}
          title="앱 새로고침 (최신 버전 불러오기)"
          aria-label="NEON TETRIS 새로고침"
        >
          <BrandEmblem />
          <div className="home-brand">
            <h1 className="home-title">
              NEON <span>TETRIS</span>
            </h1>
            <span className="home-tagline">SRS+ · 7-BAG · LIVE BATTLE EDITION</span>
          </div>
        </button>

        <div className="home-profile-controls">
          <div className="player-card-pill">
            <div className="player-avatar">{avatarInitial}</div>
            <div className="player-card-fields">
              <input
                id="player-name-input"
                type="text"
                placeholder="닉네임"
                value={playerName}
                onChange={(e) => onPlayerNameChange(e.target.value)}
                maxLength={12}
                className="name-input"
                aria-label="플레이어 닉네임"
              />
              <span className="player-elo-sub">{myElo} ELO</span>
            </div>
          </div>

          <button
            type="button"
            className="btn-icon-pill"
            onClick={onOpenSettings}
            title="설정"
            aria-label="설정"
          >
            <IconSettings size={17} />
            <span className="btn-text-desktop">설정</span>
          </button>
        </div>
      </div>

      {/* REJOIN PREVIOUS ROOM BANNER */}
      {lobbyView === 'none' && savedRoomSession && (
        <div className="rejoin-room-banner">
          <div className="rejoin-info">
            <IconRefresh size={16} className="rejoin-icon" />
            <div>
              <strong>이전 방 ({savedRoomSession.roomCode})에 다시 접속할 수 있어요</strong>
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

      {/* MOBILE SEGMENTED NAVIGATION */}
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
            {/* LEFT COLUMN: ARCADE MODE BANNERS */}
            <div className="menu-primary-col">
              {/* 1. HERO BANNER: VS AI BATTLE */}
              <div className="arcade-banner hero-ai">
                <div className="banner-watermark" aria-hidden="true">
                  <IconBot size={112} />
                </div>
                <div className="banner-top">
                  <div className="banner-label-group">
                    <span className="banner-kicker cyan">SINGLE BATTLE</span>
                    <h3>VS AI 아레나</h3>
                    <p>{AI_DIFFICULTIES[aiDifficulty].description}</p>
                  </div>
                  <button type="button" className="btn-hero-play" onClick={onStartAI}>
                    <IconPlay size={18} />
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

              {/* 2. ONLINE 1v1 BANNER */}
              <div className="arcade-banner online-pvp">
                <div className="banner-watermark" aria-hidden="true">
                  <IconGlobe size={96} />
                </div>
                <div className="banner-top compact">
                  <div className="banner-label-group">
                    <div className="banner-kicker-row">
                      <span className="banner-kicker green">MULTIPLAYER</span>
                      <span className="live-dot-pill">
                        {networkBackend === 'p2p' ? 'P2P · 자동 리더보드 병합' : 'LOCAL SERVER'}
                      </span>
                    </div>
                    <h3>온라인 1v1 대전</h3>
                  </div>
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

              {/* 3. SOLO ARCADE 2×2 BANNERS (40L / MARATHON / T-SPIN RUSH / T-SPIN FREE) */}
              <div className="mode-grid-2">
                <button type="button" className="arcade-tile sprint" onClick={onStartSprint}>
                  <div className="tile-watermark" aria-hidden="true">
                    <IconBolt size={68} />
                  </div>
                  <span className="banner-kicker cyan">TIME ATTACK</span>
                  <strong>40L 스프린트</strong>
                  <div className="tile-record">
                    {mySolo?.bestSprintSec != null ? (
                      <>
                        <span>BEST</span>
                        <em>{formatTime(mySolo.bestSprintSec)}</em>
                      </>
                    ) : (
                      <span>40줄 최단 시간</span>
                    )}
                  </div>
                </button>

                <button type="button" className="arcade-tile marathon" onClick={onStartMarathon}>
                  <div className="tile-watermark" aria-hidden="true">
                    <IconInfinity size={68} />
                  </div>
                  <span className="banner-kicker purple">ENDLESS</span>
                  <strong>마라톤</strong>
                  <div className="tile-record">
                    {mySolo && mySolo.bestMarathonScore > 0 ? (
                      <>
                        <span>BEST</span>
                        <em>{mySolo.bestMarathonScore.toLocaleString()}</em>
                      </>
                    ) : (
                      <span>무한 스코어 어택</span>
                    )}
                  </div>
                </button>

                <div
                  role="button"
                  tabIndex={0}
                  className="arcade-tile tspin-rush"
                  onClick={onStartTSpinRush}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onStartTSpinRush();
                    }
                  }}
                >
                  <div className="tile-watermark" aria-hidden="true">
                    <IconSwords size={66} />
                  </div>
                  <span className="banner-kicker pink">PUZZLE RUSH</span>
                  <strong>T-Spin 러시</strong>
                  <div className="tile-record">
                    {myTspinRushBest != null ? (
                      <>
                        <span>BEST</span>
                        <em>{formatTime(myTspinRushBest)}</em>
                      </>
                    ) : (
                      <span>{TSPIN_RUSH_MODES[tspinRushDiff].summary}</span>
                    )}
                  </div>
                  <div className="tile-rule-pills rush" onClick={(e) => e.stopPropagation()}>
                    {(['beginner', 'intermediate', 'advanced'] as TSpinRushDifficulty[]).map(
                      (d) => (
                        <button
                          key={d}
                          type="button"
                          className={`tile-rule-pill ${tspinRushDiff === d ? 'active' : ''}`}
                          onClick={() => onSelectTSpinRushDiff(d)}
                        >
                          {TSPIN_RUSH_MODES[d].shortLabel}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  className="arcade-tile tspin-free"
                  onClick={onStartTSpinFree}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onStartTSpinFree();
                    }
                  }}
                >
                  <div className="tile-watermark" aria-hidden="true">
                    <IconTrophy size={66} />
                  </div>
                  <span className="banner-kicker gold">FREE BUILD</span>
                  <strong>T-Spin 챌린지</strong>
                  <div className="tile-record">
                    {myTspinFreeBest != null ? (
                      <>
                        <span>BEST</span>
                        <em>{formatTime(myTspinFreeBest)}</em>
                      </>
                    ) : (
                      <span>{TSPIN_FREE_RULES[tspinFreeRule].summary}</span>
                    )}
                  </div>
                  <div className="tile-rule-pills" onClick={(e) => e.stopPropagation()}>
                    {(['count10', 'points20', 'attack40'] as TSpinFreeRule[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        className={`tile-rule-pill ${tspinFreeRule === r ? 'active' : ''}`}
                        onClick={() => onSelectTSpinFreeRule(r)}
                      >
                        {TSPIN_FREE_RULES[r].shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 4. SLEEK BOTTOM DOCK: TRAINING DOJO + T-SPIN DRILL + ATTACK GUIDE + CAREER STATS */}
              <div className="home-bottom-dock">
                <div className="dock-actions">
                  <button type="button" className="dock-btn tutorial" onClick={onStartTutorial}>
                    <IconBook size={16} />
                    <div className="dock-btn-copy">
                      <strong>
                        트레이닝 도장
                        {completedTutorialCount < totalTutorials && (
                          <span className="new-pill">입문·고급</span>
                        )}
                      </strong>
                      <small>
                        입문·T-Spin·TST·무한연습 ({completedTutorialCount}/{totalTutorials} · {tutPct}%)
                      </small>
                    </div>
                  </button>

                  <button type="button" className="dock-btn tspin" onClick={onStartTSpinDojo}>
                    <IconBolt size={15} />
                    <span>T-Spin</span>
                  </button>

                  <button type="button" className="dock-btn guide" onClick={onOpenAttackGuide}>
                    <IconSwords size={15} />
                    <span>공격표</span>
                  </button>
                </div>

                <div className="my-career-strip">
                  <div className="career-stat">
                    <span>ELO</span>
                    <strong>{myElo}</strong>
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
            </div>

            {/* RIGHT COLUMN: UNIFIED MULTI-MODE LEADERBOARD */}
            <div className="menu-side-col">
              <LeaderboardPanel
                store={leaderboardStore}
                playerName={trimmedName}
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
