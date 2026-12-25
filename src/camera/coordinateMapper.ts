import type { Vec2 } from '../utils/math';
import { clamp } from '../utils/math';
import { computeCoverCrop, LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../utils/coordinateUtils';

export interface NormalizedLandmark {
  x: number;
  y: number;
  z?: number;
}

export interface VideoStageInfo {
  videoWidth: number;
  videoHeight: number;
  stageWidth: number;
  stageHeight: number;
  mirror: boolean;
}

/**
 * Transforms a MediaPipe normalized landmark (0..1 in unmirrored source video frame)
 * into logical game stage coordinates (1280x720), accounting for:
 * 1. Horizontal mirroring of the webcam display (so visual hand and cursor align).
 * 2. CSS `object-fit: cover` cropping when video and stage aspect ratios differ.
 */
export function mapLandmarkToLogical(
  landmark: NormalizedLandmark,
  info: VideoStageInfo
): Vec2 {
  const crop = computeCoverCrop(
    info.videoWidth,
    info.videoHeight,
    info.stageWidth,
    info.stageHeight
  );

  // Convert source video normalized coord into cropped visible normalized coord
  const unmirroredX = (landmark.x - crop.offsetX) / crop.visibleWidth;
  const visibleY = (landmark.y - crop.offsetY) / crop.visibleHeight;

  // Mirror horizontally to match CSS `transform: scaleX(-1)` on the video element
  const finalXNorm = info.mirror ? 1 - unmirroredX : unmirroredX;

  return {
    x: clamp(finalXNorm, -0.2, 1.2) * LOGICAL_WIDTH,
    y: clamp(visibleY, -0.2, 1.2) * LOGICAL_HEIGHT,
  };
}

/**
 * Maps an array of normalized landmarks to logical coordinates.
 */
export function mapLandmarksToLogical(
  landmarks: NormalizedLandmark[],
  info: VideoStageInfo
): Vec2[] {
  return landmarks.map((lm) => mapLandmarkToLogical(lm, info));
}
