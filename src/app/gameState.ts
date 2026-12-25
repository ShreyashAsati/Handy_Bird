import type { CameraState } from '../camera/CameraTypes';
import type { TrackingStatus } from '../handTracking/GestureTypes';
import type { GameSettings } from '../game/GameConfig';
import { DEFAULT_SETTINGS } from '../game/GameConfig';

export type AppScreen =
  | 'menu'
  | 'camera-setup'
  | 'playing'
  | 'victory'
  | 'defeat';

export type ContextualHint =
  | 'PINCH TO GRAB'
  | 'PULL BACK TO AIM'
  | 'RELEASE TO LAUNCH'
  | 'WAIT FOR SETTLING'
  | 'HOLD PINCH STEADY';

export interface HudSnapshot {
  levelId: number;
  levelName: string;
  score: number;
  remainingBirds: number;
  totalBirds: number;
  remainingPigs: number;
  totalPigs: number;
  hint: ContextualHint;
  isPaused: boolean;
  stars: number;
  hasNextLevel: boolean;
  trackingStatus: TrackingStatus;
  gestureState: string;
}

export interface AppUIState {
  screen: AppScreen;
  showHowToPlay: boolean;
  showSettings: boolean;
  settings: GameSettings;
  camera: CameraState;
  hud: HudSnapshot;
}

export const INITIAL_HUD: HudSnapshot = {
  levelId: 1,
  levelName: 'Timber Fortress',
  score: 0,
  remainingBirds: 3,
  totalBirds: 3,
  remainingPigs: 3,
  totalPigs: 3,
  hint: 'PINCH TO GRAB',
  isPaused: false,
  stars: 0,
  hasNextLevel: false,
  trackingStatus: 'initializing',
  gestureState: 'IDLE',
};

export const INITIAL_APP_STATE: AppUIState = {
  screen: 'menu',
  showHowToPlay: false,
  showSettings: false,
  settings: { ...DEFAULT_SETTINGS },
  camera: {
    status: 'idle',
    errorMessage: null,
    width: 0,
    height: 0,
  },
  hud: INITIAL_HUD,
};
