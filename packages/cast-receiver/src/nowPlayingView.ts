import type { NowPlaying } from './media';
import { formatClock } from './media';

type Part = 'backdrop' | 'tint' | 'cover' | 'title' | 'artist' | 'album' | 'fill' | 'time';

/** The now-playing block: plain elements, no animation, no gradients (Chromecast hardware is weak). */
export class NowPlayingView {
  readonly element: HTMLElement;
  private readonly parts = new Map<Part, HTMLElement>();
  private drawnSecond = -1;

  constructor(private readonly root: HTMLElement) {
    this.element = root.ownerDocument.createElement('section');
    this.element.dataset['part'] = 'now-playing';
    this.element.hidden = true;

    for (const [part, tag] of [
      ['backdrop', 'img'],
      ['tint', 'div'],
      ['cover', 'img'],
      ['title', 'div'],
      ['artist', 'div'],
      ['album', 'div'],
    ] as const) {
      this.add(this.element, part, tag);
    }

    const bar = root.ownerDocument.createElement('div');

    bar.dataset['part'] = 'bar';
    this.add(bar, 'fill', 'div');
    this.element.append(bar);
    this.add(this.element, 'time', 'div');
    root.append(this.element);
  }

  show(info: NowPlaying): void {
    this.set('title', info.title);
    this.set('artist', info.artist);
    this.set('album', info.album);

    this.image('cover', info.cover);
    this.image('backdrop', info.backdrop);

    if (info.themeColor === '') {
      this.root.style.removeProperty('--accent');
    } else {
      this.root.style.setProperty('--accent', info.themeColor);
    }
  }

  private image(part: Part, url: string): void {
    const image = this.parts.get(part)!;

    image.hidden = url === '';

    if (url === '') {
      image.removeAttribute('src');

      return;
    }

    if (image.getAttribute('src') !== url) {
      image.setAttribute('src', url);
    }
  }

  /** Redraws at most once per whole second. */
  progress(current: number, duration: number): void {
    const second = Math.floor(current);

    if (second === this.drawnSecond) return;

    this.drawnSecond = second;

    const percent = duration > 0
      ? Math.min(100, (current / duration) * 100)
      : 0;

    this.parts.get('fill')!.style.width = `${Number(percent.toFixed(1))}%`;

    this.set('time', duration > 0
      ? `${formatClock(current)} / ${formatClock(duration)}`
      : formatClock(current));
  }

  /** Forgets the drawn second so the next progress call draws. */
  reset(): void {
    this.drawnSecond = -1;
  }

  private add(parent: HTMLElement, part: Part, tag: string): void {
    const element = parent.ownerDocument.createElement(tag);

    element.dataset['part'] = part;
    this.parts.set(part, element);
    parent.append(element);
  }

  private set(part: Part, value: string): void {
    this.parts.get(part)!.textContent = value;
  }
}
