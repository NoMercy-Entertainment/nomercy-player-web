// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Kannada core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'kn',
 *   translations: {
 *     ...defaultTranslations,
 *     kn: knTranslations,
 *   },
 * });
 */
export const knTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಇಲ್ಲ.',
  'core.network.timeout': 'ಸರ್ವರ್ ಪ್ರತಿಕ್ರಿಯಿಸಲು ತುಂಬಾ ಸಮಯ ತೆಗೆದುಕೊಳ್ಳುತ್ತಿದೆ.',
  'core.network.serverError': 'ಸರ್ವರ್ ಸಮಸ್ಯೆ ಹೊಂದಿದೆ. ಇದೀಗ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  'core.network.notFound': 'ಆ ವಿಷಯ ಕಂಡುಬಂದಿಲ್ಲ.',
  'core.network.rateLimited': 'ಹೆಚ್ಚು ವಿನಂತಿ. ದಯವಿಟ್ಟು ನಿದಾನಗೊಳಿಸಿ.',

  // Auth
  'core.auth.unauthenticated': 'ಮತ್ತೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
  'core.auth.forbidden': 'ನಿಮ್ಮ ಖಾತೆ ಈ ವಿಷಯಕ್ಕೆ ಪ್ರವೇಶ ಹೊಂದಿಲ್ಲ.',
  'core.auth.refreshFailed': 'ನಿಮ್ಮ ಸೆಷನ್ ಮರುಪ್ರಾರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.',

  // Browser policy
  'core.policy.autoplayBlocked': 'ಪ್ಲೇಬ್ಯಾಕ್ ಪ್ರಾರಂಭಿಸಲು ಎಲ್ಲಿ ಟ್ಯಾಪ್ ಅಥವಾ ಕ್ಲಿಕ್ ಮಾಡಿ.',
  'core.policy.userGestureRequired': 'ಆಡಿಯೋ ಸಕ್ರಿಯಗೊಳಿಸಲು ಟ್ಯಾಪ್ ಮಾಡಿ.',
  'core.policy.pipDenied': 'ಈ ಸನ್ನಿವೇಶದಲ್ಲಿ ಪಿಕ್ಚರ್-ಇನ್-ಪಿಕ್ಚರ್ ಅನುಮತಿ ಇಲ್ಲ.',
  'core.policy.fullscreenDenied': 'ಈ ಸನ್ನಿವೇಶದಲ್ಲಿ ಪೂರ್ಣ ಪರದೆ ಅನುಮತಿ ಇಲ್ಲ.',
  'core.policy.wakeLockDenied': 'ಪ್ಲೇಬ್ಯಾಕ್ ಸಮಯದಲ್ಲಿ ಪರದೆ ಮರೆ ಮಾಡುವುದು ಮುಖ್ಯ.',

  // Media
  'core.media.unsupported': 'ಈ ಸಾಧನ ಈ ಸ್ವರೂಪವನ್ನು ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',

  'core.player.problem': 'ಪ್ಲೇಯರ್‌ನಲ್ಲಿ ಸಮಸ್ಯೆ ಇದೆ.',
  'core.subtitles.unavailable': 'ಉಪಶೀರ್ಷಿಕೆಗಳು ಲಭ್ಯವಿಲ್ಲ.',
  'core.cast.stopped': 'ಕಾಸ್ಟಿಂಗ್ ನಿಂತಿದೆ.',
  'core.cast.unavailable': 'ಕಾಸ್ಟ್ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',
  'core.cast.requestFailed': 'ಕಾಸ್ಟ್ ಸಾಧನ ಈ ವಿನಂತಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.',
  'core.lyrics.unavailable': 'ಹಾಡಿನ ಸಾಹಿತ್ಯ ಲಭ್ಯವಿಲ್ಲ.',
  'core.policy.outputPickUnavailable': 'ಈ ಸಾಧನದಲ್ಲಿ ಧ್ವನಿ ಔಟ್‌ಪುಟ್ ಬದಲಾಯಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.',
  'core.policy.audioOutputBlocked': 'ಧ್ವನಿ ಔಟ್‌ಪುಟ್ ಬದಲಾವಣೆಯನ್ನು ನಿರ್ಬಂಧಿಸಲಾಗಿದೆ.',
  'core.policy.audioOutputPermissionDenied': 'ಈ ಧ್ವನಿ ಔಟ್‌ಪುಟ್ ಬಳಸಲು ಅನುಮತಿ ಸಿಗಲಿಲ್ಲ.',
  'core.policy.audioOutputGone': 'ಈ ಧ್ವನಿ ಔಟ್‌ಪುಟ್ ಈಗ ಲಭ್ಯವಿಲ್ಲ.',
  'core.policy.audioOutputFailed': 'ಧ್ವನಿ ಔಟ್‌ಪುಟ್ ಬದಲಾಯಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
  'core.policy.audioOutputTimeout': 'ಧ್ವನಿ ಔಟ್‌ಪುಟ್ ಸಮಯಕ್ಕೆ ಸರಿಯಾಗಿ ಪ್ರತಿಕ್ರಿಯಿಸಲಿಲ್ಲ.',
  'core.media.video': 'ಈ ಸಾಧನ ಈ ವೀಡಿಯೊ ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ.',
  'core.media.screen': 'ಈ ಪರದೆ ಈ ವೀಡಿಯೊ ತೋರಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.',
  'core.media.sound': 'ಈ ಸಾಧನ ಈ ಧ್ವನಿ ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ.',
  'core.media.output': 'ನಿಮ್ಮ ಧ್ವನಿ ಔಟ್‌ಪುಟ್ ಈ ಧ್ವನಿಯನ್ನು ಸ್ವೀಕರಿಸುವುದಿಲ್ಲ.',
  'core.media.decodeFailed': 'ಪ್ಲೇಬ್ಯಾಕ್ ವಿಫಲ — ಮುಂದಿನ ಲಭ್ಯ ಸ್ಟೋರಿಗೆ ಬದಲಾಯಿಸುತ್ತಿದೆ.',
  'core.media.allDecodeFailed': 'ಇದನ್ನು ಇಲ್ಲಿ ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',

  // DRM
  'core.drm.outputProtection': 'ನಿಮ್ಮ ಡಿಸ್ಪ್ಲೇ ಈ ವಿಷಯದ ಸುರಕ್ಷೆ ಅಗತ್ಯವನ್ನು ಪೂರೈಸುತ್ತಿಲ್ಲ.',
  'core.drm.licenseFailed': 'ಈ ವಿಷಯಕ್ಕೆ ಲೈಸೆನ್ಸ್ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.',
  'core.drm.keySystemUnsupported': 'ಈ ಸಾಧನ ಸಂರಕ್ಷಿತ ಫೈಲ್‌ಗಳನ್ನು ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',

  // State / dev
  'core.state.queueEmpty': 'ಕ್ಯೂಗಳಿಯಲ್ಲಿ ಯಾವುದೇ ಸಂವಾದ ಇಲ್ಲ.',
  'core.state.notReady': 'ಪ್ಲೇಯರ್ ಇನ್ನೂ ತಯಾರಿಯಾಗಿಲ್ಲ.',

  // A11y announcements
  'core.a11y.playing': '{title} ಚಲಿಸುತ್ತಿದೆ',
  'core.a11y.paused': 'ತಾಳ್ಮೆ',
  'core.a11y.stopped': 'ನಿಲ್ಲಿಸಲಾಗಿದೆ',
  'core.a11y.seeking': '{time} ಗೆ ಹುಡುಕುತ್ತಿದೆ',
  'core.a11y.trackChange': 'ಈಗ {title} ಚಲಿಸುತ್ತಿದೆ',
  'core.a11y.error': 'ಪ್ಲೇಬ್ಯಾಕ್ ಸಮಯದಲ್ಲಿ ದೋಷ ಸಂಭವಿಸಿದೆ',
  'core.a11y.muted': 'ನಿರ್ನಾದ',
  'core.a11y.unmuted': 'ಶಬ್ದ ಸಕ್ರಿಯ',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'ಪ್ಲೇಬ್ಯಾಕ್ ಅನುಸ್ಥಗಿತ — ಇತರ ಟ್ಯಾಬ್ ಈಗ ಚಲಿಸುತ್ತಿದೆ.',
  'plugin.media-session.unsupported': 'OS ಮೀಡಿಯಾ ನಿಯಂತ್ರಣ ಈ ಬ್ರೌಜರ್ನಲ್ಲಿ ಲಭ್ಯವಿಲ್ಲ.',

  'core.reason.video_codec_missing': 'ಈ ಸಾಧನ {codec} ವೀಡಿಯೊ ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',
  'core.reason.sound_codec_missing': 'ಈ ಸಾಧನ {codec} ಧ್ವನಿ ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',
  'core.reason.container_unsupported': 'ಈ ಪ್ಲೇಯರ್ {source} ಫೈಲ್‌ಗಳನ್ನು ತೆರೆಯುವುದಿಲ್ಲ.',
  'core.reason.video_profile_unsupported': 'ಈ ಸಾಧನ ಈ ರೀತಿಯ {codec} ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ.',
  'core.reason.video_chroma_unsupported': 'ಈ ಸಾಧನ {source} ಬಣ್ಣದ ವಿವರವನ್ನು ತೋರಿಸುವುದಿಲ್ಲ.',
  'core.reason.video_bit_depth_unsupported': 'ವೀಡಿಯೊ {source}-ಬಿಟ್ ಆಗಿದೆ. ಈ ಸಾಧನ {device}-ಬಿಟ್‌ವರೆಗೆ ಪ್ಲೇ ಮಾಡುತ್ತದೆ.',
  'core.reason.video_hdr_format_unsupported': 'ಈ ಸಾಧನ HDR ಆವೃತ್ತಿ {source} ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ.',
  'core.reason.video_size_unsupported': 'ಚಿತ್ರ ಈ ಸಾಧನಕ್ಕೆ ತುಂಬಾ ದೊಡ್ಡದು.',
  'core.reason.video_frame_rate_unsupported': 'ವೀಡಿಯೊ ಸೆಕೆಂಡಿಗೆ {source} ಫ್ರೇಮ್‌ಗಳನ್ನು ಹೊಂದಿದೆ. ಈ ಸಾಧನ {device} ವರೆಗೆ ಪ್ಲೇ ಮಾಡುತ್ತದೆ.',
  'core.reason.video_level_unsupported': 'ವೀಡಿಯೊ ಈ ಸಾಧನಕ್ಕೆ ತುಂಬಾ ಭಾರವಾಗಿದೆ.',
  'core.reason.video_bitrate_unsupported': 'ವೀಡಿಯೊದಲ್ಲಿ ಈ ಸಾಧನ ಓದಬಲ್ಲದಕ್ಕಿಂತ ಹೆಚ್ಚು ಡೇಟಾ ಇದೆ.',
  'core.reason.video_interlaced_unsupported': 'ಈ ಸಾಧನ ಇಂಟರ್ಲೇಸ್ಡ್ ವೀಡಿಯೊ ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ.',
  'core.reason.screen_no_hdr': 'ಈ ಪರದೆ HDR ತೋರಿಸುವುದಿಲ್ಲ.',
  'core.reason.screen_hdr_format_unsupported': 'ಈ ಪರದೆ {source} ತೋರಿಸುವುದಿಲ್ಲ.',
  'core.reason.sound_version_unsupported': 'ಈ ಸಾಧನ ಈ ಆವೃತ್ತಿಯ {codec} ಧ್ವನಿ ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ.',
  'core.reason.sound_channels_unsupported': 'ಧ್ವನಿಯಲ್ಲಿ {source} ಚಾನೆಲ್‌ಗಳಿವೆ. ಈ ಸಾಧನ {device} ಚಾನೆಲ್‌ವರೆಗೆ ಪ್ಲೇ ಮಾಡುತ್ತದೆ.',
  'core.reason.sound_sample_rate_unsupported': 'ಈ ಸಾಧನ {source} Hz ಧ್ವನಿ ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ.',
  'core.reason.sound_bit_depth_unsupported': 'ಈ ಸಾಧನ {source}-ಬಿಟ್ ಧ್ವನಿ ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ.',
  'core.reason.output_passthrough_unsupported': 'ನಿಮ್ಮ ಸ್ಪೀಕರ್ ಅಥವಾ ರಿಸೀವರ್ {source} ಧ್ವನಿಯನ್ನು ಸ್ವೀಕರಿಸುವುದಿಲ್ಲ.',
  'core.reason.output_channels_unsupported': 'ನಿಮ್ಮ ಧ್ವನಿ ಔಟ್‌ಪುಟ್ {device} ಚಾನೆಲ್‌ವರೆಗೆ ಸ್ವೀಕರಿಸುತ್ತದೆ.',
  'core.reason.output_sample_rate_unsupported': 'ನಿಮ್ಮ ಧ್ವನಿ ಔಟ್‌ಪುಟ್ {source} Hz ಸ್ವೀಕರಿಸುವುದಿಲ್ಲ.',
  'core.reason.video_property_unsupported': 'ಈ ಸಾಧನ ಈ ವೀಡಿಯೊ ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ ({property}).',
  'core.reason.screen_property_unsupported': 'ಈ ಪರದೆ ಈ ವೀಡಿಯೊ ತೋರಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ ({property}).',
  'core.reason.sound_property_unsupported': 'ಈ ಸಾಧನ ಈ ಧ್ವನಿ ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ ({property}).',
  'core.reason.output_property_unsupported': 'ನಿಮ್ಮ ಧ್ವನಿ ಔಟ್‌ಪುಟ್ ಈ ಧ್ವನಿಯನ್ನು ಸ್ವೀಕರಿಸುವುದಿಲ್ಲ ({property}).',
  'core.reason.container_codec_pair_unsupported': 'ಈ ಪ್ಲೇಯರ್ ಈ ರೀತಿಯ ಫೈಲ್‌ನಲ್ಲಿ {codec} ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ.',
  'core.reason.video_combination_unsupported': 'ಈ ಗಾತ್ರ ಮತ್ತು ಫ್ರೇಮ್ ದರ ಒಟ್ಟಿಗೆ ಈ ಸಾಧನಕ್ಕೆ ತುಂಬಾ ಹೆಚ್ಚು.',
  'core.reason.sound_combination_unsupported': 'ಈ ಸಾಧನ ಈ ಧ್ವನಿಯನ್ನು ಈ ರೂಪದಲ್ಲಿ ಪ್ಲೇ ಮಾಡುವುದಿಲ್ಲ.',
  'core.reason.measured_decode_error': 'ಈ ಆವೃತ್ತಿ ಈ ಸಾಧನದಲ್ಲಿ ನಿಂತುಹೋಯಿತು.',
  'core.reason.measured_black_picture': 'ಈ ಆವೃತ್ತಿ ಈ ಸಾಧನದಲ್ಲಿ ಚಿತ್ರ ತೋರಿಸಲಿಲ್ಲ.',
  'core.reason.measured_no_sound': 'ಈ ಆವೃತ್ತಿ ಈ ಸಾಧನದಲ್ಲಿ ಧ್ವನಿ ನೀಡಲಿಲ್ಲ.',
  'core.reason.device_hot': 'ಈ ಗುಣಮಟ್ಟಕ್ಕೆ ಸಾಧನ ತುಂಬಾ ಬಿಸಿಯಾಗಿದೆ.',
  'core.reason.device_busy': 'ಈ ಗುಣಮಟ್ಟಕ್ಕೆ ಸಾಧನ ತುಂಬಾ ಕಾರ್ಯನಿರತವಾಗಿದೆ.',
  'core.reason.power_saving': 'ಪವರ್ ಉಳಿತಾಯ ಆನ್ ಆಗಿದೆ.',
  'core.reason.low_memory': 'ಸಾಧನದಲ್ಲಿ ಮೆಮೊರಿ ಕಡಿಮೆ ಇದೆ.',
  'core.reason.decoders_in_use': 'ಇನ್ನೊಂದು ಆ್ಯಪ್ ವೀಡಿಯೊ ಪ್ಲೇ ಮಾಡುತ್ತಿದೆ.',
  'core.reason.screen_hdcp_missing': 'ಕೇಬಲ್ ಅಥವಾ ಪರದೆ ರಕ್ಷಿತ ವೀಡಿಯೊಗೆ ಅನುಮತಿ ನೀಡುವುದಿಲ್ಲ.',
  'core.reason.turned_off_by_user': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಇದು ಆಫ್ ಆಗಿದೆ.',
  'core.reason.output_in_use': 'ಇನ್ನೊಂದು ಆಪ್ ಧ್ವನಿ ಔಟ್‌ಪುಟ್ ಬಳಸುತ್ತಿದೆ.',
  'core.reason.line_too_slow': 'ನಿಮ್ಮ ಸಂಪರ್ಕ ಈ ಆವೃತ್ತಿಗೆ ತುಂಬಾ ನಿಧಾನ.',
  'core.reason.system_says_smooth': 'ಚೆನ್ನಾಗಿ ಪ್ಲೇ ಆಗುತ್ತದೆ.',
  'core.reason.system_says_yes': 'ತೆರೆಯಬಹುದು.',
  'core.reason.system_says_rough': 'ಪ್ಲೇ ಆಗುತ್ತದೆ, ಆದರೆ ತಡವಾಗಬಹುದು.',
  'core.reason.no_decoder_chip': 'ವೀಡಿಯೊ ಚಿಪ್ ಇಲ್ಲದೆ ಪ್ಲೇ ಆಗುತ್ತದೆ, ಆದ್ದರಿಂದ ತಡವಾಗಬಹುದು.',
  'core.reason.measured_smooth': 'ಈ ಸಾಧನದಲ್ಲಿ ಮೊದಲು ಚೆನ್ನಾಗಿ ಪ್ಲೇ ಆಗಿತ್ತು.',
  'core.reason.measured_dropped_frames': 'ಈ ಸಾಧನದಲ್ಲಿ ಮೊದಲು ತಡವಾಗಿತ್ತು.',
  'core.reason.screen_shows_range': 'ಪರದೆ ಅದನ್ನು ಇದ್ದಂತೆಯೇ ತೋರಿಸುತ್ತದೆ.',
  'core.reason.screen_shows_base_range': 'ಪರದೆ ಈ HDR ವೀಡಿಯೊವನ್ನು ಹೆಚ್ಚುವರಿ ಡೇಟಾ ಇಲ್ಲದೆ ತೋರಿಸುತ್ತದೆ.',
  'core.reason.screen_range_mapped': 'HDR ಅನ್ನು ಸಾಮಾನ್ಯ ಬಣ್ಣವಾಗಿ ತೋರಿಸಲಾಗುತ್ತದೆ.',
  'core.reason.output_plays': 'ಧ್ವನಿ ಪ್ಲೇ ಆಗುತ್ತಿದೆ.',
  'core.reason.output_passthrough': 'ಧ್ವನಿ ಬದಲಾಗದೆ ನಿಮ್ಮ ರಿಸೀವರ್‌ಗೆ ಹೋಗುತ್ತದೆ.',
  'core.reason.output_bit_perfect': 'ಧ್ವನಿ ಸಂಪೂರ್ಣವಾಗಿ ಬದಲಾಗುವುದಿಲ್ಲ.',
  'core.reason.output_resampled': 'ಧ್ವನಿಯನ್ನು ಬೇರೆ ಸ್ಯಾಂಪಲ್ ದರಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗುತ್ತದೆ.',
  'core.reason.output_downmixed': 'ಸರೌಂಡ್ ಕಡಿಮೆ ಚಾನೆಲ್‌ಗಳಲ್ಲಿ ಪ್ಲೇ ಆಗುತ್ತದೆ.',
  'core.reason.line_fits': 'ನಿಮ್ಮ ಸಂಪರ್ಕ ಸಾಕಷ್ಟು ವೇಗವಾಗಿದೆ.',
  'core.reason.system_no_answer': 'ಸಾಧನ ಉತ್ತರಿಸಲಿಲ್ಲ. ನಾವು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸುತ್ತೇವೆ.',
  'core.reason.system_unreliable': 'ಸಾಧನದ ಉತ್ತರವನ್ನು ನಂಬಲು ಸಾಧ್ಯವಿಲ್ಲ. ನಾವು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸುತ್ತೇವೆ.',
  'core.reason.source_value_missing': 'ಈ ಫೈಲ್ ಬಗ್ಗೆ ಒಂದು ಮಾಹಿತಿ ಕಾಣೆಯಾಗಿದೆ. ನಾವು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸುತ್ತೇವೆ.',
  'core.reason.line_not_measured': 'ಸಂಪರ್ಕ ಇನ್ನೂ ಅಳೆಯಲಾಗಿಲ್ಲ.',
  'core.reason.network_unreachable': 'ಸರ್ವರ್ ತಲುಪಲು ಸಾಧ್ಯವಿಲ್ಲ.',
  'core.reason.source_missing': 'ಈ ಫೈಲ್ ಈಗ ಸರ್ವರ್‌ನಲ್ಲಿಲ್ಲ.',
  'core.reason.source_corrupt': 'ಈ ಫೈಲ್ ಹಾನಿಗೊಳಗಾಗಿದೆ.',
  'core.reason.source_protected': 'ಈ ಫೈಲ್ ನಕಲು ರಕ್ಷಿತವಾಗಿದೆ.',
  'core.reason.access_denied': 'ಇದಕ್ಕೆ ನಿಮಗೆ ಪ್ರವೇಶವಿಲ್ಲ.',
  'core.reason.server_error': 'ಸರ್ವರ್‌ನಲ್ಲಿ ಸಮಸ್ಯೆ ಇದೆ.',
  'core.reason.server_busy': 'ಸರ್ವರ್ ಇತರ ವೀಕ್ಷಕರೊಂದಿಗೆ ಕಾರ್ಯನಿರತವಾಗಿದೆ.',
  'core.reason.server_cannot_make': 'ಈ ಸರ್ವರ್ ಇನ್ನೊಂದು ಆವೃತ್ತಿ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',
  'core.reason.offer_stale': 'ಫೈಲ್ ಬದಲಾಗಿದೆ.',
  'core.reason.stopped_by_user': 'ನಿಲ್ಲಿಸಲಾಗಿದೆ.',
  'core.reason.engine_failed': 'ಪ್ಲೇಯರ್ ಪ್ರಾರಂಭವಾಗುತ್ತಿಲ್ಲ.',
  'core.reason.unexplained_error': 'ಇದನ್ನು ಇಲ್ಲಿ ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',
  'core.reason.nothing_left': 'ಇಲ್ಲಿ ಈ ವಿಷಯದ ಯಾವ ಆವೃತ್ತಿಯೂ ಪ್ಲೇ ಆಗುವುದಿಲ್ಲ: {reason}.',
};

export default knTranslations;
