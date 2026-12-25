import { ArrowRight, Home, RotateCcw, Star } from 'lucide-react';
import type { HudSnapshot } from '../app/gameState';

interface VictoryScreenProps {
  hud: HudSnapshot;
  onRestart: () => void;
  onNextLevel: () => void;
  onMenu: () => void;
}

export function VictoryScreen({ hud, onRestart, onNextLevel, onMenu }: VictoryScreenProps) {
  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <h2 className="modal-title" style={{ color: '#4ade80' }}>
          LEVEL COMPLETED
        </h2>

        <div className="stars-row" aria-label={`${hud.stars} out of 3 stars`}>
          {[1, 2, 3].map((i) => (
            <Star
              key={i}
              size={i === 2 ? 52 : 42}
              fill={i <= hud.stars ? '#fbbf24' : 'transparent'}
              color={i <= hud.stars ? '#fef08a' : '#475569'}
              strokeWidth={2}
            />
          ))}
        </div>

        <div>
          <div style={{ fontSize: '0.85rem', color: '#94a3b8', letterSpacing: '0.1em' }}>
            FINAL SCORE
          </div>
          <div className="score-big">{hud.score.toLocaleString()}</div>
        </div>

        <div className="menu-actions">
          <button className="btn btn-secondary" onClick={onRestart}>
            <RotateCcw size={18} /> Restart
          </button>
          <button
            className="btn btn-primary"
            disabled={!hud.hasNextLevel}
            onClick={onNextLevel}
            title={hud.hasNextLevel ? 'Play Next Level' : 'All levels completed!'}
          >
            Next Level <ArrowRight size={18} />
          </button>
          <button className="btn btn-secondary" onClick={onMenu}>
            <Home size={18} /> Menu
          </button>
        </div>

        {!hud.hasNextLevel && (
          <p style={{ fontSize: '0.8rem', color: '#4ade80' }}>
            You conquered all 5 levels! Replay any level from the menu.
          </p>
        )}
      </div>
    </div>
  );
}
