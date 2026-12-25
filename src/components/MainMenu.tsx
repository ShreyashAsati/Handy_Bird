import { HelpCircle, Maximize2, Play, Settings } from 'lucide-react';
import { LEVELS } from '../levels';

interface MainMenuProps {
  selectedLevelIndex: number;
  onSelectLevel: (index: number) => void;
  onPlay: () => void;
  onHowToPlay: () => void;
  onSettings: () => void;
  onFullscreen: () => void;
}

export function MainMenu({
  selectedLevelIndex,
  onSelectLevel,
  onPlay,
  onHowToPlay,
  onSettings,
  onFullscreen,
}: MainMenuProps) {
  return (
    <div className="menu-screen">
      {/* Original cartoon SVG animated preview */}
      <svg
        className="menu-hills"
        viewBox="0 0 1280 180"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,120 Q220,30 460,115 T920,105 T1280,120 L1280,180 L0,180 Z"
          fill="#22c55e"
          opacity="0.7"
        />
        <path
          d="M0,140 Q320,60 660,130 T1280,135 L1280,180 L0,180 Z"
          fill="#16a34a"
        />
      </svg>

      <div className="menu-card">
        {/* Original cartoon bird SVG emblem */}
        <svg
          width="96"
          height="96"
          viewBox="0 0 100 100"
          className="menu-preview-bird"
          aria-hidden="true"
        >
          <path d="M22,52 L4,40 L10,52 L4,64 Z" fill="#1F2937" />
          <ellipse cx="44" cy="20" rx="6" ry="12" transform="rotate(-18 44 20)" fill="#DC2626" stroke="#450A0A" strokeWidth="3" />
          <circle cx="50" cy="54" r="30" fill="#E11D48" stroke="#450A0A" strokeWidth="4" />
          <ellipse cx="52" cy="71" rx="18" ry="11" fill="#FEF3C7" />
          <circle cx="56" cy="49" r="8" fill="#FFF" stroke="#1F2937" strokeWidth="3" />
          <circle cx="68" cy="50" r="7" fill="#FFF" stroke="#1F2937" strokeWidth="3" />
          <circle cx="59" cy="49" r="3" fill="#111827" />
          <circle cx="70" cy="50" r="2.8" fill="#111827" />
          <path d="M46,38 L62,45 L76,39" fill="none" stroke="#1F2937" strokeWidth="5.5" strokeLinecap="round" />
          <polygon points="62,55 86,60 62,67" fill="#FBBF24" stroke="#78350F" strokeWidth="3" strokeLinejoin="round" />
        </svg>

        <div style={{ textAlign: 'center' }}>
          <h1 className="logo-title">HANDSLINGSHOT</h1>
          <p className="logo-subtitle">Webcam Cartoon Physics Game</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.12em', color: '#cbd5e1', textTransform: 'uppercase' }}>
            Select Level
          </div>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            {LEVELS.map((lvl, idx) => {
              const active = idx === selectedLevelIndex;
              return (
                <button
                  key={lvl.id}
                  className={active ? 'btn btn-primary' : 'btn btn-secondary'}
                  onClick={() => onSelectLevel(idx)}
                  title={`${lvl.name} (${lvl.difficulty})`}
                  style={{ padding: '0.42rem 0.9rem', fontSize: '0.88rem', minWidth: 48 }}
                >
                  {lvl.id}
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#fde68a', fontWeight: 700 }}>
            {LEVELS[selectedLevelIndex].name} · {LEVELS[selectedLevelIndex].difficulty.toUpperCase()}
          </div>
        </div>

        <div className="menu-actions">
          <button className="btn btn-primary" onClick={onPlay} style={{ padding: '0.9rem 2.2rem', fontSize: '1.15rem' }}>
            <Play size={20} fill="currentColor" />
            PLAY
          </button>
          <button className="btn btn-secondary" onClick={onHowToPlay}>
            <HelpCircle size={18} />
            How to Play
          </button>
          <button className="btn btn-secondary" onClick={onSettings}>
            <Settings size={18} />
            Settings
          </button>
          <button className="btn btn-secondary btn-icon" onClick={onFullscreen} title="Fullscreen (F)">
            <Maximize2 size={18} />
          </button>
        </div>

        <p style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
          Webcam stays private and local in your browser. Mouse drag fallback included.
        </p>
      </div>
    </div>
  );
}
