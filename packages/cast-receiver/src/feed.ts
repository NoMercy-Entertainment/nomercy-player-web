/** One timed metadata entry. The sender decides the content; the receiver only follows the media clock. */
export interface FeedEntry {
  /** Media seconds at which the entry starts. Missing on a live entry. */
  at?: number;
  title?: string;
  artist?: string;
  album?: string;
  cover?: string;
  backdrop?: string;
  themeColor?: string;
  /** Media seconds the progress bar draws while this entry is active. */
  range?: { start: number; end: number };
  /** The small "up next" line. */
  next?: { title?: string; cover?: string };
}

export type FeedMessage =
  | { type: 'feed'; entries: FeedEntry[] } |
  { type: 'live'; entry: FeedEntry };

const TEXT_FIELDS = ['title', 'artist', 'album', 'cover', 'backdrop', 'themeColor'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string'
    ? value
    : undefined;
}

function sanitize(raw: unknown): FeedEntry | null {
  if (!isRecord(raw))
    return null;

  const entry: FeedEntry = {};

  if (typeof raw['at'] === 'number' && Number.isFinite(raw['at'])) {
    entry.at = raw['at'];
  }

  for (const field of TEXT_FIELDS) {
    const value = text(raw[field]);

    if (value !== undefined) {
      entry[field] = value;
    }
  }

  const range = raw['range'];

  if (isRecord(range) && typeof range['start'] === 'number' && typeof range['end'] === 'number' && range['end'] > range['start']) {
    entry.range = {
      start: range['start'],
      end: range['end'],
    };
  }

  const next = raw['next'];

  if (isRecord(next)) {
    const line: NonNullable<FeedEntry['next']> = {};
    const title = text(next['title']);
    const cover = text(next['cover']);

    if (title !== undefined) {
      line.title = title;
    }

    if (cover !== undefined) {
      line.cover = cover;
    }

    entry.next = line;
  }

  return entry;
}

/** Returns the feed or live message in the data, or `null` when it is neither (entries without a numeric `at` are dropped from a feed). */
export function parseFeedMessage(data: unknown): FeedMessage | null {
  if (!isRecord(data))
    return null;

  if (data['type'] === 'feed' && Array.isArray(data['entries'])) {
    const entries = data['entries']
      .map(sanitize)
      .filter((entry): entry is FeedEntry & { at: number } => entry?.at !== undefined)
      .sort((a, b) => a.at - b.at);

    return {
      type: 'feed',
      entries,
    };
  }

  if (data['type'] === 'live') {
    const entry = sanitize(data['entry']);

    return entry
      ? {
          type: 'live',
          entry,
        }
      : null;
  }

  return null;
}

/** Index of the last entry that starts at or before `time`, or `-1`. `entries` are sorted by `at`. */
export function activeEntry(entries: readonly FeedEntry[], time: number): number {
  let index = -1;

  for (let i = 0; i < entries.length; i++) {
    if ((entries[i]!.at ?? 0) > time) break;

    index = i;
  }

  return index;
}
