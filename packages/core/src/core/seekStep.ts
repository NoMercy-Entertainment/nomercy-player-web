import { SKIP_SECONDS } from './playback-methods';

interface SeekSettings {
  options: { seekStep?: number };
  emit(event: 'seekStep', data: { seconds: number }): void;
}

export function validSeekStep(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function seekStep(this: SeekSettings): number;
export function seekStep(this: SeekSettings, seconds: number): void;

export function seekStep(this: SeekSettings, seconds?: number): number | void {
  const current = this.options.seekStep ?? SKIP_SECONDS;

  if (seconds === undefined)
    return current;

  if (!validSeekStep(seconds) || seconds === current) return;

  this.options.seekStep = seconds;
  this.emit('seekStep', { seconds });
}
