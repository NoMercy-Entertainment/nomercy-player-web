// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Tamil core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ta',
 *   translations: {
 *     ...defaultTranslations,
 *     ta: taTranslations,
 *   },
 * });
 */
export const taTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'இணைய இணைப்பு இல்லை.',
  'core.network.timeout': 'சேவையகம் பதிலளிக்க அதிக நேரம் எடுக்கிறது.',
  'core.network.serverError': 'சர்வரில் சிக்கல் உள்ளது. சிறிது நேரத்தில் மீண்டும் முயற்சிக்கவும்.',
  'core.network.notFound': 'அந்த உள்ளடக்கத்தைக் கண்டுபிடிக்க முடியவில்லை.',
  'core.network.rateLimited': 'பல கோரிக்கைகள். தயவுசெய்து மெதுவாக செல்லவும்.',

  // Auth
  'core.auth.unauthenticated': 'மீண்டும் உள்நுழையவும்.',
  'core.auth.forbidden': 'உங்கள் கணக்கு இந்த உள்ளடக்கத்திற்கு அணுகல் இல்லை.',
  'core.auth.refreshFailed': 'உங்கள் அமர்வைப் புதுப்பிக்க முடியவில்லை. மீண்டும் உள்நுழையவும்.',

  // Browser policy
  'core.policy.autoplayBlocked': 'இயக்கத்தைத் தொடங்க எங்கேயாவது தொடவும் அல்லது கிளிக் செய்யவும்.',
  'core.policy.userGestureRequired': 'ஆடியோ இயக்க தொடவும்.',
  'core.policy.pipDenied': 'இந்த சூழலில் பட்டம்-அளவு-சுற்று அனுமதிக்கப்படவில்லை.',
  'core.policy.fullscreenDenied': 'இந்த சூழலில் முழு திரை அனுமதிக்கப்படவில்லை.',
  'core.policy.wakeLockDenied': 'இயக்கத்தின் போது திரை மங்கலாக இருக்கலாம்.',

  // Media
  'core.media.unsupported': 'இந்தச் சாதனத்தில் இந்த வடிவத்தை இயக்க முடியாது.',

  'core.player.problem': 'இயக்கியில் சிக்கல் உள்ளது.',
  'core.subtitles.unavailable': 'வசனங்கள் கிடைக்கவில்லை.',
  'core.cast.stopped': 'மற்றொரு சாதனத்திற்கு அனுப்புவது நின்றுவிட்டது.',
  'core.cast.unavailable': 'மற்றொரு சாதனத்திற்கு அனுப்ப முடியவில்லை.',
  'core.cast.requestFailed': 'பெறும் சாதனத்தால் இந்தக் கோரிக்கையை நிறைவேற்ற முடியவில்லை.',
  'core.lyrics.unavailable': 'பாடல் வரிகள் கிடைக்கவில்லை.',
  'core.policy.outputPickUnavailable': 'இந்தச் சாதனத்தில் ஒலி வெளியீட்டை மாற்ற முடியாது.',
  'core.policy.audioOutputBlocked': 'ஒலி வெளியீட்டை மாற்றுவது தடுக்கப்பட்டது.',
  'core.policy.audioOutputPermissionDenied': 'இந்த ஒலி வெளியீட்டைப் பயன்படுத்த அனுமதி மறுக்கப்பட்டது.',
  'core.policy.audioOutputGone': 'இந்த ஒலி வெளியீடு இனி கிடைக்காது.',
  'core.policy.audioOutputFailed': 'ஒலி வெளியீட்டை மாற்ற முடியவில்லை.',
  'core.policy.audioOutputTimeout': 'ஒலி வெளியீடு உரிய நேரத்தில் பதிலளிக்கவில்லை.',
  'core.media.video': 'இந்த சாதனம் இந்த வீடியோவை இயக்காது.',
  'core.media.screen': 'இந்தத் திரையால் இந்த வீடியோவைக் காட்ட முடியாது.',
  'core.media.sound': 'இந்த சாதனம் இந்த ஒலியை இயக்காது.',
  'core.media.output': 'உங்கள் ஒலி வெளியீடு இந்த ஒலியை ஏற்காது.',
  'core.media.decodeFailed': 'இயக்கம் தோல்வியடைந்தது - அடுத்த கிடைக்கும் மூலத்திற்கு மாறுதல்.',
  'core.media.allDecodeFailed': 'இதை இங்கே இயக்க முடியாது.',

  // DRM
  'core.drm.outputProtection': 'உங்கள் காட்சி இந்த உள்ளடக்கத்தின் பாதுகாப்பு தேவைகளை பூர்த்தி செய்யவில்லை.',
  'core.drm.licenseFailed': 'இந்த உள்ளடக்கத்திற்கான உரிமம் பெற முடியவில்லை.',
  'core.drm.keySystemUnsupported': 'இந்தச் சாதனத்தில் பாதுகாக்கப்பட்ட கோப்புகளை இயக்க முடியாது.',

  // State / dev
  'core.state.queueEmpty': 'வரிசையில் எதுவும் இல்லை.',
  'core.state.notReady': 'பிளேயர் இன்னும் தயாரில்லை.',

  // A11y announcements
  'core.a11y.playing': '{title} இயக்கம்',
  'core.a11y.paused': 'இடைநிறுத்தப்பட்டது',
  'core.a11y.stopped': 'நிறுத்தப்பட்டது',
  'core.a11y.seeking': '{time}ஐ தேடுதல்',
  'core.a11y.trackChange': 'இப்போது {title} இயக்கம்',
  'core.a11y.error': 'இயக்கத்தின் போது பிழை ஏற்பட்டது',
  'core.a11y.muted': 'மியூட் செய்தல்',
  'core.a11y.unmuted': 'ஆடியோ இயக்கம்',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'இயக்கம் இடைநிறுத்தப்பட்டது - மற்றொரு தாவல் இப்போது இயக்கம் வருகிறது.',
  'plugin.media-session.unsupported': 'OS ஊடக கட்டுப்பாடுகள் இந்த உலாவியில் கிடைக்கவில்லை.',

  // காரணங்கள்: சாதனம் மற்றும் திரை
  'core.reason.video_codec_missing': 'இந்த சாதனத்தால் {codec} வீடியோவை இயக்க முடியாது.',
  'core.reason.sound_codec_missing': 'இந்த சாதனத்தால் {codec} ஒலியை இயக்க முடியாது.',
  'core.reason.container_unsupported': 'இந்த பிளேயர் {source} கோப்புகளைத் திறக்காது.',
  'core.reason.video_profile_unsupported': 'இந்த சாதனம் இந்த வகை {codec} வீடியோவை இயக்காது.',
  'core.reason.video_chroma_unsupported': 'இந்த சாதனம் {source} வண்ண விவரங்களைக் காட்டாது.',
  'core.reason.video_bit_depth_unsupported': 'வீடியோ {source}-பிட். இந்த சாதனம் {device}-பிட் வரை இயக்கும்.',
  'core.reason.video_hdr_format_unsupported': 'இந்த சாதனம் HDR பதிப்பு {source} ஐ இயக்காது.',
  'core.reason.video_size_unsupported': 'படம் இந்த சாதனத்திற்கு மிகப் பெரியது.',
  'core.reason.video_frame_rate_unsupported': 'வீடியோவில் வினாடிக்கு {source} பிரேம்கள் உள்ளன. இந்த சாதனம் {device} வரை இயக்கும்.',
  'core.reason.video_level_unsupported': 'வீடியோ இந்த சாதனத்திற்கு மிக அதிகம்.',
  'core.reason.video_bitrate_unsupported': 'வீடியோவில் இந்த சாதனம் படிக்கக்கூடியதை விட அதிக தரவு உள்ளது.',
  'core.reason.video_interlaced_unsupported': 'இந்த சாதனம் இன்டர்லேஸ்டு வீடியோவை இயக்காது.',
  'core.reason.screen_no_hdr': 'இந்தத் திரை HDR ஐக் காட்டாது.',
  'core.reason.screen_hdr_format_unsupported': 'இந்தத் திரை {source} ஐக் காட்டாது.',
  'core.reason.sound_version_unsupported': 'இந்த சாதனம் இந்த {codec} ஒலி பதிப்பை இயக்காது.',
  'core.reason.sound_channels_unsupported': 'ஒலியில் {source} சேனல்கள் உள்ளன. இந்த சாதனம் {device} வரை இயக்கும்.',
  'core.reason.sound_sample_rate_unsupported': 'இந்த சாதனம் {source} Hz ஒலியை இயக்காது.',
  'core.reason.sound_bit_depth_unsupported': 'இந்த சாதனம் {source}-பிட் ஒலியை இயக்காது.',
  'core.reason.output_passthrough_unsupported': 'உங்கள் ஸ்பீக்கர் அல்லது ரிசீவர் {source} ஒலியை ஏற்காது.',
  'core.reason.output_channels_unsupported': 'உங்கள் ஒலி வெளியீடு {device} சேனல்கள் வரை ஏற்கும்.',
  'core.reason.output_sample_rate_unsupported': 'உங்கள் ஒலி வெளியீடு {source} Hz ஐ ஏற்காது.',
  'core.reason.video_property_unsupported': 'இந்த சாதனம் இந்த வீடியோவை இயக்காது ({property}).',
  'core.reason.screen_property_unsupported': 'இந்தத் திரையால் இந்த வீடியோவைக் காட்ட முடியாது ({property}).',
  'core.reason.sound_property_unsupported': 'இந்த சாதனம் இந்த ஒலியை இயக்காது ({property}).',
  'core.reason.output_property_unsupported': 'உங்கள் ஒலி வெளியீடு இந்த ஒலியை ஏற்காது ({property}).',
  'core.reason.container_codec_pair_unsupported': 'இந்த பிளேயர் இந்த வகை கோப்பில் {codec} ஐ இயக்காது.',
  'core.reason.video_combination_unsupported': 'இந்த அளவும் இந்த பிரேம் வீதமும் சேர்ந்து இந்த சாதனத்திற்கு அதிகம்.',
  'core.reason.sound_combination_unsupported': 'இந்த சாதனம் இந்த ஒலியை இந்த வடிவில் இயக்காது.',

  // காரணங்கள்: இந்த சாதனத்தில் அளக்கப்பட்டது
  'core.reason.measured_decode_error': 'இந்தப் பதிப்பு இந்த சாதனத்தில் நின்றுவிட்டது.',
  'core.reason.measured_black_picture': 'இந்தப் பதிப்பு இந்த சாதனத்தில் படம் காட்டவில்லை.',
  'core.reason.measured_no_sound': 'இந்தப் பதிப்பு இந்த சாதனத்தில் ஒலி தரவில்லை.',

  // காரணங்கள்: இப்போது
  'core.reason.device_hot': 'இந்தத் தரத்திற்கு சாதனம் மிகவும் சூடாக உள்ளது.',
  'core.reason.device_busy': 'இந்தத் தரத்திற்கு சாதனம் மிகவும் பிஸியாக உள்ளது.',
  'core.reason.power_saving': 'ஆற்றல் சேமிப்பு இயக்கத்தில் உள்ளது.',
  'core.reason.low_memory': 'சாதனத்தில் நினைவகம் குறைவாக உள்ளது.',
  'core.reason.decoders_in_use': 'வேறொரு செயலி வீடியோவை இயக்குகிறது.',
  'core.reason.screen_hdcp_missing': 'கேபிள் அல்லது திரை பாதுகாக்கப்பட்ட வீடியோவை அனுமதிக்கவில்லை.',
  'core.reason.turned_off_by_user': 'அமைப்புகளில் இது முடக்கப்பட்டுள்ளது.',
  'core.reason.output_in_use': 'மற்றொரு ஆப் ஒலி வெளியீட்டைப் பயன்படுத்துகிறது.',
  'core.reason.line_too_slow': 'இந்தப் பதிப்பிற்கு உங்கள் இணைப்பு மிகவும் மெதுவாக உள்ளது.',

  // காரணங்கள்: ஏற்கனவே வேலை செய்வது
  'core.reason.system_says_smooth': 'நன்றாக இயங்குகிறது.',
  'core.reason.system_says_yes': 'திறக்கலாம்.',
  'core.reason.system_says_rough': 'இயங்குகிறது, ஆனால் தடைபடலாம்.',
  'core.reason.no_decoder_chip': 'வீடியோ சிப் இல்லாமல் இயங்குகிறது, எனவே தடைபடலாம்.',
  'core.reason.measured_smooth': 'முன்பு இந்த சாதனத்தில் நன்றாக இயங்கியது.',
  'core.reason.measured_dropped_frames': 'முன்பு இந்த சாதனத்தில் தடைபட்டது.',
  'core.reason.screen_shows_range': 'திரை அது இருப்பது போலவே காட்டுகிறது.',
  'core.reason.screen_shows_base_range': 'கூடுதல் தரவு இல்லாமல் திரை இந்த HDR வீடியோவைக் காட்டுகிறது.',
  'core.reason.screen_range_mapped': 'HDR சாதாரண வண்ணமாகக் காட்டப்படுகிறது.',
  'core.reason.output_plays': 'ஒலி இயங்குகிறது.',
  'core.reason.output_passthrough': 'ஒலி மாற்றப்படாமல் உங்கள் ரிசீவருக்குச் செல்கிறது.',
  'core.reason.output_bit_perfect': 'ஒலி எதுவும் மாற்றப்படவில்லை.',
  'core.reason.output_resampled': 'ஒலி வேறொரு மாதிரி வீதத்திற்கு மாற்றப்படுகிறது.',
  'core.reason.output_downmixed': 'சரவுண்ட் ஒலி குறைவான சேனல்களில் இயங்குகிறது.',
  'core.reason.line_fits': 'உங்கள் இணைப்பு போதுமான வேகத்தில் உள்ளது.',

  // காரணங்கள்: தெரியவில்லை
  'core.reason.system_no_answer': 'சாதனம் பதில் அளிக்கவில்லை. முயற்சிக்கிறோம்.',
  'core.reason.system_unreliable': 'சாதனத்தின் பதிலை நம்ப முடியாது. முயற்சிக்கிறோம்.',
  'core.reason.source_value_missing': 'இந்தக் கோப்பைப் பற்றிய ஒரு தகவல் இல்லை. முயற்சிக்கிறோம்.',
  'core.reason.line_not_measured': 'இணைப்பு இன்னும் அளக்கப்படவில்லை.',

  // காரணங்கள்: சர்வர் மற்றும் கோப்பு
  'core.reason.network_unreachable': 'சர்வரை அடைய முடியவில்லை.',
  'core.reason.source_missing': 'இந்தக் கோப்பு இப்போது சர்வரில் இல்லை.',
  'core.reason.source_corrupt': 'இந்தக் கோப்பு சேதமடைந்துள்ளது.',
  'core.reason.source_protected': 'இந்தக் கோப்பு நகலெடுப்பதிலிருந்து பாதுகாக்கப்பட்டுள்ளது.',
  'core.reason.access_denied': 'இதற்கு உங்களுக்கு அணுகல் இல்லை.',
  'core.reason.server_error': 'சேவையகத்தில் சிக்கல் உள்ளது.',
  'core.reason.server_busy': 'சர்வர் மற்ற பார்வையாளர்களுடன் பிஸியாக உள்ளது.',
  'core.reason.server_cannot_make': 'இந்த சர்வரால் வேறு பதிப்பை உருவாக்க முடியாது.',
  'core.reason.offer_stale': 'கோப்பு மாறிவிட்டது.',
  'core.reason.stopped_by_user': 'நிறுத்தப்பட்டது.',
  'core.reason.engine_failed': 'இயக்கியைத் தொடங்க முடியவில்லை.',
  'core.reason.unexplained_error': 'இதை இங்கே இயக்க முடியாது.',
  'core.reason.nothing_left': 'இதன் எந்தப் பதிப்பும் இங்கே இயங்காது: {reason}.',
};

export default taTranslations;
