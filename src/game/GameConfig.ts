export interface GameSettings {
  pinchStartThreshold: number;
  pinchReleaseThreshold: number;
  handSmoothing: number; // 0..0.95 (higher = smoother, lower = snappier)
  launchSensitivity: number; // multiplier on pull-to-velocity
  overlayOpacity: number; // 0..0.8
  showTrajectory: boolean;
  showHandSkeleton: boolean;
  soundEnabled: boolean;
  volume: number; // 0..1
}

export const DEFAULT_SETTINGS: GameSettings = {
  pinchStartThreshold: 0.30,
  pinchReleaseThreshold: 0.45,
  handSmoothing: 0.35,
  launchSensitivity: 1.0,
  overlayOpacity: 0.28,
  showTrajectory: true,
  showHandSkeleton: true,
  soundEnabled: true,
  volume: 0.7,
};

export const GAME_CONFIG = {
  logicalWidth: 1280,
  logicalHeight: 720,
  groundY: 642,
  groundHeight: 160,
  gravity: 1.0,
  fixedTimeStep: 1 / 60,
  maxDelta: 0.05,
  slingshot: {
    heightOffset: 175,
    maxPullRadius: 125,
    minPullDistance: 18,
    maxLaunchSpeed: 22,
    baseVelocityFactor: 0.175,
    grabRadius: 78,
    elasticColor: '#3B2314',
    bandThickness: 9,
    trajectoryDotCount: 18,
    trajectoryStepTicks: 2.0,
  },
  handTracking: {
    trackingLostTimeoutMs: 450,
    targetFps: 30,
  },
  settling: {
    linearVelocityThreshold: 0.45,
    angularVelocityThreshold: 0.06,
    stableDurationMs: 1100,
    maxFlightTimeMs: 6500,
    afterLaunchDelayMs: 600,
  },
  worldBounds: {
    left: -200,
    right: 1580,
    bottom: 900,
  },
} as const;
