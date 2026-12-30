export interface Place {
  index: number;
  seconds: number;
}

export interface ReceiverProgress {
  read: () => Place | null;
  write: (place: Place) => void;
}

export function saveProgress(progress: ReceiverProgress | undefined, place: Place): void {
  if (!progress) return;

  const saved = progress.read();

  if (saved && saved.index > place.index) return;

  if (saved?.index === place.index && saved.seconds >= place.seconds) return;

  progress.write(place);
}

export interface ReceiverTrack {
  type: string;
  trackId: number;
  language?: string;
  name?: string;
  trackContentType?: string;
}

export interface AudioChoice {
  language?: string;
  label?: string;
  codec?: string;
}

export interface Selection {
  autoplay?: boolean;
  media?: { tracks?: ReceiverTrack[] };
  customData?: { audio?: AudioChoice };
  activeTrackIds?: number[];
}

function score(track: ReceiverTrack, choice: AudioChoice): number {
  const variant = track.name === choice.label;
  const format = track.trackContentType?.split('/').pop() === choice.codec;

  return Number(variant) * 2 + Number(format);
}

export function bestAudio(tracks: ReceiverTrack[], choice: AudioChoice): ReceiverTrack | undefined {
  const matches = tracks.filter((track) => track.language === choice.language);

  matches.sort((left, right) => score(right, choice) - score(left, choice));

  return matches[0];
}

export function selectAudio(request: Selection): AudioChoice | undefined {
  const choice = request.customData?.audio;
  const tracks = request.media?.tracks;

  if (!choice?.language)
    return undefined;

  if (!Array.isArray(tracks))
    return choice;

  const audio = tracks.filter((track) => track.type === 'AUDIO');
  const selected = bestAudio(audio, choice);

  if (!selected)
    return choice;

  const ids = new Set(audio.map((track) => track.trackId));
  const other = request.activeTrackIds?.filter((id) => !ids.has(id)) ?? [];

  request.activeTrackIds = [...other, selected.trackId];

  return undefined;
}
