import { ArrowLeft, Camera, Play, RefreshCw } from 'lucide-react';
import type { CameraState } from '../camera/CameraTypes';
import type { GameSettings } from '../game/GameConfig';
import type { TrackingStatus } from '../handTracking/GestureTypes';

interface CameraSetupProps {
  camera: CameraState;
  trackingStatus: TrackingStatus;
  trackingError: string | null;
  settings: GameSettings;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onRetryCamera: () => void;
  onStartGame: () => void;
  onBack: () => void;
}

function getCameraLabel(status: CameraState['status']): { text: string; cls: string } {
  switch (status) {
    case 'connected':
      return { text: 'Camera connected', cls: 'pill-ok' };
    case 'requesting':
      return { text: 'Waiting for permission', cls: 'pill-warn' };
    case 'denied':
      return { text: 'Permission denied', cls: 'pill-err' };
    case 'unavailable':
    case 'disconnected':
      return { text: 'Camera unavailable', cls: 'pill-err' };
    default:
      return { text: 'Idle', cls: 'pill-warn' };
  }
}

function getTrackingLabel(status: TrackingStatus): { text: string; cls: string } {
  switch (status) {
    case 'ready':
      return { text: 'Tracking ready', cls: 'pill-ok' };
    case 'detected':
      return { text: 'Hand detected', cls: 'pill-ok' };
    case 'searching':
      return { text: 'Searching for hand', cls: 'pill-warn' };
    case 'error':
      return { text: 'Tracking error', cls: 'pill-err' };
    default:
      return { text: 'Initializing', cls: 'pill-warn' };
  }
}

export function CameraSetup({
  camera,
  trackingStatus,
  trackingError,
  settings,
  onUpdateSettings,
  onRetryCamera,
  onStartGame,
  onBack,
}: CameraSetupProps) {
  const camBadge = getCameraLabel(camera.status);
  const trackBadge = getTrackingLabel(trackingStatus);

  return (
    <div className="setup-overlay">
      <div className="setup-panel">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Camera size={22} /> Camera Setup
          </h2>
          <button className="btn btn-secondary btn-icon" onClick={onBack} title="Back to Menu">
            <ArrowLeft size={18} />
          </button>
        </div>

        <div className="status-list">
          <div className="status-row">
            <span>Webcam</span>
            <span className={`status-pill ${camBadge.cls}`}>{camBadge.text}</span>
          </div>
          <div className="status-row">
            <span>Hand Tracking</span>
            <span className={`status-pill ${trackBadge.cls}`}>{trackBadge.text}</span>
          </div>
        </div>

        {(camera.errorMessage || trackingError) && (
          <div className="error-text">
            {camera.errorMessage || trackingError}
          </div>
        )}

        <div className="gesture-guide">
          <div className="guide-step">
            <strong>1. Pinch</strong>
            Thumb + index near the bird
          </div>
          <div className="guide-step">
            <strong>2. Pull Back</strong>
            Aim with the dotted arc
          </div>
          <div className="guide-step">
            <strong>3. Open</strong>
            Release fingers to launch
          </div>
        </div>

        <div className="settings-grid">
          <div className="setting-row">
            <label>
              <span>Pinch Sensitivity</span>
              <span>{settings.pinchStartThreshold.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0.18}
              max={0.45}
              step={0.01}
              value={settings.pinchStartThreshold}
              onChange={(e) => {
                const start = parseFloat(e.target.value);
                onUpdateSettings({
                  pinchStartThreshold: start,
                  pinchReleaseThreshold: Math.min(0.7, start + 0.15),
                });
              }}
            />
          </div>
          <div className="setting-row">
            <label>
              <span>Camera Dimming</span>
              <span>{Math.round(settings.overlayOpacity * 100)}%</span>
            </label>
            <input
              type="range"
              min={0.05}
              max={0.65}
              step={0.05}
              value={settings.overlayOpacity}
              onChange={(e) => onUpdateSettings({ overlayOpacity: parseFloat(e.target.value) })}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem' }}>
          {camera.status !== 'connected' && (
            <button className="btn btn-secondary" onClick={onRetryCamera} style={{ flex: 1 }}>
              <RefreshCw size={16} />
              Retry Camera
            </button>
          )}
          <button className="btn btn-success" onClick={onStartGame} style={{ flex: 2 }}>
            <Play size={18} fill="currentColor" />
            START GAME
          </button>
        </div>

        <p style={{ fontSize: '0.78rem', color: '#94a3b8', textAlign: 'center' }}>
          You can start even without a webcam and play with mouse drag controls.
        </p>
      </div>
    </div>
  );
}
