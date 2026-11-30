import type { FeedEntry } from './feed';

/** The fields of a Cast `MediaInformation` the receiver reads. */
export interface CastMedia {
  contentId?: string;
  contentType?: string;
  duration?: number | null;
  metadata?: CastMetadata | null;
  customData?: {
    backdrop?: string;
    themeColor?: string;
    brand?: Brand;
  } | null;
}

/** Optional branding the sender passes in `customData.brand`. */
export interface Brand {
  name?: string;
  logoUrl?: string;
  accent?: string;
}

export interface CastMetadata {
  metadataType?: number;
  title?: string;
  subtitle?: string;
  artist?: string;
  albumArtist?: string;
  albumName?: string;
  images?: Array<{ url?: string }>;
}

export interface NowPlaying {
  title: string;
  artist: string;
  album: string;
  cover: string;
  /** Backdrop image URL, or `''`. */
  backdrop: string;
  /** A plain CSS color, or `''`. */
  themeColor: string;
  /** The "up next" line, or `null`. */
  next: { title: string; cover: string } | null;
  /** The span the progress bar draws, in media seconds, or `null` for the whole media. */
  range: { start: number; end: number } | null;
  /** Branding, or `null`. `accent` is `''` when invalid. */
  brand: {
    name: string;
    logoUrl: string;
    accent: string;
  } | null;
}

const PLAIN_COLOR = /^(?:#[0-9a-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d\s.,%/]+\))$/i;

const MUSIC_TRACK = 3;

/** Audio is the dark, screen-less default; anything not clearly audio goes to the full-screen player. */
export function mediaKind(media: CastMedia): 'audio' | 'video' {
  const type = media.contentType?.toLowerCase() ?? '';
  const metadataType = media.metadata?.metadataType;

  return type.startsWith('audio/') || metadataType === MUSIC_TRACK
    ? 'audio'
    : 'video';
}

function plainColor(value: string | undefined): string {
  return PLAIN_COLOR.test(value ?? '')
    ? value!
    : '';
}

/** The entry's fields over the base; a missing field keeps the base value. */
export function applyEntry(base: NowPlaying, entry: FeedEntry): NowPlaying {
  const themeColor = plainColor(entry.themeColor);

  return {
    ...base,
    title: entry.title ?? base.title,
    artist: entry.artist ?? base.artist,
    album: entry.album ?? base.album,
    cover: entry.cover ?? base.cover,
    backdrop: entry.backdrop ?? base.backdrop,
    themeColor: themeColor || base.themeColor,
    range: entry.range ?? null,
    next: entry.next?.title
      ? {
          title: entry.next.title,
          cover: entry.next.cover ?? '',
        }
      : null,
  };
}

export function nowPlaying(media: CastMedia): NowPlaying {
  const meta = media.metadata ?? {};
  const brand = media.customData?.brand;

  return {
    next: null,
    range: null,
    brand: brand && (brand.name || brand.logoUrl)
      ? {
          name: brand.name ?? '',
          logoUrl: brand.logoUrl ?? '',
          accent: plainColor(brand.accent),
        }
      : null,
    title: meta.title ?? '',
    artist: meta.artist ?? meta.albumArtist ?? meta.subtitle ?? '',
    album: meta.albumName ?? '',
    cover: meta.images?.[0]?.url ?? '',
    backdrop: media.customData?.backdrop ?? '',
    themeColor: plainColor(media.customData?.themeColor),
  };
}

/** `m:ss`, or `h:mm:ss` from one hour. */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds)
    ? seconds
    : 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');

  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${s}`
    : `${m}:${s}`;
}
