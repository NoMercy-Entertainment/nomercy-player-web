import type { NowPlaying } from './media';
import { groundColor } from './color';
import { formatClock } from './media';

type Part = 'backdrop' | 'tint' | 'cover' | 'title' | 'artist' | 'album' | 'fill' | 'time' |
  'next' | 'next-cover' | 'next-title' | 'brand' | 'brand-logo' | 'brand-name';

/** The now-playing block: plain elements, no animation, no gradients (Chromecast hardware is weak). */
export class NowPlayingView {
  readonly element: HTMLElement;
  private readonly parts = new Map<Part, HTMLElement>();
  private drawnSecond = -1;

  constructor(private readonly root: HTMLElement) {
    this.element = root.ownerDocument.createElement('section');
    this.element.dataset['part'] = 'now-playing';
    this.element.hidden = true;

    this.add(this.element, 'backdrop', 'img');
    this.add(this.element, 'tint', 'div');

    const hero = this.box(this.element, 'hero');

    this.add(hero, 'cover', 'img');

    const meta = this.box(hero, 'meta');

    this.add(meta, 'title', 'div');
    this.add(meta, 'artist', 'div');
    this.add(meta, 'album', 'div');

    const bar = root.ownerDocument.createElement('div');

    bar.dataset['part'] = 'bar';
    this.add(bar, 'fill', 'div');
    this.element.append(bar);
    this.add(this.element, 'time', 'div');

    const next = this.add(this.element, 'next', 'div');

    this.add(next, 'next-cover', 'img');
    this.add(next, 'next-title', 'div');
    next.hidden = true;

    const brand = this.add(this.element, 'brand', 'div');

    this.add(brand, 'brand-logo', 'img');
    this.add(brand, 'brand-name', 'div');
    brand.hidden = true;
    root.append(this.element);
  }

  show(info: NowPlaying): void {
    this.set('title', info.title);
    this.set('artist', info.artist);
    this.set('album', info.album);

    this.image('cover', info.cover);
    this.image('backdrop', info.backdrop);
    // A cover is too small and square to fill a TV sharp, so a cover sent as backdrop is shown blurred.
    this.parts.get('backdrop')!.toggleAttribute('data-blur', info.backdrop !== '' && info.backdrop === info.cover);

    this.accent(info.themeColor || info.brand?.accent || '');

    const next = this.parts.get('next')!;

    next.hidden = info.next === null;
    this.element.toggleAttribute('data-has-next', info.next !== null);
    this.set('next-title', info.next?.title ?? '');
    this.image('next-cover', info.next?.cover ?? '');

    this.parts.get('brand')!.hidden = info.brand === null;
    this.set('brand-name', info.brand?.name ?? '');
    this.image('brand-logo', info.brand?.logoUrl ?? '');
  }

  /** Sets the accent color and the darkened ground made from it, or the defaults for `''`. */
  accent(color: string): void {
    const ground = color === ''
      ? ''
      : groundColor(color);

    if (color === '') {
      this.root.style.removeProperty('--accent');
    } else {
      this.root.style.setProperty('--accent', color);
    }

    if (ground === '') {
      this.root.style.removeProperty('--ground');
    } else {
      this.root.style.setProperty('--ground', ground);
    }
  }

  private image(part: Part, url: string): void {
    const image = this.parts.get(part)!;

    if (url === '') {
      image.hidden = true;
      image.removeAttribute('src');

      return;
    }

    // Same url: keep the state its load gave (hidden after an error).
    if (image.getAttribute('src') === url) return;

    image.hidden = false;
    image.setAttribute('src', url);
  }

  /** Redraws at most once per whole second. A `range` draws that span of the media instead of the whole. */
  progress(current: number, duration: number, range: { start: number; end: number } | null = null): void {
    const second = Math.floor(current);

    if (second === this.drawnSecond || (current < this.drawnSecond && this.drawnSecond - current < 0.25)) return;

    this.drawnSecond = second;

    const position = range
      ? Math.min(Math.max(current - range.start, 0), range.end - range.start)
      : current;
    const span = range
      ? range.end - range.start
      : duration;
    const percent = span > 0
      ? Math.min(100, (position / span) * 100)
      : 0;

    this.parts.get('fill')!.style.width = `${Number(percent.toFixed(1))}%`;

    this.set('time', span > 0
      ? `${formatClock(position)} / ${formatClock(span)}`
      : formatClock(position));
  }

  /** Forgets the drawn second so the next progress call draws. */
  reset(): void {
    this.drawnSecond = -1;
  }

  private box(parent: HTMLElement, name: string): HTMLElement {
    const element = parent.ownerDocument.createElement('div');

    element.dataset['part'] = name;
    parent.append(element);

    return element;
  }

  private add(parent: HTMLElement, part: Part, tag: string): HTMLElement {
    const element = parent.ownerDocument.createElement(tag);

    element.dataset['part'] = part;

    if (tag === 'img') {
      // A failed load would draw the browser's broken-image icon on the TV.
      element.addEventListener('error', () => { element.hidden = true; });
    }

    this.parts.set(part, element);
    parent.append(element);

    return element;
  }

  private set(part: Part, value: string): void {
    this.parts.get(part)!.textContent = value;
  }
}
