import React, { useMemo, useState } from 'react';
import { AI_DIFFICULTIES } from '../constants';
import {
  computeAIRankings,
  computeBattleRankings,
  computeMarathonRankings,
  computeSoloGrade,
  computeSprintRankings,
  computeTSpinFreeRankings,
  computeTSpinRushRankings,
  countTotalUniquePlayers,
  getRecentMatches,
  type GradeInfo,
  type LeaderboardStore,
} from '../leaderboard';
import { formatShortDate, formatTime } from '../storage';
import {
  IconBolt,
  IconBot,
  IconHistory,
  IconInfinity,
  IconSwords,
  IconSync,
  IconTrophy,
} from './Icons';

type LeaderboardTab = 'battle' | 'sprint' | 'tspin' | 'marathon' | 'ai' | 'history';

interface LeaderboardPanelProps {
  store: LeaderboardStore;
  playerName: string;
}

const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({
  store,
  playerName,
}) => {
  const [tab, setTab] = useState<LeaderboardTab>('battle');
  const [tspinSubTab, setTspinSubTab] = useState<
    'rush-beg' | 'rush-mid' | 'rush-adv' | 'count10' | 'points20' | 'attack40'
  >('rush-beg');

  const battleList = useMemo(() => computeBattleRankings(store), [store]);
  const sprintList = useMemo(() => computeSprintRankings(store), [store]);
  const isRushTab =
    tspinSubTab === 'rush-beg' || tspinSubTab === 'rush-mid' || tspinSubTab === 'rush-adv';
  const tspinRushList = useMemo(() => {
    if (!isRushTab) return [];
    const diff =
      tspinSubTab === 'rush-mid'
        ? 'intermediate'
        : tspinSubTab === 'rush-adv'
          ? 'advanced'
          : 'beginner';
    return computeTSpinRushRankings(store, diff);
  }, [store, tspinSubTab, isRushTab]);
  const tspinFreeList = useMemo(
    () => (isRushTab ? [] : computeTSpinFreeRankings(store, tspinSubTab)),
    [store, tspinSubTab, isRushTab]
  );
  const marathonList = useMemo(() => computeMarathonRankings(store), [store]);
  const aiList = useMemo(() => computeAIRankings(store), [store]);
  const recentMatches = useMemo(() => getRecentMatches(store, 20), [store]);
  const totalPlayers = useMemo(() => countTotalUniquePlayers(store), [store]);
  const totalMatches = Object.keys(store.matches).length;

  const renderRankBadge = (rank: number) => {
    if (rank === 1) return <span className="rank-medal gold">1</span>;
    if (rank === 2) return <span className="rank-medal silver">2</span>;
    if (rank === 3) return <span className="rank-medal bronze">3</span>;
    return <span className="rank-num">{rank}</span>;
  };

  const renderGradePill = (g: GradeInfo) => (
    <span className={`lb-grade-pill tier-${g.tier}`}>{g.grade}</span>
  );

  const activeRushDiff =
    tspinSubTab === 'rush-mid'
      ? 'intermediate'
      : tspinSubTab === 'rush-adv'
        ? 'advanced'
        : 'beginner';

  return (
    <div className="leaderboard-card">
      <div className="leaderboard-head">
        <div className="lb-title-wrap">
          <IconTrophy size={18} className="lb-title-icon" />
          <h3>LEADERBOARD</h3>
          <span className="lb-count-pill">
            {totalPlayers}명 · {totalMatches}매치
          </span>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="lb-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'battle'}
          className={`lb-tab ${tab === 'battle' ? 'active' : ''}`}
          onClick={() => setTab('battle')}
        >
          <IconSwords size={13} />
          <span>1v1</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sprint'}
          className={`lb-tab ${tab === 'sprint' ? 'active' : ''}`}
          onClick={() => setTab('sprint')}
        >
          <IconBolt size={13} />
          <span>40L</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'tspin'}
          className={`lb-tab ${tab === 'tspin' ? 'active' : ''}`}
          onClick={() => setTab('tspin')}
        >
          <IconTrophy size={13} />
          <span>T-Spin</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'marathon'}
          className={`lb-tab ${tab === 'marathon' ? 'active' : ''}`}
          onClick={() => setTab('marathon')}
        >
          <IconInfinity size={13} />
          <span>마라톤</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ai'}
          className={`lb-tab ${tab === 'ai' ? 'active' : ''}`}
          onClick={() => setTab('ai')}
        >
          <IconBot size={13} />
          <span>VS AI</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'history'}
          className={`lb-tab ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          <IconHistory size={13} />
          <span>전적</span>
        </button>
      </div>

      {/* Table Body */}
      <div className="lb-scroll-body">
        {tab === 'battle' &&
          (battleList.length === 0 ? (
            <div className="empty-state">
              <p>아직 1v1 배틀 전적이 없습니다</p>
              <small>상대방과 대전하면 ELO 레이팅과 승/패가 자동 병합됩니다</small>
            </div>
          ) : (
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>PLAYER</th>
                  <th>ELO</th>
                  <th>W-L</th>
                  <th>승률</th>
                </tr>
              </thead>
              <tbody>
                {battleList.slice(0, 15).map((entry, i) => (
                  <tr key={entry.name} className={entry.name === playerName ? 'is-me' : ''}>
                    <td>{renderRankBadge(i + 1)}</td>
                    <td className="player-col">{entry.name}</td>
                    <td className="elo-col">{entry.rating}</td>
                    <td className="wl-col">
                      <span className="win-col">{entry.wins}</span>
                      <span className="sep">-</span>
                      <span className="loss-col">{entry.losses}</span>
                    </td>
                    <td className="rate-col">{entry.winRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {tab === 'sprint' &&
          (sprintList.length === 0 ? (
            <div className="empty-state">
              <p>40L 스프린트 완료 기록이 없습니다</p>
              <small>40라인을 완주하면 최단 시간과 PPS가 기록됩니다</small>
            </div>
          ) : (
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>PLAYER</th>
                  <th>TIME</th>
                  <th>PPS</th>
                  <th>달성</th>
                </tr>
              </thead>
              <tbody>
                {sprintList.slice(0, 15).map((entry, i) => {
                  const grade = computeSoloGrade('sprint', entry.bestSprintSec);
                  return (
                    <tr key={entry.name} className={entry.name === playerName ? 'is-me' : ''}>
                      <td>{renderRankBadge(i + 1)}</td>
                      <td className="player-col">{entry.name}</td>
                      <td className="elo-col">
                        <span className="lb-val-with-grade">
                          {renderGradePill(grade)}
                          <span>{formatTime(entry.bestSprintSec)}</span>
                        </span>
                      </td>
                      <td className="mono-col">{entry.sprintPps.toFixed(2)}</td>
                      <td className="date-col">{formatShortDate(entry.achievedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}

        {tab === 'tspin' && (
          <div className="lb-tspin-wrap">
            <div className="lb-sub-tabs six">
              <button
                type="button"
                className={`lb-sub-tab ${tspinSubTab === 'rush-beg' ? 'active' : ''}`}
                onClick={() => setTspinSubTab('rush-beg')}
              >
                러시 초급
              </button>
              <button
                type="button"
                className={`lb-sub-tab ${tspinSubTab === 'rush-mid' ? 'active' : ''}`}
                onClick={() => setTspinSubTab('rush-mid')}
              >
                러시 중급
              </button>
              <button
                type="button"
                className={`lb-sub-tab ${tspinSubTab === 'rush-adv' ? 'active' : ''}`}
                onClick={() => setTspinSubTab('rush-adv')}
              >
                러시 고급
              </button>
              <button
                type="button"
                className={`lb-sub-tab ${tspinSubTab === 'count10' ? 'active' : ''}`}
                onClick={() => setTspinSubTab('count10')}
              >
                10회
              </button>
              <button
                type="button"
                className={`lb-sub-tab ${tspinSubTab === 'points20' ? 'active' : ''}`}
                onClick={() => setTspinSubTab('points20')}
              >
                20PT
              </button>
              <button
                type="button"
                className={`lb-sub-tab ${tspinSubTab === 'attack40' ? 'active' : ''}`}
                onClick={() => setTspinSubTab('attack40')}
              >
                40ATK
              </button>
            </div>

            {isRushTab ? (
              tspinRushList.length === 0 ? (
                <div className="empty-state">
                  <p>
                    {tspinSubTab === 'rush-mid'
                      ? 'T-Spin 러시 중급 기록이 없습니다'
                      : tspinSubTab === 'rush-adv'
                        ? 'T-Spin 러시 고급(빈 보드 빌드) 기록이 없습니다'
                        : 'T-Spin 러시 초급 기록이 없습니다'}
                  </p>
                  <small>
                    {tspinSubTab === 'rush-adv'
                      ? '빈 보드 7-Bag 오프닝 빌드 5문제를 완주하면 기록됩니다'
                      : '실전 T-Spin 퍼즐 10문제를 완주하면 최단 시간이 기록됩니다'}
                  </small>
                </div>
              ) : (
                <table className="leaderboard-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>PLAYER</th>
                      <th>TIME</th>
                      <th>실수</th>
                      <th>달성</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tspinRushList.slice(0, 15).map((entry, i) => {
                      const grade = computeSoloGrade('tspin-rush', entry.bestSec, activeRushDiff);
                      return (
                        <tr key={entry.name} className={entry.name === playerName ? 'is-me' : ''}>
                          <td>{renderRankBadge(i + 1)}</td>
                          <td className="player-col">{entry.name}</td>
                          <td className="elo-col">
                            <span className="lb-val-with-grade">
                              {renderGradePill(grade)}
                              <span>{formatTime(entry.bestSec)}</span>
                            </span>
                          </td>
                          <td className="mono-col">
                            {entry.mistakes === 0 ? 'PERFECT' : `${entry.mistakes}회`}
                          </td>
                          <td className="date-col">{formatShortDate(entry.achievedAt)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )
            ) : tspinFreeList.length === 0 ? (
              <div className="empty-state">
                <p>
                  {tspinSubTab === 'points20'
                    ? 'T-Spin 20PT 챌린지 기록이 없습니다'
                    : tspinSubTab === 'attack40'
                      ? '40 ATK 챌린지 기록이 없습니다'
                      : 'T-Spin 10회 챌린지 기록이 없습니다'}
                </p>
                <small>
                  {tspinSubTab === 'attack40'
                    ? 'T-Spin·Tetris·콤보·B2B 등 모든 공격으로 40줄을 먼저 채워보세요'
                    : '자유 보드 챌린지를 완주하면 최단 시간과 PPS가 기록됩니다'}
                </small>
              </div>
            ) : (
              <table className="leaderboard-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>PLAYER</th>
                    <th>TIME</th>
                    <th>PPS</th>
                    <th>달성</th>
                  </tr>
                </thead>
                <tbody>
                  {tspinFreeList.slice(0, 15).map((entry, i) => {
                    const grade = computeSoloGrade('tspin-free', entry.bestSec);
                    return (
                      <tr key={entry.name} className={entry.name === playerName ? 'is-me' : ''}>
                        <td>{renderRankBadge(i + 1)}</td>
                        <td className="player-col">{entry.name}</td>
                        <td className="elo-col">
                          <span className="lb-val-with-grade">
                            {renderGradePill(grade)}
                            <span>{formatTime(entry.bestSec)}</span>
                          </span>
                        </td>
                        <td className="mono-col">{entry.pps.toFixed(2)}</td>
                        <td className="date-col">{formatShortDate(entry.achievedAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'marathon' &&
          (marathonList.length === 0 ? (
            <div className="empty-state">
              <p>마라톤 기록이 없습니다</p>
              <small>마라톤 플레이 시 최고 점수와 레벨이 기록됩니다</small>
            </div>
          ) : (
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>PLAYER</th>
                  <th>SCORE</th>
                  <th>LV</th>
                  <th>LINES</th>
                </tr>
              </thead>
              <tbody>
                {marathonList.slice(0, 15).map((entry, i) => {
                  const grade = computeSoloGrade('marathon', entry.bestScore);
                  return (
                    <tr key={entry.name} className={entry.name === playerName ? 'is-me' : ''}>
                      <td>{renderRankBadge(i + 1)}</td>
                      <td className="player-col">{entry.name}</td>
                      <td className="elo-col">
                        <span className="lb-val-with-grade">
                          {renderGradePill(grade)}
                          <span>{entry.bestScore.toLocaleString()}</span>
                        </span>
                      </td>
                      <td className="mono-col">LV.{entry.level}</td>
                      <td className="mono-col">{entry.lines}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}

        {tab === 'ai' &&
          (aiList.length === 0 ? (
            <div className="empty-state">
              <p>VS AI 승리 기록이 없습니다</p>
              <small>AI 배틀에서 승리하면 최고 난이도와 APM이 기록됩니다</small>
            </div>
          ) : (
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>PLAYER</th>
                  <th>MAX AI</th>
                  <th>승</th>
                  <th>APM</th>
                </tr>
              </thead>
              <tbody>
                {aiList.slice(0, 15).map((entry, i) => (
                  <tr key={entry.name} className={entry.name === playerName ? 'is-me' : ''}>
                    <td>{renderRankBadge(i + 1)}</td>
                    <td className="player-col">{entry.name}</td>
                    <td>
                      <span className={`diff-tag ${entry.bestDifficulty}`}>
                        {AI_DIFFICULTIES[entry.bestDifficulty].label}
                      </span>
                    </td>
                    <td className="win-col">{entry.aiWins}</td>
                    <td className="mono-col">{entry.bestApm.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}

        {tab === 'history' &&
          (recentMatches.length === 0 ? (
            <div className="empty-state">
              <p>최근 온라인 대전 기록이 없습니다</p>
              <small>1v1 매치가 끝나면 상세 결과와 전적이 쌓입니다</small>
            </div>
          ) : (
            <div className="match-history-list">
              {recentMatches.map((m) => {
                const isMyWin = m.winner === playerName;
                const isMyLoss = m.loser === playerName;
                return (
                  <div
                    key={m.id}
                    className={`match-row ${isMyWin ? 'my-win' : isMyLoss ? 'my-loss' : ''}`}
                  >
                    <div className="match-players">
                      <span className="match-winner">{m.winner}</span>
                      <span className="match-vs">def.</span>
                      <span className="match-loser">{m.loser}</span>
                    </div>
                    <div className="match-meta">
                      <span>
                        {m.winnerLines}L vs {m.loserLines}L
                      </span>
                      {m.durationSec > 0 && <span>{formatTime(m.durationSec)}</span>}
                      <span>{formatShortDate(m.timestamp)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
      </div>

      {/* P2P Gossip Sync Footer */}
      <div className="lb-sync-banner">
        <IconSync size={13} />
        <span>온라인 대전 연결 시 양쪽 리더보드(솔로·1v1)가 자동 병합됩니다</span>
      </div>
    </div>
  );
};

export default LeaderboardPanel;
