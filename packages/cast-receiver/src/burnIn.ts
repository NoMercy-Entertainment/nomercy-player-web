export interface BurnInOptions {
  /** Milliseconds between drift steps. Default 30000. */
  driftMs?: number;
  /** Milliseconds without activity before the view dims. Default 300000. */
  dimAfterMs?: number;
  /** Size of a drift step in px. Default 10. */
  driftPx?: number;
}

const STEPS: ReadonlyArray<readonly [number, number]> = [[0, 0], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

/** Slow drift and a dim after idle, only while the now-playing view is lit. Sets `--drift-x`, `--drift-y` and `data-dim` on the root. */
export class BurnInGuard {
  private drift: ReturnType<typeof setInterval> | null = null;
  private dim: ReturnType<typeof setTimeout> | null = null;
  private step = 0;

  constructor(private readonly root: HTMLElement, private readonly options: BurnInOptions = {}) {
    root.dataset['dim'] = 'off';
  }

  get running(): boolean {
    return this.drift !== null;
  }

  start(): void {
    if (this.running) return;

    this.step = 0;
    this.place();

    this.drift = setInterval(() => {
      this.step = (this.step + 1) % STEPS.length;
      this.place();
    }, this.options.driftMs ?? 30000);

    this.arm();
  }

  /** Something changed on screen: undim and restart the idle wait. */
  poke(): void {
    if (!this.running) return;

    this.root.dataset['dim'] = 'off';
    this.arm();
  }

  stop(): void {
    if (this.drift !== null) {
      clearInterval(this.drift);
    }

    if (this.dim !== null) {
      clearTimeout(this.dim);
    }

    this.drift = null;
    this.dim = null;
    this.root.style.removeProperty('--drift-x');
    this.root.style.removeProperty('--drift-y');
    this.root.dataset['dim'] = 'off';
  }

  private arm(): void {
    if (this.dim !== null) {
      clearTimeout(this.dim);
    }

    this.dim = setTimeout(() => {
      this.dim = null;
      this.root.dataset['dim'] = 'on';
    }, this.options.dimAfterMs ?? 300000);
  }

  private place(): void {
    const px = this.options.driftPx ?? 10;
    const [x, y] = STEPS[this.step]!;

    this.root.style.setProperty('--drift-x', `${x * px}px`);
    this.root.style.setProperty('--drift-y', `${y * px}px`);
  }
}
