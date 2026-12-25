import { X } from 'lucide-react';
import type { GameSettings } from '../game/GameConfig';

interface SettingsPanelProps {
  settings: GameSettings;
  onUpdate: (partial: Partial<GameSettings>) => void;
  onClose: () => void;
}

export function SettingsPanel({ settings, onUpdate, onClose }: SettingsPanelProps) {
  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 className="modal-title" style={{ fontSize: '1.5rem' }}>Settings & Calibration</h2>
          <button className="btn btn-secondary btn-icon" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>

        <div className="settings-grid">
          <div className="setting-row">
            <label>
              <span>Pinch Start Threshold</span>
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
                onUpdate({
                  pinchStartThreshold: start,
                  pinchReleaseThreshold: Math.min(0.7, Math.max(start + 0.12, settings.pinchReleaseThreshold)),
                });
              }}
            />
          </div>

          <div className="setting-row">
            <label>
              <span>Hand Smoothing</span>
              <span>{Math.round(settings.handSmoothing * 100)}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={0.85}
              step={0.05}
              value={settings.handSmoothing}
              onChange={(e) => onUpdate({ handSmoothing: parseFloat(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <label>
              <span>Launch Sensitivity</span>
              <span>{settings.launchSensitivity.toFixed(2)}x</span>
            </label>
            <input
              type="range"
              min={0.6}
              max={1.6}
              step={0.05}
              value={settings.launchSensitivity}
              onChange={(e) => onUpdate({ launchSensitivity: parseFloat(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <label>
              <span>Webcam Overlay Dimming</span>
              <span>{Math.round(settings.overlayOpacity * 100)}%</span>
            </label>
            <input
              type="range"
              min={0.05}
              max={0.7}
              step={0.05}
              value={settings.overlayOpacity}
              onChange={(e) => onUpdate({ overlayOpacity: parseFloat(e.target.value) })}
            />
          </div>

          <div className="setting-row">
            <label>
              <span>Volume</span>
              <span>{Math.round(settings.volume * 100)}%</span>
            </label>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => onUpdate({ volume: parseFloat(e.target.value) })}
            />
          </div>

          <label className="setting-toggle">
            <span>Sound Effects</span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => onUpdate({ soundEnabled: e.target.checked })}
            />
          </label>

          <label className="setting-toggle">
            <span>Show Aiming Trajectory</span>
            <input
              type="checkbox"
              checked={settings.showTrajectory}
              onChange={(e) => onUpdate({ showTrajectory: e.target.checked })}
            />
          </label>

          <label className="setting-toggle">
            <span>Show Hand Skeleton</span>
            <input
              type="checkbox"
              checked={settings.showHandSkeleton}
              onChange={(e) => onUpdate({ showHandSkeleton: e.target.checked })}
            />
          </label>
        </div>

        <button className="btn btn-primary" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
