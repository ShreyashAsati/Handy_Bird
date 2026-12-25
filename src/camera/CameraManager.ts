import type { CameraState, CameraStatus } from './CameraTypes';

type StatusListener = (state: CameraState) => void;

export class CameraManager {
  private stream: MediaStream | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private status: CameraStatus = 'idle';
  private errorMessage: string | null = null;
  private listeners = new Set<StatusListener>();
  private trackEndedHandler: (() => void) | null = null;

  public getState(): CameraState {
    return {
      status: this.status,
      errorMessage: this.errorMessage,
      width: this.videoElement?.videoWidth ?? 0,
      height: this.videoElement?.videoHeight ?? 0,
    };
  }

  public getVideoElement(): HTMLVideoElement | null {
    return this.videoElement;
  }

  public getStream(): MediaStream | null {
    return this.stream;
  }

  public isActive(): boolean {
    return this.status === 'connected' && this.stream !== null;
  }

  public subscribe(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const state = this.getState();
    this.listeners.forEach((listener) => listener(state));
  }

  private setStatus(status: CameraStatus, errorMessage: string | null = null): void {
    this.status = status;
    this.errorMessage = errorMessage;
    this.emit();
  }

  public attachVideoElement(video: HTMLVideoElement | null): void {
    this.videoElement = video;
    if (video && this.stream) {
      if (video.srcObject !== this.stream) {
        video.srcObject = this.stream;
      }
      video.play().catch(() => {
        // Ignore autoplay interruption; user interaction will resume if needed
      });
    }
  }

  public async start(): Promise<CameraState> {
    if (this.stream && this.status === 'connected') {
      return this.getState();
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.setStatus(
        'unavailable',
        'Webcam API is unavailable in this browser or context (requires HTTPS or localhost).'
      );
      return this.getState();
    }

    this.setStatus('requesting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 60 },
        },
        audio: false,
      });

      this.stream = stream;

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        this.trackEndedHandler = () => {
          this.stop();
          this.setStatus('disconnected', 'Camera was disconnected.');
        };
        videoTrack.addEventListener('ended', this.trackEndedHandler);
      }

      if (this.videoElement) {
        this.videoElement.srcObject = stream;
        await this.videoElement.play().catch(() => undefined);
      }

      this.setStatus('connected');
    } catch (err) {
      const error = err as DOMException | Error;
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        this.setStatus(
          'denied',
          'Camera permission was denied. Allow camera access in your browser settings or play with mouse.'
        );
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        this.setStatus('unavailable', 'No webcam was found on this device.');
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        this.setStatus('unavailable', 'Camera is already in use by another application.');
      } else {
        this.setStatus(
          'unavailable',
          error.message || 'Unable to access webcam.'
        );
      }
    }

    return this.getState();
  }

  public stop(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        if (this.trackEndedHandler) {
          track.removeEventListener('ended', this.trackEndedHandler);
        }
        track.stop();
      });
      this.stream = null;
    }
    this.trackEndedHandler = null;

    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }

    if (this.status !== 'disconnected') {
      this.setStatus('idle');
    }
  }
}
