// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Punjabi core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'pa',
 *   translations: {
 *     ...defaultTranslations,
 *     pa: paTranslations,
 *   },
 * });
 */
export const paTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'ਇੰਟਰਨੈੱਟ ਸੰਪਰਕ ਨਹੀਂ।',
  'core.network.timeout': 'ਸਰਵਰ ਜਵਾਬ ਦੇਣ ਵਿੱਚ ਬਹੁਤ ਸਮਾਂ ਲੈ ਰਿਹਾ ਹੈ।',
  'core.network.serverError': 'ਸਰਵਰ ਨੂੰ ਸਮੱਸਿਆਵਾਂ ਹਨ। ਇੱਕ ਪਲ ਵਿੱਚ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।',
  'core.network.notFound': 'ਉਹ ਸਮੱਗਰੀ ਨਹੀਂ ਲੱਭੀ ਜਾ ਸਕੀ।',
  'core.network.rateLimited': 'ਬਹੁਤ ਸਾਰੀਆਂ ਬੇਨਤੀਆਂ। ਕਿਰਪਾ ਕਰਕੇ ਹੌਲੀ ਕਰੋ।',

  // Auth
  'core.auth.unauthenticated': 'ਦੁਬਾਰਾ ਸਾਈਨ ਇਨ ਕਰੋ।',
  'core.auth.forbidden': 'ਆਪਣੇ ਖਾਤੇ ਨੂੰ ਇਸ ਸਮੱਗਰੀ ਤੱਕ ਪਹੁੰਚ ਨਹੀਂ ਹੈ।',
  'core.auth.refreshFailed': 'ਆਪਣੇ ਸੈਸ਼ਨ ਨੂੰ ਤਾਜ਼ਾ ਨਹੀਂ ਕਰ ਸਕੇ। ਦੁਬਾਰਾ ਸਾਈਨ ਇਨ ਕਰੋ।',

  // Browser policy
  'core.policy.autoplayBlocked': 'ਪਲੇਬੈਕ ਸ਼ੁਰੂ ਕਰਨ ਲਈ ਕਿਤੇ ਵੀ ਟੈਪ ਜਾਂ ਕਲਿਕ ਕਰੋ।',
  'core.policy.userGestureRequired': 'ਆਡੀਓ ਨੂੰ ਸਮਰਥ ਬਣਾਉਣ ਲਈ ਟੈਪ ਕਰੋ।',
  'core.policy.pipDenied': 'ਇਸ ਸਵੇਰ ਵਿੱਚ ਸਤਰ-ਵਿੱਚ-ਸਤਰ ਅਨੁਮਤ ਨਹੀਂ ਹੈ।',
  'core.policy.fullscreenDenied': 'ਇਸ ਸਵੇਰ ਵਿੱਚ ਪੂਰੀ ਸਕ੍ਰੀਨ ਅਨੁਮਤ ਨਹੀਂ ਹੈ।',
  'core.policy.wakeLockDenied': 'ਪਲੇਬੈਕ ਦੌਰਾਨ ਸਕ੍ਰੀਨ ਹਲਕਾ ਹੋ ਸਕਦਾ ਹੈ।',

  // Media
  'core.media.unsupported': 'ਇਹ ਡਿਵਾਈਸ ਇਸ ਫਾਰਮੈਟ ਨੂੰ ਨਹੀਂ ਚਲਾ ਸਕਦੀ।',

  'core.player.problem': 'ਪਲੇਅਰ ਵਿੱਚ ਸਮੱਸਿਆ ਹੈ।',
  'core.subtitles.unavailable': 'ਉਪਸਿਰਲੇਖ ਉਪਲਬਧ ਨਹੀਂ ਹਨ।',
  'core.cast.stopped': 'ਕਾਸਟਿੰਗ ਰੁਕ ਗਈ ਹੈ।',
  'core.cast.unavailable': 'ਕਾਸਟ ਨਹੀਂ ਕੀਤਾ ਜਾ ਸਕਦਾ।',
  'core.cast.requestFailed': 'ਕਾਸਟ ਡਿਵਾਈਸ ਇਹ ਬੇਨਤੀ ਪੂਰੀ ਨਹੀਂ ਕਰ ਸਕਦੀ।',
  'core.lyrics.unavailable': 'ਗੀਤ ਦੇ ਬੋਲ ਉਪਲਬਧ ਨਹੀਂ ਹਨ।',
  'core.policy.outputPickUnavailable': 'ਇਸ ਡਿਵਾਈਸ ਤੇ ਸਾਊਂਡ ਆਉਟਪੁੱਟ ਨਹੀਂ ਬਦਲੀ ਜਾ ਸਕਦੀ।',
  'core.policy.audioOutputBlocked': 'ਸਾਊਂਡ ਆਉਟਪੁੱਟ ਬਦਲਣ ਤੋਂ ਰੋਕ ਦਿੱਤਾ ਗਿਆ।',
  'core.policy.audioOutputPermissionDenied': 'ਇਸ ਸਾਊਂਡ ਆਉਟਪੁੱਟ ਨੂੰ ਵਰਤਣ ਦੀ ਇਜਾਜ਼ਤ ਨਹੀਂ ਮਿਲੀ।',
  'core.policy.audioOutputGone': 'ਇਹ ਸਾਊਂਡ ਆਉਟਪੁੱਟ ਹੁਣ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।',
  'core.policy.audioOutputFailed': 'ਸਾਊਂਡ ਆਉਟਪੁੱਟ ਬਦਲੀ ਨਹੀਂ ਜਾ ਸਕੀ।',
  'core.policy.audioOutputTimeout': 'ਸਾਊਂਡ ਆਉਟਪੁੱਟ ਨੇ ਸਮੇਂ ਸਿਰ ਜਵਾਬ ਨਹੀਂ ਦਿੱਤਾ।',
  'core.media.video': 'ਇਹ ਡਿਵਾਈਸ ਇਹ ਵੀਡੀਓ ਨਹੀਂ ਚਲਾਉਂਦੀ।',
  'core.media.screen': 'ਇਹ ਸਕ੍ਰੀਨ ਇਹ ਵੀਡੀਓ ਨਹੀਂ ਦਿਖਾ ਸਕਦੀ।',
  'core.media.sound': 'ਇਹ ਡਿਵਾਈਸ ਇਹ ਆਡੀਓ ਨਹੀਂ ਚਲਾਉਂਦੀ।',
  'core.media.output': 'ਤੁਹਾਡਾ ਆਡੀਓ ਆਉਟਪੁੱਟ ਇਹ ਆਡੀਓ ਨਹੀਂ ਲੈਂਦਾ।',
  'core.media.decodeFailed': 'ਪਲੇਬੈਕ ਵਿਫਲ - ਅਗਲੇ ਉਪਲਬਧ ਸ੍ਰੋਤ ਵਿਚ ਸਵਿਚ ਕਰ ਰਿਹਾ ਹਾਂ।',
  'core.media.allDecodeFailed': 'ਇਹ ਇੱਥੇ ਨਹੀਂ ਚੱਲ ਸਕਦਾ।',

  // DRM
  'core.drm.outputProtection': 'ਆਪਣੀ ਡਿਸਪਲੇ ਇਸ ਸਮੱਗਰੀ ਲਈ ਸੁਰੱਖਿਆ ਲੋੜਾਂ ਪੂਰੀਆਂ ਨਹੀਂ ਕਰਦੀ।',
  'core.drm.licenseFailed': 'ਇਸ ਸਮੱਗਰੀ ਲਈ ਲਾਇਸੈਂਸ ਨਹੀਂ ਮਿਲ ਸਕਿਆ।',
  'core.drm.keySystemUnsupported': 'ਇਹ ਡਿਵਾਈਸ ਸੁਰੱਖਿਅਤ ਫਾਈਲਾਂ ਨਹੀਂ ਚਲਾ ਸਕਦੀ।',

  // State / dev
  'core.state.queueEmpty': 'ਕਤਾਰ ਵਿੱਚ ਕੁਝ ਵੀ ਨਹੀਂ।',
  'core.state.notReady': 'ਪਲੇਅਰ ਅਜੇ ਤਿਆਰ ਨਹੀਂ ਹੈ।',

  // A11y announcements
  'core.a11y.playing': '{title} ਚਲਾ ਰਿਹਾ ਹਾਂ',
  'core.a11y.paused': 'ਰੁਕਾ ਹੋਇਆ',
  'core.a11y.stopped': 'ਬੰਦ ਕੀਤਾ',
  'core.a11y.seeking': '{time} ਲਈ ਖੋਜ ਕਰ ਰਿਹਾ ਹਾਂ',
  'core.a11y.trackChange': 'ਹੁਣ {title} ਚਲਾ ਰਿਹਾ ਹਾਂ',
  'core.a11y.error': 'ਪਲੇਬੈਕ ਦੌਰਾਨ ਇੱਕ ਤਰੁੱਟੀ ਹੋਈ',
  'core.a11y.muted': 'ਮੰਤ',
  'core.a11y.unmuted': 'ਆਵਾਜ਼ ਚਾਲੂ',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'ਪਲੇਬੈਕ ਰੋਕਿਆ ਗਿਆ — ਇਕ ਹੋਰ ਟ੍ਰੈਬ ਹੁਣ ਚਲ ਰਿਹਾ ਹੈ।',
  'plugin.media-session.unsupported': 'OS ਮੀਡੀਆ ਨਿਯੰਤਰਣ ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਉਪਲਬਧ ਨਹੀਂ ਹਨ।',
  'core.reason.video_codec_missing': 'ਇਹ ਡਿਵਾਈਸ {codec} ਵੀਡੀਓ ਨਹੀਂ ਚਲਾ ਸਕਦੀ।',
  'core.reason.sound_codec_missing': 'ਇਹ ਡਿਵਾਈਸ {codec} ਆਡੀਓ ਨਹੀਂ ਚਲਾ ਸਕਦੀ।',
  'core.reason.container_unsupported': 'ਇਹ ਪਲੇਅਰ {source} ਫਾਈਲਾਂ ਨਹੀਂ ਖੋਲ੍ਹਦਾ।',
  'core.reason.video_profile_unsupported': 'ਇਹ ਡਿਵਾਈਸ ਇਸ ਕਿਸਮ ਦੀ {codec} ਨਹੀਂ ਚਲਾਉਂਦੀ।',
  'core.reason.video_chroma_unsupported': 'ਇਹ ਡਿਵਾਈਸ {source} ਰੰਗ ਦਾ ਵੇਰਵਾ ਨਹੀਂ ਦਿਖਾਉਂਦੀ।',
  'core.reason.video_bit_depth_unsupported': 'ਵੀਡੀਓ {source}-ਬਿੱਟ ਹੈ। ਇਹ ਡਿਵਾਈਸ {device}-ਬਿੱਟ ਤੱਕ ਚਲਾਉਂਦੀ ਹੈ।',
  'core.reason.video_hdr_format_unsupported': 'ਇਹ ਡਿਵਾਈਸ HDR ਵਰਜਨ {source} ਨਹੀਂ ਚਲਾਉਂਦੀ।',
  'core.reason.video_size_unsupported': 'ਤਸਵੀਰ ਇਸ ਡਿਵਾਈਸ ਲਈ ਬਹੁਤ ਵੱਡੀ ਹੈ।',
  'core.reason.video_frame_rate_unsupported': 'ਵੀਡੀਓ ਵਿੱਚ ਪ੍ਰਤੀ ਸਕਿੰਟ {source} ਫਰੇਮ ਹਨ। ਇਹ ਡਿਵਾਈਸ {device} ਤੱਕ ਚਲਾਉਂਦੀ ਹੈ।',
  'core.reason.video_level_unsupported': 'ਵੀਡੀਓ ਇਸ ਡਿਵਾਈਸ ਲਈ ਬਹੁਤ ਭਾਰੀ ਹੈ।',
  'core.reason.video_bitrate_unsupported': 'ਵੀਡੀਓ ਵਿੱਚ ਇਸ ਡਿਵਾਈਸ ਤੋਂ ਵੱਧ ਡੇਟਾ ਹੈ।',
  'core.reason.video_interlaced_unsupported': 'ਇਹ ਡਿਵਾਈਸ ਇੰਟਰਲੇਸਡ ਵੀਡੀਓ ਨਹੀਂ ਚਲਾਉਂਦੀ।',
  'core.reason.screen_no_hdr': 'ਇਹ ਸਕ੍ਰੀਨ HDR ਨਹੀਂ ਦਿਖਾਉਂਦੀ।',
  'core.reason.screen_hdr_format_unsupported': 'ਇਹ ਸਕ੍ਰੀਨ {source} ਨਹੀਂ ਦਿਖਾਉਂਦੀ।',
  'core.reason.sound_version_unsupported': 'ਇਹ ਡਿਵਾਈਸ {codec} ਆਡੀਓ ਦਾ ਇਹ ਵਰਜਨ ਨਹੀਂ ਚਲਾਉਂਦੀ।',
  'core.reason.sound_channels_unsupported': 'ਆਡੀਓ ਵਿੱਚ {source} ਚੈਨਲ ਹਨ। ਇਹ ਡਿਵਾਈਸ {device} ਤੱਕ ਚਲਾਉਂਦੀ ਹੈ।',
  'core.reason.sound_sample_rate_unsupported': 'ਇਹ ਡਿਵਾਈਸ {source} Hz ਆਡੀਓ ਨਹੀਂ ਚਲਾਉਂਦੀ।',
  'core.reason.sound_bit_depth_unsupported': 'ਇਹ ਡਿਵਾਈਸ {source}-ਬਿੱਟ ਆਡੀਓ ਨਹੀਂ ਚਲਾਉਂਦੀ।',
  'core.reason.output_passthrough_unsupported': 'ਤੁਹਾਡਾ ਸਪੀਕਰ ਜਾਂ ਰਿਸੀਵਰ {source} ਆਡੀਓ ਨਹੀਂ ਲੈਂਦਾ।',
  'core.reason.output_channels_unsupported': 'ਤੁਹਾਡਾ ਆਡੀਓ ਆਉਟਪੁੱਟ {device} ਚੈਨਲਾਂ ਤੱਕ ਸੰਭਾਲਦਾ ਹੈ।',
  'core.reason.output_sample_rate_unsupported': 'ਤੁਹਾਡਾ ਆਡੀਓ ਆਉਟਪੁੱਟ {source} Hz ਨਹੀਂ ਲੈਂਦਾ।',
  'core.reason.video_property_unsupported': 'ਇਹ ਡਿਵਾਈਸ ਇਹ ਵੀਡੀਓ ਨਹੀਂ ਚਲਾਉਂਦੀ ({property})।',
  'core.reason.screen_property_unsupported': 'ਇਹ ਸਕ੍ਰੀਨ ਇਹ ਵੀਡੀਓ ਨਹੀਂ ਦਿਖਾ ਸਕਦੀ ({property})।',
  'core.reason.sound_property_unsupported': 'ਇਹ ਡਿਵਾਈਸ ਇਹ ਆਡੀਓ ਨਹੀਂ ਚਲਾਉਂਦੀ ({property})।',
  'core.reason.output_property_unsupported': 'ਤੁਹਾਡਾ ਆਡੀਓ ਆਉਟਪੁੱਟ ਇਹ ਆਡੀਓ ਨਹੀਂ ਲੈਂਦਾ ({property})।',
  'core.reason.container_codec_pair_unsupported': 'ਇਹ ਪਲੇਅਰ ਇਸ ਕਿਸਮ ਦੀ ਫਾਈਲ ਵਿੱਚ {codec} ਨਹੀਂ ਚਲਾਉਂਦਾ।',
  'core.reason.video_combination_unsupported': 'ਇਹ ਫਾਰਮੈਟ ਅਤੇ ਇਹ ਫਰੇਮ ਰੇਟ ਇਕੱਠੇ ਇਸ ਡਿਵਾਈਸ ਲਈ ਬਹੁਤ ਹਨ।',
  'core.reason.sound_combination_unsupported': 'ਇਹ ਡਿਵਾਈਸ ਇਹ ਆਡੀਓ ਇਸ ਰੂਪ ਵਿੱਚ ਨਹੀਂ ਚਲਾਉਂਦੀ।',
  'core.reason.measured_decode_error': 'ਇਹ ਵਰਜਨ ਇਸ ਡਿਵਾਈਸ ਉੱਤੇ ਰੁਕ ਗਿਆ।',
  'core.reason.measured_black_picture': 'ਇਸ ਵਰਜਨ ਨੇ ਇਸ ਡਿਵਾਈਸ ਉੱਤੇ ਤਸਵੀਰ ਨਹੀਂ ਦਿੱਤੀ।',
  'core.reason.measured_no_sound': 'ਇਸ ਵਰਜਨ ਨੇ ਇਸ ਡਿਵਾਈਸ ਉੱਤੇ ਆਡੀਓ ਨਹੀਂ ਦਿੱਤਾ।',
  'core.reason.device_hot': 'ਡਿਵਾਈਸ ਇਸ ਕੁਆਲਿਟੀ ਲਈ ਬਹੁਤ ਗਰਮ ਹੈ।',
  'core.reason.device_busy': 'ਡਿਵਾਈਸ ਇਸ ਕੁਆਲਿਟੀ ਲਈ ਬਹੁਤ ਰੁੱਝੀ ਹੋਈ ਹੈ।',
  'core.reason.power_saving': 'ਪਾਵਰ ਬਚਤ ਚਾਲੂ ਹੈ।',
  'core.reason.low_memory': 'ਡਿਵਾਈਸ ਕੋਲ ਮੈਮੋਰੀ ਬਹੁਤ ਘੱਟ ਹੈ।',
  'core.reason.decoders_in_use': 'ਦੂਜੀ ਐਪ ਵੀਡੀਓ ਚਲਾ ਰਹੀ ਹੈ।',
  'core.reason.screen_hdcp_missing': 'ਕੇਬਲ ਜਾਂ ਸਕ੍ਰੀਨ ਸੁਰੱਖਿਅਤ ਵੀਡੀਓ ਦੀ ਆਗਿਆ ਨਹੀਂ ਦਿੰਦੀ।',
  'core.reason.turned_off_by_user': 'ਸੈਟਿੰਗਾਂ ਵਿੱਚ ਇਹ ਬੰਦ ਹੈ।',
  'core.reason.output_in_use': 'ਇੱਕ ਹੋਰ ਐਪ ਆਡੀਓ ਆਉਟਪੁੱਟ ਵਰਤ ਰਹੀ ਹੈ।',
  'core.reason.line_too_slow': 'ਤੁਹਾਡਾ ਕਨੈਕਸ਼ਨ ਇਸ ਵਰਜਨ ਲਈ ਬਹੁਤ ਹੌਲੀ ਹੈ।',
  'core.reason.system_says_smooth': 'ਚੰਗਾ ਚੱਲਦਾ ਹੈ।',
  'core.reason.system_says_yes': 'ਖੋਲ੍ਹਿਆ ਜਾ ਸਕਦਾ ਹੈ।',
  'core.reason.system_says_rough': 'ਚੱਲਦਾ ਹੈ, ਪਰ ਅਟਕ ਸਕਦਾ ਹੈ।',
  'core.reason.no_decoder_chip': 'ਵੀਡੀਓ ਚਿੱਪ ਤੋਂ ਬਿਨਾਂ ਚੱਲਦਾ ਹੈ, ਇਸ ਲਈ ਅਟਕ ਸਕਦਾ ਹੈ।',
  'core.reason.measured_smooth': 'ਇਸ ਡਿਵਾਈਸ ਉੱਤੇ ਪਹਿਲਾਂ ਚੰਗਾ ਚੱਲਿਆ ਸੀ।',
  'core.reason.measured_dropped_frames': 'ਇਸ ਡਿਵਾਈਸ ਉੱਤੇ ਪਹਿਲਾਂ ਅਟਕਿਆ ਸੀ।',
  'core.reason.screen_shows_range': 'ਸਕ੍ਰੀਨ ਇਹ ਜਿਵੇਂ ਹੈ ਤਿਵੇਂ ਦਿਖਾਉਂਦੀ ਹੈ।',
  'core.reason.screen_shows_base_range': 'ਸਕ੍ਰੀਨ ਇਹ HDR ਵੀਡੀਓ ਵਾਧੂ ਡੇਟਾ ਤੋਂ ਬਿਨਾਂ ਦਿਖਾਉਂਦੀ ਹੈ।',
  'core.reason.screen_range_mapped': 'HDR ਨੂੰ ਆਮ ਰੰਗ ਵਜੋਂ ਦਿਖਾਇਆ ਜਾਂਦਾ ਹੈ।',
  'core.reason.output_plays': 'ਆਡੀਓ ਚੱਲ ਰਿਹਾ ਹੈ।',
  'core.reason.output_passthrough': 'ਆਡੀਓ ਬਿਨਾਂ ਬਦਲੇ ਤੁਹਾਡੇ ਰਿਸੀਵਰ ਤੱਕ ਜਾਂਦਾ ਹੈ।',
  'core.reason.output_bit_perfect': 'ਆਡੀਓ ਬਿਲਕੁਲ ਨਹੀਂ ਬਦਲਿਆ ਜਾਂਦਾ।',
  'core.reason.output_resampled': 'ਆਡੀਓ ਨੂੰ ਇੱਕ ਹੋਰ ਸੈਂਪਲ ਰੇਟ ਵਿੱਚ ਬਦਲਿਆ ਜਾਂਦਾ ਹੈ।',
  'core.reason.output_downmixed': 'ਸਰਾਊਂਡ ਘੱਟ ਚੈਨਲਾਂ ਨਾਲ ਚਲਾਇਆ ਜਾਂਦਾ ਹੈ।',
  'core.reason.line_fits': 'ਤੁਹਾਡਾ ਕਨੈਕਸ਼ਨ ਕਾਫ਼ੀ ਤੇਜ਼ ਹੈ।',
  'core.reason.system_no_answer': 'ਡਿਵਾਈਸ ਨੇ ਜਵਾਬ ਨਹੀਂ ਦਿੱਤਾ। ਅਸੀਂ ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰਦੇ ਹਾਂ।',
  'core.reason.system_unreliable': 'ਡਿਵਾਈਸ ਦੇ ਜਵਾਬ ਉੱਤੇ ਭਰੋਸਾ ਨਹੀਂ ਹੋ ਸਕਦਾ। ਅਸੀਂ ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰਦੇ ਹਾਂ।',
  'core.reason.source_value_missing': 'ਇਸ ਫਾਈਲ ਬਾਰੇ ਇੱਕ ਜਾਣਕਾਰੀ ਗੁੰਮ ਹੈ। ਅਸੀਂ ਫਿਰ ਕੋਸ਼ਿਸ਼ ਕਰਦੇ ਹਾਂ।',
  'core.reason.line_not_measured': 'ਕਨੈਕਸ਼ਨ ਅਜੇ ਮਾਪਿਆ ਨਹੀਂ ਗਿਆ।',
  'core.reason.network_unreachable': 'ਸਰਵਰ ਤੱਕ ਪਹੁੰਚ ਨਹੀਂ ਹੋ ਸਕਦੀ।',
  'core.reason.source_missing': 'ਇਹ ਫਾਈਲ ਹੁਣ ਸਰਵਰ ਉੱਤੇ ਨਹੀਂ ਹੈ।',
  'core.reason.source_corrupt': 'ਇਹ ਫਾਈਲ ਖਰਾਬ ਹੈ।',
  'core.reason.source_protected': 'ਇਹ ਫਾਈਲ ਨਕਲ ਤੋਂ ਸੁਰੱਖਿਅਤ ਹੈ।',
  'core.reason.access_denied': 'ਤੁਹਾਨੂੰ ਇਸ ਤੱਕ ਪਹੁੰਚ ਨਹੀਂ ਹੈ।',
  'core.reason.server_error': 'ਸਰਵਰ ਵਿੱਚ ਸਮੱਸਿਆ ਹੈ।',
  'core.reason.server_busy': 'ਸਰਵਰ ਹੋਰ ਦਰਸ਼ਕਾਂ ਨਾਲ ਰੁੱਝਾ ਹੋਇਆ ਹੈ।',
  'core.reason.server_cannot_make': 'ਇਹ ਸਰਵਰ ਹੋਰ ਵਰਜਨ ਨਹੀਂ ਬਣਾ ਸਕਦਾ।',
  'core.reason.offer_stale': 'ਫਾਈਲ ਬਦਲ ਗਈ ਹੈ।',
  'core.reason.stopped_by_user': 'ਰੋਕਿਆ ਗਿਆ।',
  'core.reason.engine_failed': 'ਪਲੇਅਰ ਸ਼ੁਰੂ ਨਹੀਂ ਹੋ ਰਿਹਾ।',
  'core.reason.unexplained_error': 'ਇਹ ਇੱਥੇ ਨਹੀਂ ਚੱਲ ਸਕਦਾ।',
  'core.reason.nothing_left': 'ਇਸ ਦਾ ਕੋਈ ਵਰਜਨ ਇੱਥੇ ਨਹੀਂ ਚੱਲਦਾ: {reason}।',
};

export default paTranslations;
