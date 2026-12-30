// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Nepali core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ne',
 *   translations: {
 *     ...defaultTranslations,
 *     ne: neTranslations,
 *   },
 * });
 */
export const neTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'इन्टरनेट जडान छैन।',
  'core.network.timeout': 'सर्भरले जवाफ दिन धेरै समय लगाइरहेको छ।',
  'core.network.serverError': 'सर्भरलाई समस्या छ। केही पलमा फेरि प्रयास गर्नुहोस्।',
  'core.network.notFound': 'त्यो सामग्री फेला पार्न सकिएन।',
  'core.network.rateLimited': 'अत्यधिक अनुरोध। कृपया ढिलो गर्नुहोस्।',

  // Auth
  'core.auth.unauthenticated': 'फेरि साइन इन गर्नुहोस्।',
  'core.auth.forbidden': 'आपको खाता यस सामग्रीमा पहुँच छैन।',
  'core.auth.refreshFailed': 'आपको सत्र ताजा गर्न सकिएन। फेरि साइन इन गर्नुहोस्।',

  // Browser policy
  'core.policy.autoplayBlocked': 'चलन सुरु गर्न कहीँ पनि ट्याप गर्नुहोस् वा क्लिक गर्नुहोस्।',
  'core.policy.userGestureRequired': 'अडियो सक्षम गर्न ट्याप गर्नुहोस्।',
  'core.policy.pipDenied': 'यस सन्दर्भमा चित्र-मा-चित्र अनुमति छैन।',
  'core.policy.fullscreenDenied': 'यस सन्दर्भमा पूर्ण स्क्रिन अनुमति छैन।',
  'core.policy.wakeLockDenied': 'चलन समय स्क्रिन मन्द हुन सक्छ।',

  // Media
  'core.media.unsupported': 'यो उपकरणले यो ढाँचा चलाउन सक्दैन।',

  'core.player.problem': 'प्लेयरमा समस्या छ।',
  'core.subtitles.unavailable': 'उपशीर्षक उपलब्ध छैन।',
  'core.cast.stopped': 'कास्ट बन्द भएको छ।',
  'core.cast.unavailable': 'कास्ट गर्न सकिँदैन।',
  'core.cast.requestFailed': 'कास्ट गर्ने उपकरणले यो अनुरोध पूरा गर्न सक्दैन।',
  'core.lyrics.unavailable': 'गीतका शब्दहरू उपलब्ध छैनन्।',
  'core.policy.outputPickUnavailable': 'यो उपकरणमा ध्वनि आउटपुट बदल्न सकिँदैन।',
  'core.policy.audioOutputBlocked': 'ध्वनि आउटपुट परिवर्तन गर्न रोक लगाइयो।',
  'core.policy.audioOutputPermissionDenied': 'यो ध्वनि आउटपुट प्रयोग गर्ने अनुमति दिइएन।',
  'core.policy.audioOutputGone': 'यो ध्वनि आउटपुट अब उपलब्ध छैन।',
  'core.policy.audioOutputFailed': 'ध्वनि आउटपुट परिवर्तन गर्न सकिएन।',
  'core.policy.audioOutputTimeout': 'ध्वनि आउटपुटले समयमा प्रतिक्रिया दिएन।',
  'core.media.video': 'यो उपकरणले यो भिडियो चलाउँदैन।',
  'core.media.screen': 'यो स्क्रिनले यो भिडियो देखाउन सक्दैन।',
  'core.media.sound': 'यो उपकरणले यो अडियो चलाउँदैन।',
  'core.media.output': 'तपाईंको अडियो आउटपुटले यो अडियो स्वीकार गर्दैन।',
  'core.media.decodeFailed': 'चलन विफल - अर्को उपलब्ध स्रोतमा स्विच गरीरहेको।',
  'core.media.allDecodeFailed': 'यो यहाँ चलाउन सकिँदैन।',

  // DRM
  'core.drm.outputProtection': 'आपको डिस्प्ले यस सामग्रीको सुरक्षा आवश्यकताहरू पूरा गर्दैन।',
  'core.drm.licenseFailed': 'यस सामग्रीको लागि लाइसेन्स प्राप्त गर्न सकिएन।',
  'core.drm.keySystemUnsupported': 'यो उपकरणले सुरक्षित फाइलहरू चलाउन सक्दैन।',

  // State / dev
  'core.state.queueEmpty': 'लामबन्दीमा केही छैन।',
  'core.state.notReady': 'प्लेयर अझै तयार छैन।',

  // A11y announcements
  'core.a11y.playing': '{title} चलाइरहेको',
  'core.a11y.paused': 'रोकिएको',
  'core.a11y.stopped': 'बन्द गरिएको',
  'core.a11y.seeking': '{time} मा खोजीरहेको',
  'core.a11y.trackChange': 'अहिले {title} चलाइरहेको',
  'core.a11y.error': 'चलन समय त्रुटि हुई',
  'core.a11y.muted': 'मौन',
  'core.a11y.unmuted': 'आवाज चालु',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'चलन रोकिएको - अर्को ट्याब अहिले चलाइरहेको।',
  'plugin.media-session.unsupported': 'OS मिडिया नियन्त्रण यो ब्राउजरमा उपलब्ध छैन।',
  'core.reason.video_codec_missing': 'यो उपकरणले {codec} भिडियो चलाउन सक्दैन।',
  'core.reason.sound_codec_missing': 'यो उपकरणले {codec} अडियो चलाउन सक्दैन।',
  'core.reason.container_unsupported': 'यो प्लेयरले {source} फाइलहरू खोल्दैन।',
  'core.reason.video_profile_unsupported': 'यो उपकरणले यस प्रकारको {codec} चलाउँदैन।',
  'core.reason.video_chroma_unsupported': 'यो उपकरणले {source} रङको विवरण देखाउँदैन।',
  'core.reason.video_bit_depth_unsupported': 'भिडियो {source}-बिट हो। यो उपकरणले {device}-बिटसम्म चलाउँछ।',
  'core.reason.video_hdr_format_unsupported': 'यो उपकरणले HDR संस्करण {source} चलाउँदैन।',
  'core.reason.video_size_unsupported': 'छवि यो उपकरणको लागि धेरै ठूलो छ।',
  'core.reason.video_frame_rate_unsupported': 'भिडियोमा प्रति सेकेन्ड {source} फ्रेम छन्। यो उपकरणले {device} सम्म चलाउँछ।',
  'core.reason.video_level_unsupported': 'भिडियो यो उपकरणको लागि धेरै भारी छ।',
  'core.reason.video_bitrate_unsupported': 'भिडियोमा यो उपकरणले पढ्न सक्ने भन्दा बढी डेटा छ।',
  'core.reason.video_interlaced_unsupported': 'यो उपकरणले इन्टरलेस्ड भिडियो चलाउँदैन।',
  'core.reason.screen_no_hdr': 'यो स्क्रिनले HDR देखाउँदैन।',
  'core.reason.screen_hdr_format_unsupported': 'यो स्क्रिनले {source} देखाउँदैन।',
  'core.reason.sound_version_unsupported': 'यो उपकरणले {codec} अडियोको यो संस्करण चलाउँदैन।',
  'core.reason.sound_channels_unsupported': 'अडियोमा {source} च्यानल छन्। यो उपकरणले {device} सम्म चलाउँछ।',
  'core.reason.sound_sample_rate_unsupported': 'यो उपकरणले {source} Hz को अडियो चलाउँदैन।',
  'core.reason.sound_bit_depth_unsupported': 'यो उपकरणले {source}-बिट अडियो चलाउँदैन।',
  'core.reason.output_passthrough_unsupported': 'तपाईंको स्पिकर वा रिसिभरले {source} अडियो स्वीकार गर्दैन।',
  'core.reason.output_channels_unsupported': 'तपाईंको अडियो आउटपुटले {device} च्यानलसम्म सम्हाल्छ।',
  'core.reason.output_sample_rate_unsupported': 'तपाईंको अडियो आउटपुटले {source} Hz स्वीकार गर्दैन।',
  'core.reason.video_property_unsupported': 'यो उपकरणले यो भिडियो चलाउँदैन ({property})।',
  'core.reason.screen_property_unsupported': 'यो स्क्रिनले यो भिडियो देखाउन सक्दैन ({property})।',
  'core.reason.sound_property_unsupported': 'यो उपकरणले यो अडियो चलाउँदैन ({property})।',
  'core.reason.output_property_unsupported': 'तपाईंको अडियो आउटपुटले यो अडियो स्वीकार गर्दैन ({property})।',
  'core.reason.container_codec_pair_unsupported': 'यो प्लेयरले यस प्रकारको फाइलमा {codec} चलाउँदैन।',
  'core.reason.video_combination_unsupported': 'यो ढाँचा र यो फ्रेम रेट सँगै यो उपकरणको लागि धेरै छन्।',
  'core.reason.sound_combination_unsupported': 'यो उपकरणले यो अडियो यस रूपमा चलाउँदैन।',
  'core.reason.measured_decode_error': 'यो संस्करण यो उपकरणमा रोकियो।',
  'core.reason.measured_black_picture': 'यो संस्करणले यो उपकरणमा छवि देखाएन।',
  'core.reason.measured_no_sound': 'यो संस्करणले यो उपकरणमा अडियो बजाएन।',
  'core.reason.device_hot': 'यो गुणस्तरको लागि उपकरण धेरै तातो छ।',
  'core.reason.device_busy': 'यो गुणस्तरको लागि उपकरण धेरै व्यस्त छ।',
  'core.reason.power_saving': 'पावर बचत चालु छ।',
  'core.reason.low_memory': 'उपकरणमा मेमोरी धेरै कम छ।',
  'core.reason.decoders_in_use': 'अर्को एपले भिडियो चलाइरहेको छ।',
  'core.reason.screen_hdcp_missing': 'केबल वा स्क्रिनले सुरक्षित भिडियोलाई अनुमति दिँदैन।',
  'core.reason.turned_off_by_user': 'सेटिङमा यो बन्द छ।',
  'core.reason.output_in_use': 'अर्को एपले अडियो आउटपुट प्रयोग गरिरहेको छ।',
  'core.reason.line_too_slow': 'तपाईंको जडान यो संस्करणको लागि धेरै ढिलो छ।',
  'core.reason.system_says_smooth': 'राम्रोसँग चल्छ।',
  'core.reason.system_says_yes': 'खोल्न सकिन्छ।',
  'core.reason.system_says_rough': 'चल्छ, तर अड्न सक्छ।',
  'core.reason.no_decoder_chip': 'भिडियो चिप बिना चल्छ, त्यसैले अड्न सक्छ।',
  'core.reason.measured_smooth': 'यो उपकरणमा पहिले राम्रोसँग चलेको थियो।',
  'core.reason.measured_dropped_frames': 'यो उपकरणमा पहिले अड्यो।',
  'core.reason.screen_shows_range': 'स्क्रिनले जस्तो छ त्यस्तै देखाउँछ।',
  'core.reason.screen_shows_base_range': 'स्क्रिनले यो HDR भिडियो थप डेटा बिना देखाउँछ।',
  'core.reason.screen_range_mapped': 'HDR लाई सामान्य रङका रूपमा देखाइन्छ।',
  'core.reason.output_plays': 'अडियो चल्दैछ।',
  'core.reason.output_passthrough': 'अडियो बदलिएन र तपाईंको रिसिभरमा जान्छ।',
  'core.reason.output_bit_perfect': 'अडियो बिलकुल बदलिँदैन।',
  'core.reason.output_resampled': 'अडियो अर्को सेम्पल रेटमा बदलिन्छ।',
  'core.reason.output_downmixed': 'सराउन्ड कम च्यानलसहित चलाइन्छ।',
  'core.reason.line_fits': 'तपाईंको जडान पर्याप्त छिटो छ।',
  'core.reason.system_no_answer': 'उपकरणले जवाफ दिएन। हामी फेरि प्रयास गर्छौं।',
  'core.reason.system_unreliable': 'उपकरणको जवाफमा भरोसा गर्न सकिँदैन। हामी फेरि प्रयास गर्छौं।',
  'core.reason.source_value_missing': 'यस फाइलको बारेमा एउटा जानकारी छुटेको छ। हामी फेरि प्रयास गर्छौं।',
  'core.reason.line_not_measured': 'जडान अहिलेसम्म मापन गरिएको छैन।',
  'core.reason.network_unreachable': 'सर्भरमा पुग्न सकिएन।',
  'core.reason.source_missing': 'यो फाइल अहिले सर्भरमा छैन।',
  'core.reason.source_corrupt': 'यो फाइल बिग्रिएको छ।',
  'core.reason.source_protected': 'यो फाइल प्रतिलिपिबाट सुरक्षित छ।',
  'core.reason.access_denied': 'तपाईंलाई यसमा पहुँच छैन।',
  'core.reason.server_error': 'सर्भरमा समस्या छ।',
  'core.reason.server_busy': 'सर्भर अन्य दर्शकहरूसँग व्यस्त छ।',
  'core.reason.server_cannot_make': 'यो सर्भरले अर्को संस्करण बनाउन सक्दैन।',
  'core.reason.offer_stale': 'फाइल बदलिएको छ।',
  'core.reason.stopped_by_user': 'रोकियो।',
  'core.reason.engine_failed': 'प्लेयर सुरु हुन सक्दैन।',
  'core.reason.unexplained_error': 'यो यहाँ चलाउन सकिँदैन।',
  'core.reason.nothing_left': 'यसको कुनै संस्करण यहाँ चल्दैन: {reason}।',
};

export default neTranslations;
