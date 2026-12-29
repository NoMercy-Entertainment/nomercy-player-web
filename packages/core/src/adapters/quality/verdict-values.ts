// Generated from the player contract (nomercy-player-conformance, contract/source).
// Do not edit: change the source and run `yarn generate:code`.

/** The parts of a source that each get their own verdict, in the order they are named. */
export const SOURCE_PARTS = [
  /** The file or stream format around the picture and the sound. */
  'container',
  /** What turns the video data into pictures. */
  'video_decoder',
  /** What shows the picture. */
  'screen',
  /** What turns the sound data into samples. */
  'sound_decoder',
  /** What plays the sound out. */
  'sound_output',
  /** The network between the server and the player. */
  'line',
] as const;

export type Part = (typeof SOURCE_PARTS)[number];

/** Where an error sits: a part of a source, the server that gives it, or the engine that plays it. */
export const ERROR_PARTS = [
  ...SOURCE_PARTS,
  /** The server that gives the source. */
  'server',
  /** The engine that plays the source. */
  'engine',
] as const;

export type ErrorPart = (typeof ERROR_PARTS)[number];

/** The closed list of reasons, by the kind of verdict that may carry them. */
export const REASON_CODES = {
  codec: [
    /** Nothing here can decode this kind of video. */
    'video_codec_missing',
    /** Nothing here can decode this kind of sound. */
    'sound_codec_missing',
  ],
  property: [
    /** The container cannot be read. */
    'container_unsupported',
    /** The video profile is one the decoder does not have. */
    'video_profile_unsupported',
    /** The color sampling of the video cannot be decoded. */
    'video_chroma_unsupported',
    /** The video uses more bits per color than the decoder takes. */
    'video_bit_depth_unsupported',
    /** The decoder does not know this kind of HDR. */
    'video_hdr_format_unsupported',
    /** The picture is larger than the decoder takes. */
    'video_size_unsupported',
    /** There are more pictures per second than the decoder takes. */
    'video_frame_rate_unsupported',
    /** The video level is above what the decoder takes. */
    'video_level_unsupported',
    /** The video carries more data per second than the decoder takes. */
    'video_bitrate_unsupported',
    /** The decoder cannot play interlaced video. */
    'video_interlaced_unsupported',
    /** The screen has no HDR. */
    'screen_no_hdr',
    /** The screen does not show this kind of HDR. */
    'screen_hdr_format_unsupported',
    /** This version of the sound format cannot be decoded. */
    'sound_version_unsupported',
    /** The sound has more channels than the decoder takes. */
    'sound_channels_unsupported',
    /** The decoder does not take this sample rate. */
    'sound_sample_rate_unsupported',
    /** The decoder does not take this many bits per sample. */
    'sound_bit_depth_unsupported',
    /** The output cannot take this sound untouched. */
    'output_passthrough_unsupported',
    /** The output has fewer channels than the sound needs. */
    'output_channels_unsupported',
    /** The output does not take this sample rate. */
    'output_sample_rate_unsupported',
    /** The video decoder refuses a property not listed here. */
    'video_property_unsupported',
    /** The screen refuses a property not listed here. */
    'screen_property_unsupported',
    /** The sound decoder refuses a property not listed here. */
    'sound_property_unsupported',
    /** The sound output refuses a property not listed here. */
    'output_property_unsupported',
  ],
  combination: [
    /** This codec cannot be played inside this container. */
    'container_codec_pair_unsupported',
    /** Each video property works alone, not all of them together. */
    'video_combination_unsupported',
    /** Each sound property works alone, not all of them together. */
    'sound_combination_unsupported',
    /** Playing it here ended in a decode error. */
    'measured_decode_error',
    /** Playing it here showed a black picture. */
    'measured_black_picture',
    /** Playing it here gave no sound. */
    'measured_no_sound',
  ],
  now: [
    /** The device is too warm for this now. */
    'device_hot',
    /** The processor is too busy for this now. */
    'device_busy',
    /** Power saving is on. */
    'power_saving',
    /** There is too little free memory now. */
    'low_memory',
    /** Every decoder is taken now. */
    'decoders_in_use',
    /** The screen connection lacks the copy protection the source needs. */
    'screen_hdcp_missing',
    /** The viewer turned this off in the settings. */
    'turned_off_by_user',
    /** Another app holds the sound output. */
    'output_in_use',
    /** The network is too slow for this now. */
    'line_too_slow',
  ],
  accepted: [
    /** The system says this plays smoothly. */
    'system_says_smooth',
    /** The system says this plays, and no more. */
    'system_says_yes',
    /** The system says this plays with dropped pictures. */
    'system_says_rough',
    /** This plays, and the processor does the decoding. */
    'no_decoder_chip',
    /** It played smoothly here before. */
    'measured_smooth',
    /** It played here before and dropped pictures. */
    'measured_dropped_frames',
    /** The screen shows the full range of the source. */
    'screen_shows_range',
    /** The screen shows the plain layer under the HDR layer. */
    'screen_shows_base_range',
    /** The picture is mapped down to what the screen shows. */
    'screen_range_mapped',
    /** The output plays the sound. */
    'output_plays',
    /** The sound goes to the output untouched. */
    'output_passthrough',
    /** Every sample reaches the output unchanged. */
    'output_bit_perfect',
    /** The sample rate is changed for the output. */
    'output_resampled',
    /** The channels are mixed down for the output. */
    'output_downmixed',
    /** The network is fast enough. */
    'line_fits',
  ],
  unknown: [
    /** The system gave no answer. */
    'system_no_answer',
    /** The system gives answers here that are not to be trusted. */
    'system_unreliable',
    /** The source does not say the value that was needed. */
    'source_value_missing',
    /** The network speed is not measured yet. */
    'line_not_measured',
  ],
  fault: [
    /** No server answered. */
    'network_unreachable',
    /** The server has no such source. */
    'source_missing',
    /** The source is damaged. */
    'source_corrupt',
    /** The source is protected and cannot be unlocked here. */
    'source_protected',
    /** The server refuses this viewer. */
    'access_denied',
    /** The server failed. */
    'server_error',
    /** The server asks to try later. */
    'server_busy',
    /** The server cannot make a version that was asked for. */
    'server_cannot_make',
    /** The list of versions is no longer true. */
    'offer_stale',
    /** The viewer stopped it. */
    'stopped_by_user',
    /** The playing engine failed. */
    'engine_failed',
    /** It failed and nothing says why. */
    'unexplained_error',
    /** No version is left to try. */
    'nothing_left',
  ],
} as const satisfies Record<string, string[]>;
