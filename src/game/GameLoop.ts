export type LoopCallback = (deltaSeconds: number, nowMs: number) => void;

export class GameLoop {
  private rafId: number | null = null;
  private lastTimeMs = 0;
  private running = false;
  private readonly callback: LoopCallback;

  constructor(callback: LoopCallback) {
    this.callback = callback;
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimeMs = performance.now();
    this.tick(this.lastTimeMs);
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public isRunning(): boolean {
    return this.running;
  }

  private tick = (nowMs: number): void => {
    if (!this.running) return;
    const rawDelta = (nowMs - this.lastTimeMs) / 1000;
    this.lastTimeMs = nowMs;
    const deltaSeconds = Math.min(Math.max(rawDelta, 0), 0.05);
    this.callback(deltaSeconds, nowMs);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
