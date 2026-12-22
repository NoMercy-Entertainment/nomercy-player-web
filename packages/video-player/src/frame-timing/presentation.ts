// The backend owns the clock. An overlay supplies its own payload for
// each render and can invalidate in-flight work by advancing its revision.
export interface PresentationTime {
  mediaTimeMs: number;
  rate: number;
  discontinuity: number;
  prepareAtMs?: number;
}

interface Revision {
  token: number;
  generation: number;
}

export interface Frame extends Revision {
  kind: 'frame' | 'held' | 'unchanged' | 'empty';
  nextChangeAtMs: number | null;
}

export type Presented<F extends Frame> = F | (Frame & { kind: 'empty' | 'unchanged' });

export interface FrameSink<F extends Frame> {
  render(time: PresentationTime, force?: boolean): Promise<F>;
  stats(): Revision;
}
