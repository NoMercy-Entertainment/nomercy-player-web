// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Marathi core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'mr',
 *   translations: {
 *     ...defaultTranslations,
 *     mr: mrTranslations,
 *   },
 * });
 */
export const mrTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'इंटरनेट कनेक्शन नाही.',
  'core.network.timeout': 'सर्व्हर उत्तर द्यायला खूप वेळ घेत आहे.',
  'core.network.serverError': 'सर्व्हरला समस्या आहे. थोड्या वेळात पुन्हा प्रयत्न करा.',
  'core.network.notFound': 'ती सामग्री सापडली नाही.',
  'core.network.rateLimited': 'खूप विनंत्या. कृपया धीमे करा.',

  // Auth
  'core.auth.unauthenticated': 'पुन्हा साइन इन करा.',
  'core.auth.forbidden': 'आपल्या खात्याला हीसामग्रीच प्रवेश नाही.',
  'core.auth.refreshFailed': 'आपले सत्र ताजे करू शकले नाही. पुन्हा साइन इन करा.',

  // Browser policy
  'core.policy.autoplayBlocked': 'चालू करण्यास प्रारंभ करण्यासाठी कोथीही टॅप किंवा क्लिक करा.',
  'core.policy.userGestureRequired': 'ऑडिओ सक्षम करण्यासाठी टॅप करा.',
  'core.policy.pipDenied': 'या संदर्भामध्ये चित्र-मध्ये-चित्र परवानगी नाही.',
  'core.policy.fullscreenDenied': 'या संदर्भामध्ये पूर्ण स्क्रीन परवानगी नाही.',
  'core.policy.wakeLockDenied': 'चालू करताना स्क्रीन मंद होऊ शकते.',

  // Media
  'core.media.unsupported': 'हे उपकरण हे स्वरूप प्ले करू शकत नाही.',

  'core.player.problem': 'प्लेयरमध्ये समस्या आहे.',
  'core.subtitles.unavailable': 'उपशीर्षके उपलब्ध नाहीत.',
  'core.cast.stopped': 'कास्टिंग थांबले आहे.',
  'core.cast.unavailable': 'कास्ट करता येत नाही.',
  'core.cast.requestFailed': 'कास्ट उपकरण ही विनंती पूर्ण करू शकत नाही.',
  'core.lyrics.unavailable': 'गाण्याचे बोल उपलब्ध नाहीत.',
  'core.policy.outputPickUnavailable': 'या उपकरणावर साउंड आउटपुट बदलता येत नाही.',
  'core.policy.audioOutputBlocked': 'साउंड आउटपुट बदलण्यास प्रतिबंध केला गेला.',
  'core.policy.audioOutputPermissionDenied': 'हे साउंड आउटपुट वापरण्याची परवानगी नाकारली गेली.',
  'core.policy.audioOutputGone': 'हे साउंड आउटपुट आता उपलब्ध नाही.',
  'core.policy.audioOutputFailed': 'साउंड आउटपुट बदलता आले नाही.',
  'core.policy.audioOutputTimeout': 'साउंड आउटपुटने वेळेत प्रतिसाद दिला नाही.',
  'core.media.video': 'हे उपकरण हा व्हिडिओ प्ले करत नाही.',
  'core.media.screen': 'ही स्क्रीन हा व्हिडिओ दाखवू शकत नाही.',
  'core.media.sound': 'हे उपकरण हा ऑडिओ प्ले करत नाही.',
  'core.media.output': 'तुमचे ऑडिओ आउटपुट हा ऑडिओ स्वीकारत नाही.',
  'core.media.decodeFailed': 'चालू करणे अयोग्य - पुढील उपलब्ध स्रोतकडे स्विच करीत आहे.',
  'core.media.allDecodeFailed': 'हे येथे प्ले करता येत नाही.',

  // DRM
  'core.drm.outputProtection': 'आपल्या डिस्प्लेला हीसामग्रीचीसुरक्षा आवश्यकता पूरणकरत नाही.',
  'core.drm.licenseFailed': 'हीसामग्रीचा परवाना मिळवू शकले नाही.',
  'core.drm.keySystemUnsupported': 'हे उपकरण संरक्षित फाइल प्ले करू शकत नाही.',

  // State / dev
  'core.state.queueEmpty': 'रांगेत काहीही नाही.',
  'core.state.notReady': 'प्लेयर अजून तयार नाही.',

  // A11y announcements
  'core.a11y.playing': '{title} चालू करीत आहे',
  'core.a11y.paused': 'विराम दिला',
  'core.a11y.stopped': 'थांबवले',
  'core.a11y.seeking': '{time} साठी शोधत आहे',
  'core.a11y.trackChange': 'आता {title} चालू करीत आहे',
  'core.a11y.error': 'चालू करताना त्रुटी घडली',
  'core.a11y.muted': 'मूक',
  'core.a11y.unmuted': 'आवाज चालू',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'चालू करणे विराम दिले - दुसरा टॅब आता चालू करीत आहे.',
  'plugin.media-session.unsupported': 'OS मीडिया नियंत्रण या ब्राउজरमध्ये उपलब्ध नाही.',

  'core.reason.video_codec_missing': 'हे उपकरण {codec} व्हिडिओ प्ले करू शकत नाही.',
  'core.reason.sound_codec_missing': 'हे उपकरण {codec} ऑडिओ प्ले करू शकत नाही.',
  'core.reason.container_unsupported': 'हा प्लेयर {source} फाइल्स उघडत नाही.',
  'core.reason.video_profile_unsupported': 'हे उपकरण या प्रकारचा {codec} प्ले करत नाही.',
  'core.reason.video_chroma_unsupported': 'हे उपकरण {source} रंग तपशील दाखवत नाही.',
  'core.reason.video_bit_depth_unsupported': 'व्हिडिओ {source}-बिट आहे. हे उपकरण {device}-बिटपर्यंत प्ले करते.',
  'core.reason.video_hdr_format_unsupported': 'हे उपकरण HDR आवृत्ती {source} प्ले करत नाही.',
  'core.reason.video_size_unsupported': 'हे चित्र या उपकरणासाठी खूप मोठे आहे.',
  'core.reason.video_frame_rate_unsupported': 'व्हिडिओमध्ये प्रति सेकंद {source} फ्रेम्स आहेत. हे उपकरण {device} पर्यंत प्ले करते.',
  'core.reason.video_level_unsupported': 'हा व्हिडिओ या उपकरणासाठी खूप जड आहे.',
  'core.reason.video_bitrate_unsupported': 'व्हिडिओमध्ये या उपकरणाला वाचता येईल त्यापेक्षा जास्त डेटा आहे.',
  'core.reason.video_interlaced_unsupported': 'हे उपकरण इंटरलेस्ड व्हिडिओ प्ले करत नाही.',
  'core.reason.screen_no_hdr': 'ही स्क्रीन HDR दाखवत नाही.',
  'core.reason.screen_hdr_format_unsupported': 'ही स्क्रीन {source} दाखवत नाही.',
  'core.reason.sound_version_unsupported': 'हे उपकरण या आवृत्तीचा {codec} ऑडिओ प्ले करत नाही.',
  'core.reason.sound_channels_unsupported': 'ऑडिओमध्ये {source} चॅनेल आहेत. हे उपकरण {device} चॅनेलपर्यंत प्ले करते.',
  'core.reason.sound_sample_rate_unsupported': 'हे उपकरण {source} Hz ऑडिओ प्ले करत नाही.',
  'core.reason.sound_bit_depth_unsupported': 'हे उपकरण {source}-बिट ऑडिओ प्ले करत नाही.',
  'core.reason.output_passthrough_unsupported': 'तुमचा स्पीकर किंवा रिसीव्हर {source} ऑडिओ स्वीकारत नाही.',
  'core.reason.output_channels_unsupported': 'तुमचे ऑडिओ आउटपुट {device} चॅनेलपर्यंत स्वीकारते.',
  'core.reason.output_sample_rate_unsupported': 'तुमचे ऑडिओ आउटपुट {source} Hz स्वीकारत नाही.',
  'core.reason.video_property_unsupported': 'हे उपकरण हा व्हिडिओ प्ले करत नाही ({property}).',
  'core.reason.screen_property_unsupported': 'ही स्क्रीन हा व्हिडिओ दाखवू शकत नाही ({property}).',
  'core.reason.sound_property_unsupported': 'हे उपकरण हा ऑडिओ प्ले करत नाही ({property}).',
  'core.reason.output_property_unsupported': 'तुमचे ऑडिओ आउटपुट हा ऑडिओ स्वीकारत नाही ({property}).',
  'core.reason.container_codec_pair_unsupported': 'हा प्लेयर या प्रकारच्या फाइलमध्ये {codec} प्ले करत नाही.',
  'core.reason.video_combination_unsupported': 'हा आकार आणि फ्रेम दर एकत्र या उपकरणासाठी खूप जास्त आहेत.',
  'core.reason.sound_combination_unsupported': 'हे उपकरण हा ऑडिओ या स्वरूपात प्ले करत नाही.',
  'core.reason.measured_decode_error': 'ही आवृत्ती या उपकरणावर थांबली.',
  'core.reason.measured_black_picture': 'ही आवृत्ती या उपकरणावर चित्र दाखवत नव्हती.',
  'core.reason.measured_no_sound': 'ही आवृत्ती या उपकरणावर आवाज देत नव्हती.',
  'core.reason.device_hot': 'या दर्जासाठी उपकरण खूप गरम आहे.',
  'core.reason.device_busy': 'या दर्जासाठी उपकरण खूप व्यस्त आहे.',
  'core.reason.power_saving': 'पॉवर सेव्हिंग चालू आहे.',
  'core.reason.low_memory': 'उपकरणाकडे मेमरी कमी आहे.',
  'core.reason.decoders_in_use': 'दुसरे ॲप व्हिडिओ प्ले करत आहे.',
  'core.reason.screen_hdcp_missing': 'केबल किंवा स्क्रीन संरक्षित व्हिडिओला परवानगी देत नाही.',
  'core.reason.turned_off_by_user': 'सेटिंग्जमध्ये हे बंद आहे.',
  'core.reason.output_in_use': 'दुसरे अ‍ॅप ऑडिओ आउटपुट वापरत आहे.',
  'core.reason.line_too_slow': 'तुमचे कनेक्शन या आवृत्तीसाठी खूप हळू आहे.',
  'core.reason.system_says_smooth': 'छान प्ले होते.',
  'core.reason.system_says_yes': 'उघडता येते.',
  'core.reason.system_says_rough': 'प्ले होते, पण अडखळू शकते.',
  'core.reason.no_decoder_chip': 'व्हिडिओ चिपशिवाय प्ले होते, त्यामुळे अडखळू शकते.',
  'core.reason.measured_smooth': 'यापूर्वी या उपकरणावर छान प्ले झाले होते.',
  'core.reason.measured_dropped_frames': 'यापूर्वी या उपकरणावर अडखळले होते.',
  'core.reason.screen_shows_range': 'स्क्रीन ते जसे आहे तसे दाखवते.',
  'core.reason.screen_shows_base_range': 'स्क्रीन हा HDR व्हिडिओ अतिरिक्त डेटाशिवाय दाखवते.',
  'core.reason.screen_range_mapped': 'HDR सामान्य रंगांप्रमाणे दाखवले जाते.',
  'core.reason.output_plays': 'ऑडिओ प्ले होत आहे.',
  'core.reason.output_passthrough': 'ऑडिओ बदल न करता तुमच्या रिसीव्हरकडे जातो.',
  'core.reason.output_bit_perfect': 'ऑडिओमध्ये अजिबात बदल होत नाही.',
  'core.reason.output_resampled': 'ऑडिओ दुसऱ्या सॅम्पल रेटमध्ये बदलला जातो.',
  'core.reason.output_downmixed': 'सराउंड कमी चॅनेलवर प्ले होतो.',
  'core.reason.line_fits': 'तुमचे कनेक्शन पुरेसे वेगवान आहे.',
  'core.reason.system_no_answer': 'उपकरणाने उत्तर दिले नाही. आम्ही पुन्हा प्रयत्न करतो.',
  'core.reason.system_unreliable': 'उपकरणाच्या उत्तरावर विश्वास ठेवता येत नाही. आम्ही पुन्हा प्रयत्न करतो.',
  'core.reason.source_value_missing': 'या फाइलबद्दलची एक माहिती गहाळ आहे. आम्ही पुन्हा प्रयत्न करतो.',
  'core.reason.line_not_measured': 'कनेक्शन अजून मोजलेले नाही.',
  'core.reason.network_unreachable': 'सर्व्हरपर्यंत पोहोचता येत नाही.',
  'core.reason.source_missing': 'ही फाइल आता सर्व्हरवर नाही.',
  'core.reason.source_corrupt': 'ही फाइल खराब आहे.',
  'core.reason.source_protected': 'ही फाइल कॉपी होण्यापासून संरक्षित आहे.',
  'core.reason.access_denied': 'यासाठी तुम्हाला प्रवेश नाही.',
  'core.reason.server_error': 'सर्व्हरमध्ये समस्या आहे.',
  'core.reason.server_busy': 'सर्व्हर इतर प्रेक्षकांमुळे व्यस्त आहे.',
  'core.reason.server_cannot_make': 'हा सर्व्हर दुसरी आवृत्ती तयार करू शकत नाही.',
  'core.reason.offer_stale': 'फाइल बदलली आहे.',
  'core.reason.stopped_by_user': 'थांबवले.',
  'core.reason.engine_failed': 'प्लेयर सुरू होत नाही.',
  'core.reason.unexplained_error': 'हे येथे प्ले करता येत नाही.',
  'core.reason.nothing_left': 'या सामग्रीची कोणतीही आवृत्ती येथे प्ले होत नाही: {reason}.',
};

export default mrTranslations;
