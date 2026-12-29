// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

/** Where an error came from. `kind` says what `id` may be. */
export type ErrorScope =
  /** The player itself: queue, item, state, setup. */
  { kind: 'core' } |
  /** The part that drives the sound or picture hardware. */
  { kind: 'backend'; id: 'audio-element' | 'webaudio' | 'video' | 'html5' | 'mse' | 'webcodecs' } |
  /** The stream reader. */
  { kind: 'stream'; id: 'native' | 'hls' | 'dash' } |
  /** A file of timed lines: lyrics, subtitles, thumbnails. */
  { kind: 'cue'; id: 'lrc' | 'vtt' | 'sprite-vtt' | 'ttml' } |
  /** A request or its answer. */
  { kind: 'network' } |
  /** Sign-in and permission. */
  { kind: 'auth' } |
  /** A plugin. */
  { kind: 'plugin'; id: string };
