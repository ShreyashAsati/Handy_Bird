import { Home, RotateCcw } from 'lucide-react';
import type { HudSnapshot } from '../app/gameState';

interface DefeatScreenProps {
  hud: HudSnapshot;
  onRetry: () => void;
  onMenu: () => void;
}

export function DefeatScreen({ hud, onRetry, onMenu }: DefeatScreenProps) {
  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <h2 className="modal-title" style={{ color: '#f87171' }}>
          LEVEL FAILED
        </h2>
        <p style={{ color: '#cbd5e1' }}>
          {hud.remainingPigs} {hud.remainingPigs === 1 ? 'pig' : 'pigs'} left standing. Give it another shot!
        </p>

        <div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', letterSpacing: '0.1em' }}>
            FINAL SCORE
          </div>
          <div className="score-big">{hud.score.toLocaleString()}</div>
        </div>

        <div className="menu-actions">
          <button className="btn btn-primary" onClick={onRetry}>
            <RotateCcw size={18} /> Retry
          </button>
          <button className="btn btn-secondary" onClick={onMenu}>
            <Home size={18} /> Return to Menu
          </button>
        </div>
      </div>
    </div>
  );
}
