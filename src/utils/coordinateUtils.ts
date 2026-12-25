import type { Vec2 } from './math';

export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export interface StageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Computes the visible source crop inside a video frame when rendered with
 * CSS `object-fit: cover` into a stage of given dimensions.
 */
export function computeCoverCrop(
  videoWidth: number,
  videoHeight: number,
  stageWidth: number,
  stageHeight: number
): { offsetX: number; offsetY: number; visibleWidth: number; visibleHeight: number } {
  if (videoWidth <= 0 || videoHeight <= 0 || stageWidth <= 0 || stageHeight <= 0) {
    return { offsetX: 0, offsetY: 0, visibleWidth: 1, visibleHeight: 1 };
  }

  const videoAspect = videoWidth / videoHeight;
  const stageAspect = stageWidth / stageHeight;

  if (videoAspect > stageAspect) {
    // Video is wider than stage; crop left and right sides
    const visibleWidth = stageAspect / videoAspect;
    return {
      offsetX: (1 - visibleWidth) * 0.5,
      offsetY: 0,
      visibleWidth,
      visibleHeight: 1,
    };
  } else {
    // Video is taller than stage; crop top and bottom
    const visibleHeight = videoAspect / stageAspect;
    return {
      offsetX: 0,
      offsetY: (1 - visibleHeight) * 0.5,
      visibleWidth: 1,
      visibleHeight,
    };
  }
}

/**
 * Converts a client pointer position (e.g. mouse event) to logical 1280x720 coordinates.
 */
export function clientToLogical(clientX: number, clientY: number, stageRect: StageRect): Vec2 {
  if (stageRect.width <= 0 || stageRect.height <= 0) {
    return { x: 0, y: 0 };
  }
  return {
    x: ((clientX - stageRect.left) / stageRect.width) * LOGICAL_WIDTH,
    y: ((clientY - stageRect.top) / stageRect.height) * LOGICAL_HEIGHT,
  };
}
