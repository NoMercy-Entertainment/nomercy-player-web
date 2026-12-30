// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Default English translations bundle. Ships with the kit; consumers provide
 * additional bundles via `setup({ translations })` or runtime
 * `player.setLanguage(lang)`.
 *
 * Key namespace: `<scope>.<feature>.<message>`.
 *  - `core.*` keys live here (network / auth / setup / a11y announcements)
 *  - `plugin.<id>.*` keys live with their plugin
 *  - Each player library ships its own bundle for player-specific keys
 *
 * Plugins reach keys via `this.t('key')` (auto-namespaced under the plugin's id).
 * Player-level keys are reached via `player.t('core.network.timeout')`.
 */
export const enTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'No internet connection.',
  'core.network.timeout': 'The server takes too long to respond.',
  'core.network.serverError': 'The server is having issues. Try again in a moment.',
  'core.network.notFound': 'That content could not be found.',
  'core.network.rateLimited': 'Too many requests. Please slow down.',

  // Auth
  'core.auth.unauthenticated': 'You need to sign in again.',
  'core.auth.forbidden': 'Your account doesn\'t have access to this content.',
  'core.auth.refreshFailed': 'Could not refresh your session. Please sign in again.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Tap or click anywhere to start playback.',
  'core.policy.userGestureRequired': 'Tap to enable audio.',
  'core.policy.pipDenied': 'Picture-in-picture is not allowed in this context.',
  'core.policy.fullscreenDenied': 'Fullscreen is not allowed in this context.',
  'core.policy.wakeLockDenied': 'The screen may dim during playback.',

  // Media
  'core.media.unsupported': 'This device cannot play this format.',

  'core.player.problem': 'The player has a problem.',
  'core.subtitles.unavailable': 'Subtitles are unavailable.',
  'core.cast.stopped': 'Casting has stopped.',
  'core.cast.unavailable': 'Casting is unavailable.',
  'core.cast.requestFailed': 'The cast device cannot complete this request.',
  'core.lyrics.unavailable': 'Lyrics are unavailable.',
  'core.policy.outputPickUnavailable': 'The sound output cannot be changed on this device.',
  'core.policy.audioOutputBlocked': 'The change to this sound output was blocked.',
  'core.policy.audioOutputPermissionDenied': 'Permission to use this sound output was denied.',
  'core.policy.audioOutputGone': 'This sound output is no longer available.',
  'core.policy.audioOutputFailed': 'The sound output could not be changed.',
  'core.policy.audioOutputTimeout': 'The sound output did not respond in time.',
  'core.media.video': 'This device cannot play this video.',
  'core.media.sound': 'This device cannot play this sound.',
  'core.media.screen': 'This screen cannot show this video.',
  'core.media.output': 'Your sound output cannot play this sound.',
  'core.media.decodeFailed': 'Playback failed — switching to the next available source.',
  'core.media.allDecodeFailed': 'This cannot be played here.',

  // DRM
  'core.drm.outputProtection': 'Your display does not meet the protection requirements for this content.',
  'core.drm.licenseFailed': 'Could not get a license for this content.',
  'core.drm.keySystemUnsupported': 'This device cannot play protected files.',

  // State / dev
  'core.state.queueEmpty': 'There is nothing in the queue.',
  'core.state.notReady': 'The player is not ready yet.',

  // A11y announcements
  'core.a11y.playing': 'Playing {title}',
  'core.a11y.paused': 'Paused',
  'core.a11y.stopped': 'Stopped',
  'core.a11y.seeking': 'Seeking to {time}',
  'core.a11y.trackChange': 'Now playing {title}',
  'core.a11y.error': 'An error occurred during playback',
  'core.a11y.muted': 'Muted',
  'core.a11y.unmuted': 'Unmuted',

  // Why a part of a source cannot play here
  'core.reason.video_codec_missing': 'This device cannot play {codec} video.',
  'core.reason.sound_codec_missing': 'This device cannot play {codec} sound.',
  'core.reason.container_unsupported': 'This player cannot open {source} files.',
  'core.reason.video_profile_unsupported': 'This device cannot play this kind of {codec}.',
  'core.reason.video_chroma_unsupported': 'This device cannot play {source} color detail.',
  'core.reason.video_bit_depth_unsupported': 'The video is {source}-bit. This device plays up to {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'This device cannot play HDR version {source}.',
  'core.reason.video_size_unsupported': 'The picture is too large for this device.',
  'core.reason.video_frame_rate_unsupported': 'The video has {source} frames per second. This device plays up to {device}.',
  'core.reason.video_level_unsupported': 'The video is too demanding for this device.',
  'core.reason.video_bitrate_unsupported': 'The video holds more data than this device can read.',
  'core.reason.video_interlaced_unsupported': 'This device cannot play interlaced video.',
  'core.reason.screen_no_hdr': 'This screen cannot show HDR.',
  'core.reason.screen_hdr_format_unsupported': 'This screen cannot show {source}.',
  'core.reason.sound_version_unsupported': 'This device cannot play this version of {codec} sound.',
  'core.reason.sound_channels_unsupported': 'The sound has {source} channels. This device plays up to {device}.',
  'core.reason.sound_sample_rate_unsupported': 'This device cannot play {source} Hz sound.',
  'core.reason.sound_bit_depth_unsupported': 'This device cannot play {source}-bit sound.',
  'core.reason.output_passthrough_unsupported': 'Your speaker or receiver cannot play {source} sound.',
  'core.reason.output_channels_unsupported': 'Your sound output takes up to {device} channels.',
  'core.reason.output_sample_rate_unsupported': 'Your sound output cannot play {source} Hz sound.',
  'core.reason.video_property_unsupported': 'This device cannot play this video ({property}).',
  'core.reason.screen_property_unsupported': 'This screen cannot show this video ({property}).',
  'core.reason.sound_property_unsupported': 'This device cannot play this sound ({property}).',
  'core.reason.output_property_unsupported': 'Your sound output cannot play this sound ({property}).',
  'core.reason.container_codec_pair_unsupported': 'This player cannot play {codec} in this kind of file.',
  'core.reason.video_combination_unsupported': 'This size and frame rate together are too much for this device.',
  'core.reason.sound_combination_unsupported': 'This device cannot play this sound in this form.',
  'core.reason.measured_decode_error': 'This version stopped on this device.',
  'core.reason.measured_black_picture': 'This version showed no picture on this device.',
  'core.reason.measured_no_sound': 'This version gave no sound on this device.',

  // What takes an ability away right now
  'core.reason.device_hot': 'The device is too warm for this quality.',
  'core.reason.device_busy': 'The device is too busy for this quality.',
  'core.reason.power_saving': 'Power saving is on.',
  'core.reason.low_memory': 'The device is low on memory.',
  'core.reason.decoders_in_use': 'Another app is playing video.',
  'core.reason.screen_hdcp_missing': 'The cable or screen does not allow protected video.',
  'core.reason.turned_off_by_user': 'This is off in the settings.',
  'core.reason.output_in_use': 'Another app uses the sound output.',
  'core.reason.line_too_slow': 'Your connection is too slow for this version.',

  // Why a part of a source plays
  'core.reason.system_says_smooth': 'Plays well.',
  'core.reason.system_says_yes': 'Can be opened.',
  'core.reason.system_says_rough': 'Plays, but may stutter.',
  'core.reason.no_decoder_chip': 'Plays without a video chip, so it may stutter.',
  'core.reason.measured_smooth': 'Played well before on this device.',
  'core.reason.measured_dropped_frames': 'Stuttered before on this device.',
  'core.reason.screen_shows_range': 'The screen shows it as it is.',
  'core.reason.screen_shows_base_range': 'The screen shows this HDR video without its extra data.',
  'core.reason.screen_range_mapped': 'HDR is shown as normal color.',
  'core.reason.output_plays': 'The sound plays.',
  'core.reason.output_passthrough': 'The sound goes to your receiver untouched.',
  'core.reason.output_bit_perfect': 'The sound is not changed at all.',
  'core.reason.output_resampled': 'The sound is changed to another sample rate.',
  'core.reason.output_downmixed': 'Surround is played as fewer channels.',
  'core.reason.line_fits': 'Your connection is fast enough.',

  // Why nobody knows whether it plays
  'core.reason.system_no_answer': 'The device gave no answer. We try it.',
  'core.reason.system_unreliable': 'The device\'s answer cannot be trusted. We try it.',
  'core.reason.source_value_missing': 'A fact about this file is missing. We try it.',
  'core.reason.line_not_measured': 'The connection is not measured yet.',

  // Faults
  'core.reason.network_unreachable': 'The server cannot be reached.',
  'core.reason.source_missing': 'This file is not on the server now.',
  'core.reason.source_corrupt': 'This file is damaged.',
  'core.reason.source_protected': 'This file is copy protected.',
  'core.reason.access_denied': 'You have no access to this.',
  'core.reason.server_error': 'The server has a problem.',
  'core.reason.server_busy': 'The server is busy with other viewers.',
  'core.reason.server_cannot_make': 'This server cannot make another version.',
  'core.reason.offer_stale': 'The file has changed.',
  'core.reason.stopped_by_user': 'Stopped.',
  'core.reason.engine_failed': 'The player cannot start.',
  'core.reason.unexplained_error': 'This cannot be played here.',
  'core.reason.nothing_left': 'No version of this plays here: {reason}.',

  // Kit plugin lifecycle (consumer-facing)
  'plugin.tab-leader.lost': 'Playback paused — another tab is now playing.',
  'plugin.media-session.unsupported': 'OS media controls are not available in this browser.',

  // Chapters
  'core.chapters.untitled': 'Chapter',
};

/**
 * Pre-shipped translations object — consumers spread this into their
 * `setup({ translations })` config to inherit defaults.
 *
 * @example
 * setup({
 *   language: 'nl',
 *   translations: {
 *     ...defaultTranslations,
 *     nl: { ...nlBundle },
 *   },
 * });
 */
export const defaultTranslations = {
  en: enTranslations,
} as const;

export default enTranslations;
