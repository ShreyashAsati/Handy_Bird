import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { mapLandmarksToLogical } from '../camera/coordinateMapper';
import { midpoint } from '../utils/math';
import { GestureRecognizer } from './GestureRecognizer';
import { HandSmoother } from './HandSmoother';
import {
  HAND_LANDMARK_INDICES,
  type HandLandmarkSet,
  type TrackingStatus,
} from './GestureTypes';

const LOCAL_WASM_PATH = '/mediapipe/wasm';
const LOCAL_MODEL_PATH = '/mediapipe/models/hand_landmarker.task';
const CDN_WASM_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const CDN_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

type StatusListener = (status: TrackingStatus, error?: string | null) => void;

export class HandTrackingManager {
  private landmarker: HandLandmarker | null = null;
  private status: TrackingStatus = 'initializing';
  private errorMessage: string | null = null;
  private statusListeners = new Set<StatusListener>();
  private smoother = new HandSmoother(0.35);
  private lastVideoTime = -1;
  private lastTimestampMs = 0;
  private lastDetectWallMs = 0;
  private minDetectIntervalMs = 1000 / 30;
  private currentHand: HandLandmarkSet | null = null;
  private initPromise: Promise<boolean> | null = null;
  private destroyed = false;

  public getStatus(): TrackingStatus {
    return this.status;
  }

  public getErrorMessage(): string | null {
    return this.errorMessage;
  }

  public getCurrentHand(): HandLandmarkSet | null {
    return this.currentHand;
  }

  public setSmoothing(smoothing: number): void {
    this.smoother.setSmoothing(smoothing);
  }

  public subscribe(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status, this.errorMessage);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private setStatus(status: TrackingStatus, error: string | null = null): void {
    if (this.status === status && this.errorMessage === error) return;
    this.status = status;
    this.errorMessage = error;
    this.statusListeners.forEach((l) => l(status, error));
  }

  public async initialize(): Promise<boolean> {
    if (this.landmarker) return true;
    if (this.initPromise) return this.initPromise;

    this.setStatus('initializing');

    this.initPromise = (async () => {
      try {
        // Prefer local versioned assets first; fallback to pinned CDN if not present
        let wasmPath = LOCAL_WASM_PATH;
        let modelPath = LOCAL_MODEL_PATH;

        const [localWasmOk, localModelOk] = await Promise.all([
          this.assetExists(`${LOCAL_WASM_PATH}/vision_wasm_internal.js`),
          this.assetExists(LOCAL_MODEL_PATH),
        ]);

        if (!localWasmOk) wasmPath = CDN_WASM_PATH;
        if (!localModelOk) modelPath = CDN_MODEL_PATH;

        const vision = await FilesetResolver.forVisionTasks(wasmPath);

        if (this.destroyed) return false;

        try {
          this.landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: modelPath,
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.5,
            minHandPresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
        } catch {
          // Fallback to CPU delegate if GPU delegate fails
          this.landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: modelPath,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.5,
            minHandPresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          });
        }

        if (this.destroyed) {
          this.landmarker.close();
          this.landmarker = null;
          return false;
        }

        this.setStatus('searching');
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to initialize hand tracking.';
        this.setStatus('error', message);
        this.initPromise = null;
        return false;
      }
    })();

    return this.initPromise;
  }

  private async assetExists(url: string): Promise<boolean> {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') ?? '';
      // Vite SPA fallback returns HTML for missing files
      return res.ok && !contentType.includes('text/html');
    } catch {
      return false;
    }
  }

  /**
   * Processes a single video frame if a new frame is available and throttle permits.
   * Returns the latest tracked hand (or null if none detected).
   */
  public processFrame(
    video: HTMLVideoElement | null,
    stageWidth: number,
    stageHeight: number,
    nowMs: number
  ): HandLandmarkSet | null {
    if (!this.landmarker || !video || video.readyState < 2 || video.videoWidth === 0) {
      return this.currentHand;
    }

    // Throttle detection to ~30 FPS independent of 60 FPS render loop
    if (nowMs - this.lastDetectWallMs < this.minDetectIntervalMs) {
      return this.currentHand;
    }

    // Skip duplicate video frames
    if (video.currentTime === this.lastVideoTime) {
      return this.currentHand;
    }

    this.lastVideoTime = video.currentTime;
    this.lastDetectWallMs = nowMs;

    // Ensure monotonically increasing timestamp for detectForVideo
    const ts = Math.max(nowMs, this.lastTimestampMs + 1);
    this.lastTimestampMs = ts;

    let result;
    try {
      result = this.landmarker.detectForVideo(video, ts);
    } catch {
      return this.currentHand;
    }

    if (!result.landmarks || result.landmarks.length === 0) {
      this.currentHand = null;
      this.smoother.reset();
      if (this.status !== 'initializing' && this.status !== 'error') {
        this.setStatus('searching');
      }
      return null;
    }

    const rawLandmarks = result.landmarks[0];
    const logicalPoints = mapLandmarksToLogical(rawLandmarks, {
      videoWidth: video.videoWidth,
      videoHeight: video.videoHeight,
      stageWidth: stageWidth || video.videoWidth,
      stageHeight: stageHeight || video.videoHeight,
      mirror: true,
    });

    const thumbTip = logicalPoints[HAND_LANDMARK_INDICES.THUMB_TIP];
    const indexTip = logicalPoints[HAND_LANDMARK_INDICES.INDEX_TIP];
    const indexMcp = logicalPoints[HAND_LANDMARK_INDICES.INDEX_MCP];
    const pinkyMcp = logicalPoints[HAND_LANDMARK_INDICES.PINKY_MCP];
    const wrist = logicalPoints[HAND_LANDMARK_INDICES.WRIST];

    const rawCursor = midpoint(thumbTip, indexTip);
    const smoothedCursor = this.smoother.smoothPosition(rawCursor);

    const rawRatio = GestureRecognizer.computePinchRatio(thumbTip, indexTip, indexMcp, pinkyMcp);
    const smoothedRatio = this.smoother.smoothRatio(rawRatio);

    this.currentHand = {
      points: logicalPoints,
      cursor: smoothedCursor,
      thumbTip,
      indexTip,
      indexMcp,
      pinkyMcp,
      wrist,
      pinchRatio: smoothedRatio,
      timestampMs: ts,
    };

    if (this.status !== 'ready') {
      this.setStatus('ready');
    }

    return this.currentHand;
  }

  public dispose(): void {
    this.destroyed = true;
    this.currentHand = null;
    this.smoother.reset();
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
    this.initPromise = null;
  }
}
