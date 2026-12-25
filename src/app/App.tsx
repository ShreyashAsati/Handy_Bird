import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AudioManager } from '../audio/AudioManager';
import { CameraManager } from '../camera/CameraManager';
import type { CameraState } from '../camera/CameraTypes';
import { CameraSetup } from '../components/CameraSetup';
import { DefeatScreen } from '../components/DefeatScreen';
import { GameHUD } from '../components/GameHUD';
import { MainMenu } from '../components/MainMenu';
import { SettingsPanel } from '../components/SettingsPanel';
import { VictoryScreen } from '../components/VictoryScreen';
import { DEFAULT_SETTINGS, type GameSettings } from '../game/GameConfig';
import { GameEngine } from '../game/GameEngine';
import type { TrackingStatus } from '../handTracking/GestureTypes';
import { HandTrackingManager } from '../handTracking/HandTrackingManager';
import { clientToLogical } from '../utils/coordinateUtils';
import {
  INITIAL_HUD,
  type AppScreen,
  type HudSnapshot,
} from './gameState';

export function App() {
  const [screen, setScreen] = useState<AppScreen>('menu');
  const [selectedLevelIndex, setSelectedLevelIndex] = useState(0);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [cameraState, setCameraState] = useState<CameraState>({
    status: 'idle',
    errorMessage: null,
    width: 0,
    height: 0,
  });
  const [trackingStatus, setTrackingStatus] = useState<TrackingStatus>('initializing');
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewRafRef = useRef<number | null>(null);

  const audioRef = useRef<AudioManager | null>(null);
  const cameraRef = useRef<CameraManager | null>(null);
  const handTrackingRef = useRef<HandTrackingManager | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  // Initialize core managers once
  useEffect(() => {
    const audio = new AudioManager();
    const camera = new CameraManager();
    const handTracking = new HandTrackingManager();
    const engine = new GameEngine(audio, camera, handTracking, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onOutcome: (outcome, finalHud) => {
        setHud(finalHud);
        setScreen(outcome);
      },
    });

    audioRef.current = audio;
    cameraRef.current = camera;
    handTrackingRef.current = handTracking;
    engineRef.current = engine;

    const unsubCam = camera.subscribe((state) => setCameraState(state));
    const unsubTrack = handTracking.subscribe((status, err) => {
      setTrackingStatus(status);
      setTrackingError(err ?? null);
    });

    return () => {
      if (previewRafRef.current !== null) {
        cancelAnimationFrame(previewRafRef.current);
      }
      unsubCam();
      unsubTrack();
      engine.dispose();
      handTracking.dispose();
      camera.stop();
      audio.dispose();
    };
  }, []);

  // Attach DOM video & canvas elements whenever present
  useEffect(() => {
    cameraRef.current?.attachVideoElement(videoRef.current);
  }, [screen]);

  useEffect(() => {
    engineRef.current?.attachCanvas(canvasRef.current);
  }, [screen]);

  // Sync settings to engine
  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  // Run lightweight hand-tracking preview loop during Camera Setup screen
  useEffect(() => {
    if (screen !== 'camera-setup') {
      if (previewRafRef.current !== null) {
        cancelAnimationFrame(previewRafRef.current);
        previewRafRef.current = null;
      }
      return;
    }

    const tickPreview = (nowMs: number) => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ht = handTrackingRef.current;
      if (ht && video && canvas) {
        const hand = ht.processFrame(video, canvas.clientWidth, canvas.clientHeight, nowMs);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          canvas.width = 1280;
          canvas.height = 720;
          ctx.clearRect(0, 0, 1280, 720);
          if (hand) {
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(hand.cursor.x, hand.cursor.y, 24, 0, Math.PI * 2);
            ctx.stroke();

            const pinching = hand.pinchRatio < settings.pinchStartThreshold;
            ctx.fillStyle = pinching ? '#34d399' : '#fbbf24';
            ctx.beginPath();
            ctx.arc(hand.cursor.x, hand.cursor.y, pinching ? 11 : 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
      previewRafRef.current = requestAnimationFrame(tickPreview);
    };

    previewRafRef.current = requestAnimationFrame(tickPreview);
    return () => {
      if (previewRafRef.current !== null) {
        cancelAnimationFrame(previewRafRef.current);
        previewRafRef.current = null;
      }
    };
  }, [screen, settings.pinchStartThreshold]);

  const updateSettings = useCallback((partial: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const toggleFullscreen = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playClick();
    if (!document.fullscreenElement) {
      stageRef.current?.requestFullscreen?.().catch(() => undefined);
    } else {
      document.exitFullscreen?.().catch(() => undefined);
    }
  }, []);

  const toggleSound = useCallback(() => {
    audioRef.current?.unlock();
    setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const startCameraAndTracking = useCallback(async () => {
    audioRef.current?.unlock();
    await cameraRef.current?.start();
    handTrackingRef.current?.initialize().catch(() => undefined);
  }, []);

  const handlePlayFromMenu = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playClick();
    setScreen('camera-setup');
    startCameraAndTracking();
  }, [startCameraAndTracking]);

  const handleStartGame = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playClick();
    setScreen('playing');
    requestAnimationFrame(() => {
      engineRef.current?.attachCanvas(canvasRef.current);
      engineRef.current?.startLevel(selectedLevelIndex);
    });
  }, [selectedLevelIndex]);

  const handleNextLevel = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playClick();
    setScreen('playing');
    requestAnimationFrame(() => {
      engineRef.current?.attachCanvas(canvasRef.current);
      engineRef.current?.nextLevel();
      setSelectedLevelIndex((prev) => prev + 1);
    });
  }, []);

  const handleRestart = useCallback(() => {
    audioRef.current?.unlock();
    audioRef.current?.playClick();
    setScreen('playing');
    requestAnimationFrame(() => {
      engineRef.current?.attachCanvas(canvasRef.current);
      engineRef.current?.restartLevel();
    });
  }, []);

  const handleBackToMenu = useCallback(() => {
    audioRef.current?.playClick();
    engineRef.current?.stop();
    cameraRef.current?.stop();
    setScreen('menu');
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        if (showSettings) {
          setShowSettings(false);
        } else if (showHowToPlay) {
          setShowHowToPlay(false);
        } else if (screen === 'playing') {
          engineRef.current?.togglePause();
        }
      } else if (key === 'r' && (screen === 'playing' || screen === 'victory' || screen === 'defeat')) {
        handleRestart();
      } else if (key === 'f') {
        toggleFullscreen();
      } else if (key === 'm') {
        toggleSound();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, showSettings, showHowToPlay, handleRestart, toggleFullscreen, toggleSound]);

  // Pointer fallback handlers on the game canvas
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const pos = clientToLogical(e.clientX, e.clientY, rect);
    if (engineRef.current?.handlePointerDown(pos)) {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'playing' || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const pos = clientToLogical(e.clientX, e.clientY, rect);
    engineRef.current?.handlePointerMove(pos);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screen !== 'playing') return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    engineRef.current?.handlePointerUp();
  };

  return (
    <div className="app-root">
      <div className="narrow-warning">
        <h2>Wider Window Recommended</h2>
        <p style={{ color: '#cbd5e1', maxWidth: 360 }}>
          HANDSLINGSHOT is designed for a landscape laptop display (16:9). Please widen your browser window to play.
        </p>
      </div>

      <div
        ref={stageRef}
        className="game-stage"
        style={{ '--overlay-opacity': String(settings.overlayOpacity) } as React.CSSProperties}
      >
        {/* Layer 1: Mirrored live webcam video */}
        {screen !== 'menu' && (
          <video
            ref={videoRef}
            className="stage-video"
            autoPlay
            playsInline
            muted
          />
        )}

        {/* Layer 2: Configurable dark overlay / vignette */}
        {screen !== 'menu' && <div className="stage-overlay" />}

        {/* Layer 3: Transparent HTML5 Canvas */}
        {screen !== 'menu' && (
          <canvas
            ref={canvasRef}
            className="stage-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
        )}

        {/* Layer 4: HTML UI & HUD */}
        <div className="stage-ui">
          {screen === 'menu' && (
            <MainMenu
              selectedLevelIndex={selectedLevelIndex}
              onSelectLevel={(idx) => {
                audioRef.current?.unlock();
                audioRef.current?.playClick();
                setSelectedLevelIndex(idx);
              }}
              onPlay={handlePlayFromMenu}
              onHowToPlay={() => {
                audioRef.current?.unlock();
                audioRef.current?.playClick();
                setShowHowToPlay(true);
              }}
              onSettings={() => {
                audioRef.current?.unlock();
                audioRef.current?.playClick();
                setShowSettings(true);
              }}
              onFullscreen={toggleFullscreen}
            />
          )}

          {screen === 'camera-setup' && (
            <CameraSetup
              camera={cameraState}
              trackingStatus={trackingStatus}
              trackingError={trackingError}
              settings={settings}
              onUpdateSettings={updateSettings}
              onRetryCamera={startCameraAndTracking}
              onStartGame={handleStartGame}
              onBack={handleBackToMenu}
            />
          )}

          {(screen === 'playing' || screen === 'victory' || screen === 'defeat') && (
            <GameHUD
              hud={hud}
              cameraStatus={cameraState.status}
              soundEnabled={settings.soundEnabled}
              onTogglePause={() => engineRef.current?.togglePause()}
              onRestart={handleRestart}
              onToggleSound={toggleSound}
              onFullscreen={toggleFullscreen}
              onOpenSettings={() => setShowSettings(true)}
              onBackToMenu={handleBackToMenu}
            />
          )}

          {screen === 'victory' && (
            <VictoryScreen
              hud={hud}
              onRestart={handleRestart}
              onNextLevel={handleNextLevel}
              onMenu={handleBackToMenu}
            />
          )}

          {screen === 'defeat' && (
            <DefeatScreen
              hud={hud}
              onRetry={handleRestart}
              onMenu={handleBackToMenu}
            />
          )}

          {showHowToPlay && (
            <div className="modal-backdrop">
              <div className="modal-card">
                <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 className="modal-title" style={{ fontSize: '1.6rem' }}>How to Play</h2>
                  <button className="btn btn-secondary btn-icon" onClick={() => setShowHowToPlay(false)}>
                    <X size={18} />
                  </button>
                </div>
                <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '0.75rem', color: '#e2e8f0', fontSize: '0.94rem', lineHeight: 1.5 }}>
                  <p><strong>1. Position your hand:</strong> Hold one hand clearly in front of your webcam. A cursor tracks the midpoint between your thumb tip and index fingertip.</p>
                  <p><strong>2. Pinch to grab:</strong> Move the cursor over the bird in the slingshot and pinch your thumb and index finger together.</p>
                  <p><strong>3. Pull back to aim:</strong> Keep pinching and pull your hand back to stretch the elastic bands and aim with the dotted trajectory.</p>
                  <p><strong>4. Open to launch:</strong> Separate your fingers to release the bird and knock down the pigs!</p>
                  <p style={{ color: '#94a3b8' }}>
                    <strong>Mouse & Keyboard:</strong> You can also click & drag the bird with a mouse. Shortcuts: <code>Esc</code> pause, <code>R</code> restart, <code>F</code> fullscreen, <code>M</code> mute.
                  </p>
                </div>
                <button className="btn btn-primary" onClick={() => setShowHowToPlay(false)}>
                  Got It
                </button>
              </div>
            </div>
          )}

          {showSettings && (
            <SettingsPanel
              settings={settings}
              onUpdate={updateSettings}
              onClose={() => setShowSettings(false)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
