import { Maximize2, Pause, Play, RotateCcw, Settings, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../app/gameState';
import type { CameraStatus } from '../camera/CameraTypes';

interface GameHUDProps {
  hud: HudSnapshot;
  cameraStatus: CameraStatus;
  soundEnabled: boolean;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleSound: () => void;
  onFullscreen: () => void;
  onOpenSettings: () => void;
  onBackToMenu: () => void;
}

export function GameHUD({
  hud,
  cameraStatus,
  soundEnabled,
  onTogglePause,
  onRestart,
  onToggleSound,
  onFullscreen,
  onOpenSettings,
  onBackToMenu,
}: GameHUDProps) {
  const trackingColor =
    cameraStatus !== 'connected'
      ? '#94a3b8'
      : hud.trackingStatus === 'ready' || hud.trackingStatus === 'detected'
      ? '#4ade80'
      : hud.trackingStatus === 'error'
      ? '#f87171'
      : '#fbbf24';

  const trackingText =
    cameraStatus !== 'connected'
      ? 'Mouse Mode'
      : hud.trackingStatus === 'ready' || hud.trackingStatus === 'detected'
      ? 'Hand Ready'
      : hud.trackingStatus === 'error'
      ? 'Track Error'
      : 'Searching';

  return (
    <>
      <div className="hud-top">
        <div className="hud-group">
          <div className="hud-badge">
            <span>LVL {hud.levelId}</span>
            <span style={{ color: '#94a3b8', fontWeight: 600 }}>{hud.levelName}</span>
          </div>
          <div className="hud-badge hud-score">{hud.score.toLocaleString()}</div>
          <div className="hud-badge" title="Remaining Birds">
            <span style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>BIRDS</span>
            <span style={{ color: '#fb7185' }}>{hud.remainingBirds}/{hud.totalBirds}</span>
          </div>
          <div className="hud-badge" title="Remaining Pigs">
            <span style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>PIGS</span>
            <span style={{ color: '#4ade80' }}>{hud.remainingPigs}/{hud.totalPigs}</span>
          </div>
        </div>

        <div className="hud-group">
          <div className="hud-badge">
            <span className="hud-dot" style={{ background: trackingColor }} />
            <span style={{ fontSize: '0.82rem' }}>{trackingText}</span>
          </div>
          <button className="btn btn-secondary btn-icon" onClick={onToggleSound} title="Mute (M)">
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button className="btn btn-secondary btn-icon" onClick={onRestart} title="Restart (R)">
            <RotateCcw size={18} />
          </button>
          <button className="btn btn-secondary btn-icon" onClick={onOpenSettings} title="Settings">
            <Settings size={18} />
          </button>
          <button className="btn btn-secondary btn-icon" onClick={onFullscreen} title="Fullscreen (F)">
            <Maximize2 size={18} />
          </button>
          <button className="btn btn-secondary btn-icon" onClick={onTogglePause} title="Pause (Esc)">
            {hud.isPaused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        </div>
      </div>

      {!hud.isPaused && (
        <div className="hud-bottom">
          <div className="hud-hint">{hud.hint}</div>
        </div>
      )}

      {hud.isPaused && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h2 className="modal-title">PAUSED</h2>
            <p style={{ color: '#cbd5e1' }}>
              Score: <strong style={{ color: '#fbbf24' }}>{hud.score.toLocaleString()}</strong>
            </p>
            <div className="menu-actions">
              <button className="btn btn-primary" onClick={onTogglePause}>
                <Play size={18} fill="currentColor" /> Resume
              </button>
              <button className="btn btn-secondary" onClick={onRestart}>
                <RotateCcw size={18} /> Restart
              </button>
              <button className="btn btn-secondary" onClick={onBackToMenu}>
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
