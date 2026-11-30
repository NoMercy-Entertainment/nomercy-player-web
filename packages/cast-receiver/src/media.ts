/** The fields of a Cast `MediaInformation` the receiver reads. */
export interface CastMedia {
  contentId?: string;
  contentType?: string;
  duration?: number | null;
  metadata?: CastMetadata | null;
  customData?: { backdrop?: string; themeColor?: string } | null;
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

export function nowPlaying(media: CastMedia): NowPlaying {
  const meta = media.metadata ?? {};

  return {
    title: meta.title ?? '',
    artist: meta.artist ?? meta.albumArtist ?? meta.subtitle ?? '',
    album: meta.albumName ?? '',
    cover: meta.images?.[0]?.url ?? '',
    backdrop: media.customData?.backdrop ?? '',
    themeColor: PLAIN_COLOR.test(media.customData?.themeColor ?? '')
      ? media.customData!.themeColor!
      : '',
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
