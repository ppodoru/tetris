import React, { useState, useEffect } from 'react';
import {
  DEFAULT_BINDINGS,
  DEFAULT_HANDLING,
  DEFAULT_AUDIO,
  type KeyBindings,
  type HandlingSettings,
  type AudioSettings,
} from '../constants';
import { getKeyDisplayName, type VisualSettings } from '../storage';
import { IconClose, IconSettings } from './Icons';

interface SettingsModalProps {
  bindings: KeyBindings;
  handling: HandlingSettings;
  audio: AudioSettings;
  visual: VisualSettings;
  onChangeBindings: (next: KeyBindings) => void;
  onChangeHandling: (next: HandlingSettings) => void;
  onChangeAudio: (next: Partial<AudioSettings>) => void;
  onChangeVisual: (next: Partial<VisualSettings>) => void;
  onResetLeaderboard: () => void;
  onClose: () => void;
}

const BINDING_LABELS: Record<keyof KeyBindings, string> = {
  left: '왼쪽 이동 (Move Left)',
  right: '오른쪽 이동 (Move Right)',
  down: '소프트 드롭 (Soft Drop)',
  rotateCW: '시계 회전 (Rotate CW)',
  rotateCCW: '반시계 회전 (Rotate CCW)',
  rotate180: '180° 회전 (Rotate 180)',
  hardDrop: '하드 드롭 (Hard Drop)',
  hold: '홀드 (Hold)',
  pause: '일시정지 (Pause)',
};

const SettingsModal: React.FC<SettingsModalProps> = ({
  bindings,
  handling,
  audio,
  visual,
  onChangeBindings,
  onChangeHandling,
  onChangeAudio,
  onChangeVisual,
  onResetLeaderboard,
  onClose,
}) => {
  const [tab, setTab] = useState<'controls' | 'handling' | 'audio'>('controls');
  const [rebindingKey, setRebindingKey] = useState<keyof KeyBindings | null>(null);

  useEffect(() => {
    if (!rebindingKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape' && rebindingKey !== 'pause') {
        setRebindingKey(null);
        return;
      }
      onChangeBindings({
        ...bindings,
        [rebindingKey]: [e.code],
      });
      setRebindingKey(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [rebindingKey, bindings, onChangeBindings]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-modal settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <IconSettings size={20} className="accent-icon" />
            <h2>SETTINGS</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close">
            <IconClose size={18} />
          </button>
        </div>

        <div className="settings-tabs">
          <button
            type="button"
            className={`tab-btn ${tab === 'controls' ? 'active' : ''}`}
            onClick={() => setTab('controls')}
          >
            키 설정
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'handling' ? 'active' : ''}`}
            onClick={() => setTab('handling')}
          >
            감도 (DAS/ARR)
          </button>
          <button
            type="button"
            className={`tab-btn ${tab === 'audio' ? 'active' : ''}`}
            onClick={() => setTab('audio')}
          >
            오디오 · 화면
          </button>
        </div>

        {tab === 'controls' && (
          <div className="settings-body">
            <div className="keybind-list">
              {(Object.keys(BINDING_LABELS) as Array<keyof KeyBindings>).map((action) => {
                const isListening = rebindingKey === action;
                return (
                  <div key={action} className="keybind-row">
                    <span>{BINDING_LABELS[action]}</span>
                    <button
                      type="button"
                      className={`keybind-btn ${isListening ? 'listening' : ''}`}
                      onClick={() => setRebindingKey(isListening ? null : action)}
                    >
                      {isListening
                        ? '키를 누르세요...'
                        : bindings[action].map(getKeyDisplayName).join(' / ')}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="settings-footer-actions">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onChangeBindings(DEFAULT_BINDINGS)}
              >
                TETR.IO 기본 키로 복원
              </button>
            </div>
          </div>
        )}

        {tab === 'handling' && (
          <div className="settings-body">
            <div className="slider-group">
              <div className="slider-header">
                <span>DAS (자동 이동 지연)</span>
                <strong>{handling.das} ms</strong>
              </div>
              <input
                type="range"
                min={60}
                max={250}
                step={5}
                value={handling.das}
                onChange={(e) => onChangeHandling({ ...handling, das: Number(e.target.value) })}
              />
              <small>좌/우 키를 꾹 눌렀을 때 연속 이동이 시작되기까지의 지연 시간</small>
            </div>

            <div className="slider-group">
              <div className="slider-header">
                <span>ARR (연속 이동 속도)</span>
                <strong>{handling.arr === 0 ? 'INSTANT (0ms)' : `${handling.arr} ms`}</strong>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                step={5}
                value={handling.arr}
                onChange={(e) => onChangeHandling({ ...handling, arr: Number(e.target.value) })}
              />
              <small>0ms로 설정하면 DAS 이후 벽 끝까지 즉시 이동합니다</small>
            </div>

            <div className="slider-group">
              <div className="slider-header">
                <span>SDF (소프트 드롭 배속)</span>
                <strong>{handling.sdf >= 40 ? 'INSTANT (∞)' : `${handling.sdf}x`}</strong>
              </div>
              <input
                type="range"
                min={5}
                max={40}
                step={1}
                value={handling.sdf}
                onChange={(e) => onChangeHandling({ ...handling, sdf: Number(e.target.value) })}
              />
              <small>최대치(40)로 설정하면 ↓ 키를 누를 때 바닥까지 즉시 낙하합니다</small>
            </div>

            <label className="toggle-row">
              <div className="toggle-copy">
                <span>모바일 좌/우 분리 회전 + 두 손가락 180°</span>
                <small>
                  끄기(기본): 탭=↻ · 한 손 댄 채 탭=↺ · 한 손 댄 채 ↓=안전 소프트드롭 / 켜기:
                  좌탭=↺ · 우탭=↻ · 2손탭=180°
                </small>
              </div>
              <input
                type="checkbox"
                checked={visual.mobileTwoWayRotate}
                onChange={(e) => onChangeVisual({ mobileTwoWayRotate: e.target.checked })}
              />
            </label>

            <div className="settings-footer-actions">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onChangeHandling(DEFAULT_HANDLING)}
              >
                기본 감도로 복원
              </button>
            </div>
          </div>
        )}

        {tab === 'audio' && (
          <div className="settings-body">
            <div className="slider-group">
              <div className="slider-header">
                <span>BGM 볼륨 (칩튠 테마)</span>
                <strong>{Math.round(audio.bgmVolume * 100)}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(audio.bgmVolume * 100)}
                onChange={(e) => onChangeAudio({ bgmVolume: Number(e.target.value) / 100 })}
              />
            </div>

            <div className="slider-group">
              <div className="slider-header">
                <span>SFX 볼륨 (효과음)</span>
                <strong>{Math.round(audio.sfxVolume * 100)}%</strong>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(audio.sfxVolume * 100)}
                onChange={(e) => onChangeAudio({ sfxVolume: Number(e.target.value) / 100 })}
              />
            </div>

            <label className="toggle-row">
              <span>전체 음소거 (Mute All)</span>
              <input
                type="checkbox"
                checked={audio.muted}
                onChange={(e) => onChangeAudio({ muted: e.target.checked })}
              />
            </label>

            <label className="toggle-row">
              <span>인터랙티브 사이버 배경 애니메이션</span>
              <input
                type="checkbox"
                checked={visual.animatedBg}
                onChange={(e) => onChangeVisual({ animatedBg: e.target.checked })}
              />
            </label>

            <div className="settings-footer-actions split">
              <button
                type="button"
                className="btn-danger sm"
                onClick={onResetLeaderboard}
              >
                리더보드 기록 초기화
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => onChangeAudio(DEFAULT_AUDIO)}
              >
                오디오 기본값 복원
              </button>
            </div>
          </div>
        )}

        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onClose}>
            완료
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
