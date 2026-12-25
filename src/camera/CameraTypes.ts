export type CameraStatus =
  | 'idle'
  | 'requesting'
  | 'connected'
  | 'denied'
  | 'unavailable'
  | 'disconnected';

export interface CameraState {
  status: CameraStatus;
  errorMessage: string | null;
  width: number;
  height: number;
}
