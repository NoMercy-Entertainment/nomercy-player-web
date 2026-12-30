// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Yoruba core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'yo',
 *   translations: {
 *     ...defaultTranslations,
 *     yo: yoTranslations,
 *   },
 * });
 */
export const yoTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Bayi si Ikunra Intanẹti.',
  'core.network.timeout': 'Sáfà ń pẹ́ jù láti dáhùn.',
  'core.network.serverError': 'Server ni awọ àwọn ẹ̀ ìran. Gbe eti lo ni akoko.',
  'core.network.notFound': 'Iyalẹnu naa ko le gbê.',
  'core.network.rateLimited': 'Ọpọlọpọ ìbeèrè nidii. Jọwọ ṣanwọ.',

  // Auth
  'core.auth.unauthenticated': 'Wọlé lẹ́ẹ̀kan sí i.',
  'core.auth.forbidden': 'Iwe rẹ kii ni ihọtọ si iyalẹnu yii.',
  'core.auth.refreshFailed': 'A kii le tun ṣiṣẹ rẹ. Ṣafihan lẹẹkan.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Kan tabi un nibikita lati bẹrẹ ṣeé.',
  'core.policy.userGestureRequired': 'Kan lati kọja ohun ẹlọ.',
  'core.policy.pipDenied': 'Aworan ni aworan kii ni iranlọwọ nidani asiko yii.',
  'core.policy.fullscreenDenied': 'Ibadandun akúkù kii ni iranlọwọ nidani asiko yii.',
  'core.policy.wakeLockDenied': 'Ibadandun le di dudu lakoko ṣeé.',

  // Media
  'core.media.unsupported': 'Ẹ̀rọ yìí kò lè ṣe irú fáìlì yìí.',

  'core.player.problem': 'Ẹ̀rọ amúṣeré ní ìṣòro.',
  'core.subtitles.unavailable': 'Àkọlé abẹ́ àwòrán kò sí.',
  'core.cast.stopped': 'Fífiranṣẹ́ sí ẹ̀rọ mìíràn ti dúró.',
  'core.cast.unavailable': 'Kò ṣeé fi ránṣẹ́ sí ẹ̀rọ mìíràn.',
  'core.cast.requestFailed': 'Ẹ̀rọ tó ń gbà á kò lè parí ìbéèrè yìí.',
  'core.lyrics.unavailable': 'Ọ̀rọ̀ orin kò sí.',
  'core.policy.outputPickUnavailable': 'A kò lè yí ọ̀nà tí ohùn ń gbà jáde lórí ẹ̀rọ yìí padà.',
  'core.policy.audioOutputBlocked': 'A ti dí yíyí ọ̀nà tí ohùn ń gbà jáde padà lọ́wọ́.',
  'core.policy.audioOutputPermissionDenied': 'A kò fún ọ láṣẹ láti lo ọ̀nà tí ohùn ń gbà jáde yìí.',
  'core.policy.audioOutputGone': 'Ọ̀nà tí ohùn ń gbà jáde yìí kò sí mọ́.',
  'core.policy.audioOutputFailed': 'A kò lè yí ọ̀nà tí ohùn ń gbà jáde padà.',
  'core.policy.audioOutputTimeout': 'Ọ̀nà tí ohùn ń gbà jáde kò dáhùn ní àkókò.',
  'core.media.video': 'Ẹrọ yii ko ṣe fídíò yii.',
  'core.media.screen': 'Iboju yii ko le fi fídíò yii hàn.',
  'core.media.sound': 'Ẹrọ yii ko ṣe ohun yii.',
  'core.media.output': 'Ìjáde ohun rẹ ko gba ohun yii.',
  'core.media.decodeFailed': 'Ṣeé fẹ - yipada si orisun titi tẹlẹ.',
  'core.media.allDecodeFailed': 'Kò ṣeé ṣe èyí níbí.',

  // DRM
  'core.drm.outputProtection': 'Ibadandun rẹ kii ṭẹ awọn iye iṣọ fun iyalẹnu yii.',
  'core.drm.licenseFailed': 'A kii le lo ipo fun iyalẹnu yii.',
  'core.drm.keySystemUnsupported': 'Ẹ̀rọ yìí kò lè ṣe àwọn fáìlì tí a dáàbò bò.',

  // State / dev
  'core.state.queueEmpty': 'Bayi ko si ohun nla ninu ila.',
  'core.state.notReady': 'Aṣẹdá kii ṣebi lọkọ bẹrẹ.',

  // A11y announcements
  'core.a11y.playing': 'Ṣeé {title}',
  'core.a11y.paused': 'Ọjòó',
  'core.a11y.stopped': 'Ọkọ',
  'core.a11y.seeking': 'Nilo {time}',
  'core.a11y.trackChange': 'Bayi ṣeé {title}',
  'core.a11y.error': 'Aṣiṣe kan ṣẹlẹ lakoko ṣeé',
  'core.a11y.muted': 'Ẹdidìde',
  'core.a11y.unmuted': 'Ohun ẹlọ jade',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Ṣeé jẹ iyẹn - iwe miiran ṣeé bayi.',
  'plugin.media-session.unsupported': 'Awọn asopọ ohun ẹlọ OS kii wa nidani ero ayẹ yii.',
  // Àwọn ìdí: ẹrọ àti iboju
  'core.reason.video_codec_missing': 'Ẹrọ yii ko le ṣe fídíò {codec}.',
  'core.reason.sound_codec_missing': 'Ẹrọ yii ko le ṣe ohun {codec}.',
  'core.reason.container_unsupported': 'Ẹrọ ìṣiṣẹ́ yii ko ṣí àwọn faili {source}.',
  'core.reason.video_profile_unsupported': 'Ẹrọ yii ko ṣe irú {codec} yii.',
  'core.reason.video_chroma_unsupported': 'Ẹrọ yii ko fi àlàyé àwọ̀ {source} hàn.',
  'core.reason.video_bit_depth_unsupported': 'Fídíò náà jẹ́ {source}-bit. Ẹrọ yii ṣe títí dé {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Ẹrọ yii ko ṣe ẹ̀dà HDR {source}.',
  'core.reason.video_size_unsupported': 'Àwòrán náà tóbi jù fún ẹrọ yii.',
  'core.reason.video_frame_rate_unsupported': 'Fídíò náà ní fírẹ́mù {source} ní ìṣẹ́jú-àáyá kọ̀ọ̀kan. Ẹrọ yii ṣe títí dé {device}.',
  'core.reason.video_level_unsupported': 'Fídíò náà wúwo jù fún ẹrọ yii.',
  'core.reason.video_bitrate_unsupported': 'Fídíò náà ní dátà tó pọ̀ jù tí ẹrọ yii lè kà.',
  'core.reason.video_interlaced_unsupported': 'Ẹrọ yii ko ṣe fídíò interlaced.',
  'core.reason.screen_no_hdr': 'Iboju yii ko fi HDR hàn.',
  'core.reason.screen_hdr_format_unsupported': 'Iboju yii ko fi {source} hàn.',
  'core.reason.sound_version_unsupported': 'Ẹrọ yii ko ṣe ẹ̀dà ohun {codec} yii.',
  'core.reason.sound_channels_unsupported': 'Ohun náà ní ikanni {source}. Ẹrọ yii ṣe títí dé {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Ẹrọ yii ko ṣe ohun {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Ẹrọ yii ko ṣe ohun {source}-bit.',
  'core.reason.output_passthrough_unsupported': 'Agbọrọsọ tàbí receiver rẹ ko gba ohun {source}.',
  'core.reason.output_channels_unsupported': 'Ìjáde ohun rẹ gba títí dé {device} ikanni.',
  'core.reason.output_sample_rate_unsupported': 'Ìjáde ohun rẹ ko gba {source} Hz.',
  'core.reason.video_property_unsupported': 'Ẹrọ yii ko ṣe fídíò yii ({property}).',
  'core.reason.screen_property_unsupported': 'Iboju yii ko le fi fídíò yii hàn ({property}).',
  'core.reason.sound_property_unsupported': 'Ẹrọ yii ko ṣe ohun yii ({property}).',
  'core.reason.output_property_unsupported': 'Ìjáde ohun rẹ ko gba ohun yii ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Ẹrọ ìṣiṣẹ́ yii ko ṣe {codec} nínú irú faili yii.',
  'core.reason.video_combination_unsupported': 'Ìwọ̀n yii àti iyara fírẹ́mù yii papọ̀ tóbi jù fún ẹrọ yii.',
  'core.reason.sound_combination_unsupported': 'Ẹrọ yii ko ṣe ohun yii ní ọ̀nà yii.',

  // Àwọn ìdí: a wọn lórí ẹrọ yii
  'core.reason.measured_decode_error': 'Ẹ̀dà yii dúró lórí ẹrọ yii.',
  'core.reason.measured_black_picture': 'Ẹ̀dà yii ko fi àwòrán hàn lórí ẹrọ yii.',
  'core.reason.measured_no_sound': 'Ẹ̀dà yii ko fún ní ohùn lórí ẹrọ yii.',

  // Àwọn ìdí: nísinsìnyí
  'core.reason.device_hot': 'Ẹrọ gbóná jù fún dídára yii.',
  'core.reason.device_busy': 'Ẹrọ ní iṣẹ́ púpọ̀ jù fún dídára yii.',
  'core.reason.power_saving': 'Fífi agbára pamọ́ wà lórí.',
  'core.reason.low_memory': 'Ẹrọ ní ìrántí díẹ̀.',
  'core.reason.decoders_in_use': 'Ìṣàfilọ́lẹ̀ mìíràn ń ṣe fídíò.',
  'core.reason.screen_hdcp_missing': 'Okùn tàbí iboju ko gba fídíò tí a dáàbò bò.',
  'core.reason.turned_off_by_user': 'Èyí ti wà ní pípa nínú ètò.',
  'core.reason.output_in_use': 'Ohun èlò míràn ń lo ìjáde ohun.',
  'core.reason.line_too_slow': 'Ìsopọ̀ rẹ lọ́ra jù fún ẹ̀dà yii.',

  // Àwọn ìdí: ohun tí ó ti ṣeé ṣe
  'core.reason.system_says_smooth': 'Ó ń ṣiṣẹ́ dáadáa.',
  'core.reason.system_says_yes': 'A lè ṣí i.',
  'core.reason.system_says_rough': 'Ó ń ṣiṣẹ́, ṣùgbọ́n ó lè dúró díẹ̀díẹ̀.',
  'core.reason.no_decoder_chip': 'Ó ń ṣiṣẹ́ láìsí chip fídíò, nítorí náà ó lè dúró díẹ̀díẹ̀.',
  'core.reason.measured_smooth': 'Ó ti ṣiṣẹ́ dáadáa lórí ẹrọ yii tẹ́lẹ̀.',
  'core.reason.measured_dropped_frames': 'Ó ti dúró díẹ̀díẹ̀ lórí ẹrọ yii tẹ́lẹ̀.',
  'core.reason.screen_shows_range': 'Iboju náà fi bí ó ṣe rí hàn.',
  'core.reason.screen_shows_base_range': 'Iboju náà fi fídíò HDR yii hàn láìsí dátà àfikún.',
  'core.reason.screen_range_mapped': 'A fi HDR hàn bí àwọ̀ déédé.',
  'core.reason.output_plays': 'Ohun náà ń ṣiṣẹ́.',
  'core.reason.output_passthrough': 'Ohun náà lọ sí receiver rẹ láìyí padà.',
  'core.reason.output_bit_perfect': 'A kò yí ohun náà padà rárá.',
  'core.reason.output_resampled': 'A yí ohun náà padà sí iyara àpẹẹrẹ míràn.',
  'core.reason.output_downmixed': 'Ohun surround ń ṣiṣẹ́ pẹ̀lú ikanni díẹ̀.',
  'core.reason.line_fits': 'Ìsopọ̀ rẹ yára tó.',

  // Àwọn ìdí: a kò mọ̀
  'core.reason.system_no_answer': 'Ẹrọ kò dáhùn. A óò gbìyànjú.',
  'core.reason.system_unreliable': 'A kò lè gbẹ́kẹ̀lé ìdáhùn ẹrọ. A óò gbìyànjú.',
  'core.reason.source_value_missing': 'Ìwífún kan nípa faili yii kò sí. A óò gbìyànjú.',
  'core.reason.line_not_measured': 'A kò tíì wọ̀n ìsopọ̀ náà.',

  // Àwọn ìdí: server àti faili
  'core.reason.network_unreachable': 'A kò lè dé server náà.',
  'core.reason.source_missing': 'Faili yii kò sí lórí server nísinsìnyí.',
  'core.reason.source_corrupt': 'Faili yii ti bàjẹ́.',
  'core.reason.source_protected': 'A dáàbò bo faili yii lọ́wọ́ dídàkọ.',
  'core.reason.access_denied': 'Ìwọ kò ní ìwọlé sí eléyìí.',
  'core.reason.server_error': 'Sáfà ní ìṣòro.',
  'core.reason.server_busy': 'Server ń ṣiṣẹ́ pẹ̀lú àwọn olùwò míràn.',
  'core.reason.server_cannot_make': 'Server yii kò lè ṣe ẹ̀dà míràn.',
  'core.reason.offer_stale': 'Faili náà ti yí padà.',
  'core.reason.stopped_by_user': 'Dúró.',
  'core.reason.engine_failed': 'Ẹ̀rọ amúṣeré kò lè bẹ̀rẹ̀.',
  'core.reason.unexplained_error': 'Kò ṣeé ṣe èyí níbí.',
  'core.reason.nothing_left': 'Kò sí ẹ̀dà kankan ti eléyìí tí ó ń ṣiṣẹ́ níbí: {reason}.',
};

export default yoTranslations;
