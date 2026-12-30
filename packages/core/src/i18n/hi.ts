// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Hindi core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'hi',
 *   translations: {
 *     ...defaultTranslations,
 *     hi: hiTranslations,
 *   },
 * });
 */
export const hiTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'कोई इंटरनेट कनेक्शन नहीं।',
  'core.network.timeout': 'सर्वर जवाब देने में बहुत समय ले रहा है।',
  'core.network.serverError': 'सर्वर को समस्याएं हो रही हैं। एक पल में फिर से कोशिश करें।',
  'core.network.notFound': 'वह सामग्री नहीं मिल सकी।',
  'core.network.rateLimited': 'बहुत सारे अनुरोध। कृपया धीमा करें।',

  // Auth
  'core.auth.unauthenticated': 'फिर से साइन इन करें।',
  'core.auth.forbidden': 'आपके खाते को इस सामग्री तक पहुंच नहीं है।',
  'core.auth.refreshFailed': 'आपके सेशन को ताज़ा नहीं किया जा सका। फिर से साइन इन करें।',

  // Browser policy
  'core.policy.autoplayBlocked': 'प्लेबैक शुरू करने के लिए कहीं भी टैप या क्लिक करें।',
  'core.policy.userGestureRequired': 'ऑडियो सक्षम करने के लिए टैप करें।',
  'core.policy.pipDenied': 'इस संदर्भ में चित्र-में-चित्र की अनुमति नहीं है।',
  'core.policy.fullscreenDenied': 'इस संदर्भ में पूर्ण स्क्रीन की अनुमति नहीं है।',
  'core.policy.wakeLockDenied': 'प्लेबैक के दौरान स्क्रीन कम हो सकती है।',

  // Media
  'core.media.unsupported': 'यह डिवाइस यह फ़ॉर्मैट नहीं चला सकता।',

  'core.player.problem': 'प्लेयर में समस्या है।',
  'core.subtitles.unavailable': 'सबटाइटल उपलब्ध नहीं हैं।',
  'core.cast.stopped': 'कास्टिंग रुक गई है।',
  'core.cast.unavailable': 'कास्ट करना उपलब्ध नहीं है।',
  'core.cast.requestFailed': 'कास्ट डिवाइस यह अनुरोध पूरा नहीं कर सकता।',
  'core.lyrics.unavailable': 'गाने के बोल उपलब्ध नहीं हैं।',
  'core.policy.outputPickUnavailable': 'इस डिवाइस पर साउंड आउटपुट नहीं बदला जा सकता।',
  'core.policy.audioOutputBlocked': 'साउंड आउटपुट बदलने से रोक दिया गया।',
  'core.policy.audioOutputPermissionDenied': 'इस साउंड आउटपुट के इस्तेमाल की अनुमति नहीं मिली।',
  'core.policy.audioOutputGone': 'यह साउंड आउटपुट अब उपलब्ध नहीं है।',
  'core.policy.audioOutputFailed': 'साउंड आउटपुट बदला नहीं जा सका।',
  'core.policy.audioOutputTimeout': 'साउंड आउटपुट ने समय पर जवाब नहीं दिया।',
  'core.media.video': 'यह डिवाइस यह वीडियो नहीं चलाता।',
  'core.media.screen': 'यह स्क्रीन यह वीडियो नहीं दिखा सकती।',
  'core.media.sound': 'यह डिवाइस यह ऑडियो नहीं चलाता।',
  'core.media.output': 'आपका ऑडियो आउटपुट यह ऑडियो स्वीकार नहीं करता।',
  'core.media.decodeFailed': 'प्लेबैक विफल — अगले उपलब्ध स्रोत पर स्विच कर रहे हैं।',
  'core.media.allDecodeFailed': 'इसे यहाँ नहीं चला सकते।',

  // DRM
  'core.drm.outputProtection': 'आपकी डिस्प्ले इस सामग्री के लिए सुरक्षा आवश्यकताओं को पूरा नहीं करती है।',
  'core.drm.licenseFailed': 'इस सामग्री के लिए लाइसेंस प्राप्त नहीं कर सका।',
  'core.drm.keySystemUnsupported': 'यह डिवाइस सुरक्षित फ़ाइलें नहीं चला सकता।',

  // State / dev
  'core.state.queueEmpty': 'कतार में कुछ नहीं है।',
  'core.state.notReady': 'प्लेयर अभी तक तैयार नहीं है।',

  // A11y announcements
  'core.a11y.playing': '{title} चल रहा है',
  'core.a11y.paused': 'रुका हुआ',
  'core.a11y.stopped': 'रोका गया',
  'core.a11y.seeking': '{time} को खोज रहे हैं',
  'core.a11y.trackChange': 'अब {title} चल रहा है',
  'core.a11y.error': 'प्लेबैक के दौरान एक त्रुटि हुई',
  'core.a11y.muted': 'म्यूट किया गया',
  'core.a11y.unmuted': 'अनम्यूट किया गया',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'प्लेबैक रोका गया — अन्य टैब अब चल रहा है।',
  'plugin.media-session.unsupported': 'OS मीडिया नियंत्रण इस ब्राउज़र में उपलब्ध नहीं हैं।',

  // कारण: डिवाइस और स्क्रीन
  'core.reason.video_codec_missing': 'यह डिवाइस {codec} वीडियो नहीं चला सकता।',
  'core.reason.sound_codec_missing': 'यह डिवाइस {codec} ऑडियो नहीं चला सकता।',
  'core.reason.container_unsupported': 'यह प्लेयर {source} फ़ाइलें नहीं खोलता।',
  'core.reason.video_profile_unsupported': 'यह डिवाइस इस तरह का {codec} नहीं चलाता।',
  'core.reason.video_chroma_unsupported': 'यह डिवाइस {source} रंग का विवरण नहीं दिखाता।',
  'core.reason.video_bit_depth_unsupported': 'वीडियो {source}-बिट का है। यह डिवाइस {device}-बिट तक चलाता है।',
  'core.reason.video_hdr_format_unsupported': 'यह डिवाइस HDR संस्करण {source} नहीं चलाता।',
  'core.reason.video_size_unsupported': 'चित्र इस डिवाइस के लिए बहुत बड़ा है।',
  'core.reason.video_frame_rate_unsupported': 'वीडियो में प्रति सेकंड {source} फ़्रेम हैं। यह डिवाइस {device} तक चलाता है।',
  'core.reason.video_level_unsupported': 'वीडियो इस डिवाइस के लिए बहुत भारी है।',
  'core.reason.video_bitrate_unsupported': 'वीडियो में इस डिवाइस के पढ़ने से ज़्यादा डेटा है।',
  'core.reason.video_interlaced_unsupported': 'यह डिवाइस इंटरलेस्ड वीडियो नहीं चलाता।',
  'core.reason.screen_no_hdr': 'यह स्क्रीन HDR नहीं दिखाती।',
  'core.reason.screen_hdr_format_unsupported': 'यह स्क्रीन {source} नहीं दिखाती।',
  'core.reason.sound_version_unsupported': 'यह डिवाइस {codec} ऑडियो का यह संस्करण नहीं चलाता।',
  'core.reason.sound_channels_unsupported': 'ऑडियो में {source} चैनल हैं। यह डिवाइस {device} तक चलाता है।',
  'core.reason.sound_sample_rate_unsupported': 'यह डिवाइस {source} Hz का ऑडियो नहीं चलाता।',
  'core.reason.sound_bit_depth_unsupported': 'यह डिवाइस {source}-बिट ऑडियो नहीं चलाता।',
  'core.reason.output_passthrough_unsupported': 'आपका स्पीकर या रिसीवर {source} ऑडियो स्वीकार नहीं करता।',
  'core.reason.output_channels_unsupported': 'आपका ऑडियो आउटपुट {device} चैनल तक स्वीकार करता है।',
  'core.reason.output_sample_rate_unsupported': 'आपका ऑडियो आउटपुट {source} Hz स्वीकार नहीं करता।',
  'core.reason.video_property_unsupported': 'यह डिवाइस यह वीडियो नहीं चलाता ({property})।',
  'core.reason.screen_property_unsupported': 'यह स्क्रीन यह वीडियो नहीं दिखा सकती ({property})।',
  'core.reason.sound_property_unsupported': 'यह डिवाइस यह ऑडियो नहीं चलाता ({property})।',
  'core.reason.output_property_unsupported': 'आपका ऑडियो आउटपुट यह ऑडियो स्वीकार नहीं करता ({property})।',
  'core.reason.container_codec_pair_unsupported': 'यह प्लेयर इस तरह की फ़ाइल में {codec} नहीं चलाता।',
  'core.reason.video_combination_unsupported': 'यह आकार और फ़्रेम दर साथ मिलकर इस डिवाइस के लिए बहुत ज़्यादा हैं।',
  'core.reason.sound_combination_unsupported': 'यह डिवाइस यह ऑडियो इस रूप में नहीं चलाता।',

  // कारण: इस डिवाइस पर मापा गया
  'core.reason.measured_decode_error': 'यह संस्करण इस डिवाइस पर रुक गया।',
  'core.reason.measured_black_picture': 'इस संस्करण ने इस डिवाइस पर कोई चित्र नहीं दिखाया।',
  'core.reason.measured_no_sound': 'इस संस्करण ने इस डिवाइस पर कोई आवाज़ नहीं दी।',

  // कारण: अभी
  'core.reason.device_hot': 'इस गुणवत्ता के लिए डिवाइस बहुत गर्म है।',
  'core.reason.device_busy': 'इस गुणवत्ता के लिए डिवाइस बहुत व्यस्त है।',
  'core.reason.power_saving': 'पावर सेविंग चालू है।',
  'core.reason.low_memory': 'डिवाइस में मेमोरी कम है।',
  'core.reason.decoders_in_use': 'दूसरा ऐप वीडियो चला रहा है।',
  'core.reason.screen_hdcp_missing': 'केबल या स्क्रीन सुरक्षित वीडियो की अनुमति नहीं देते।',
  'core.reason.turned_off_by_user': 'सेटिंग में यह बंद है।',
  'core.reason.output_in_use': 'कोई दूसरा ऐप ऑडियो आउटपुट इस्तेमाल कर रहा है।',
  'core.reason.line_too_slow': 'इस संस्करण के लिए आपका कनेक्शन बहुत धीमा है।',

  // कारण: क्या चल सकता है
  'core.reason.system_says_smooth': 'अच्छी तरह चलता है।',
  'core.reason.system_says_yes': 'खोला जा सकता है।',
  'core.reason.system_says_rough': 'चलता है, पर अटक सकता है।',
  'core.reason.no_decoder_chip': 'वीडियो चिप के बिना चलता है, इसलिए अटक सकता है।',
  'core.reason.measured_smooth': 'पहले इस डिवाइस पर अच्छी तरह चला था।',
  'core.reason.measured_dropped_frames': 'पहले इस डिवाइस पर अटका था।',
  'core.reason.screen_shows_range': 'स्क्रीन इसे जैसा है वैसा दिखाती है।',
  'core.reason.screen_shows_base_range': 'स्क्रीन यह HDR वीडियो बिना अतिरिक्त डेटा के दिखाती है।',
  'core.reason.screen_range_mapped': 'HDR को सामान्य रंग की तरह दिखाया जाता है।',
  'core.reason.output_plays': 'ऑडियो चल रहा है।',
  'core.reason.output_passthrough': 'ऑडियो बिना बदले आपके रिसीवर तक जाता है।',
  'core.reason.output_bit_perfect': 'ऑडियो बिल्कुल नहीं बदला जाता।',
  'core.reason.output_resampled': 'ऑडियो को दूसरी सैंपल दर में बदला जाता है।',
  'core.reason.output_downmixed': 'सराउंड ऑडियो कम चैनल के साथ चलता है।',
  'core.reason.line_fits': 'आपका कनेक्शन काफ़ी तेज़ है।',

  // कारण: अज्ञात
  'core.reason.system_no_answer': 'डिवाइस ने जवाब नहीं दिया। हम फिर से कोशिश करते हैं।',
  'core.reason.system_unreliable': 'डिवाइस के जवाब पर भरोसा नहीं किया जा सकता। हम फिर से कोशिश करते हैं।',
  'core.reason.source_value_missing': 'इस फ़ाइल की एक जानकारी गायब है। हम फिर से कोशिश करते हैं।',
  'core.reason.line_not_measured': 'कनेक्शन अभी मापा नहीं गया है।',

  // कारण: सर्वर और फ़ाइल
  'core.reason.network_unreachable': 'सर्वर तक पहुंचा नहीं जा सकता।',
  'core.reason.source_missing': 'यह फ़ाइल अभी सर्वर पर नहीं है।',
  'core.reason.source_corrupt': 'यह फ़ाइल खराब है।',
  'core.reason.source_protected': 'यह फ़ाइल कॉपी से सुरक्षित है।',
  'core.reason.access_denied': 'आपके पास इसकी पहुंच नहीं है।',
  'core.reason.server_error': 'सर्वर में समस्या है।',
  'core.reason.server_busy': 'सर्वर दूसरे दर्शकों के साथ व्यस्त है।',
  'core.reason.server_cannot_make': 'यह सर्वर एक और संस्करण नहीं बना सकता।',
  'core.reason.offer_stale': 'फ़ाइल बदल गई है।',
  'core.reason.stopped_by_user': 'रोक दिया गया।',
  'core.reason.engine_failed': 'प्लेयर शुरू नहीं हो पा रहा है।',
  'core.reason.unexplained_error': 'इसे यहाँ नहीं चला सकते।',
  'core.reason.nothing_left': 'यहाँ इसका कोई संस्करण नहीं चलता: {reason}।',
};

export default hiTranslations;
