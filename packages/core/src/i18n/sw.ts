// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Swahili core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'sw',
 *   translations: {
 *     ...defaultTranslations,
 *     sw: swTranslations,
 *   },
 * });
 */
export const swTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Hakuna muunganisho wa intaneti.',
  'core.network.timeout': 'Seva inachukua muda mrefu sana kujibu.',
  'core.network.serverError': 'Seva ina matatizo. Jaribu tena baada ya dakika.',
  'core.network.notFound': 'Hicho msimu hakuweza kupatikana.',
  'core.network.rateLimited': 'Maombi mengi sana. Tafadhali polepole.',

  // Auth
  'core.auth.unauthenticated': 'Ingia tena.',
  'core.auth.forbidden': 'Akaunti yako haina ufahamu wa msimu huu.',
  'core.auth.refreshFailed': 'Haiwezi kufanya kazi jipya kwa akaunti yako. Ingia tena.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Gusa au bonyeza mahali popote ili kuanza kucheza.',
  'core.policy.userGestureRequired': 'Gusa ili kukamatia sauti.',
  'core.policy.pipDenied': 'Picha ndani ya picha haijaidhiniywa katika muktadha huu.',
  'core.policy.fullscreenDenied': 'Skrini kamili haijaidhiniywa katika muktadha huu.',
  'core.policy.wakeLockDenied': 'Skrini inaweza kuwa na giza wakati wa kucheza.',

  // Media
  'core.media.unsupported': 'Kifaa hiki hakiwezi kucheza umbizo hili.',

  'core.player.problem': 'Kichezaji kina tatizo.',
  'core.subtitles.unavailable': 'Manukuu hayapatikani.',
  'core.cast.stopped': 'Utumaji umesimama.',
  'core.cast.unavailable': 'Kutuma kwa kifaa kingine hakupatikani.',
  'core.cast.requestFailed': 'Kifaa kinachopokea hakiwezi kukamilisha ombi hili.',
  'core.lyrics.unavailable': 'Maneno ya wimbo hayapatikani.',
  'core.policy.outputPickUnavailable': 'Toleo la sauti haliwezi kubadilishwa kwenye kifaa hiki.',
  'core.policy.audioOutputBlocked': 'Kubadilisha kifaa cha kutoa sauti kumezuiwa.',
  'core.policy.audioOutputPermissionDenied': 'Ruhusa ya kutumia kifaa hiki cha kutoa sauti imekataliwa.',
  'core.policy.audioOutputGone': 'Kifaa hiki cha kutoa sauti hakipatikani tena.',
  'core.policy.audioOutputFailed': 'Imeshindikana kubadilisha kifaa cha kutoa sauti.',
  'core.policy.audioOutputTimeout': 'Kifaa cha kutoa sauti hakikujibu kwa wakati.',
  'core.media.video': 'Kifaa hiki hakicheza video hii.',
  'core.media.screen': 'Skrini hii haiwezi kuonyesha video hii.',
  'core.media.sound': 'Kifaa hiki hakicheza sauti hii.',
  'core.media.output': 'Kutoa sauti kwako hakukubali sauti hii.',
  'core.media.decodeFailed': 'Kucheza kumefeli — kubanisha chanzo kinachofuata.',
  'core.media.allDecodeFailed': 'Hiki hakiwezi kuchezwa hapa.',

  // DRM
  'core.drm.outputProtection': 'Onyesho lako halikidhi mahitaji ya ulinzi wa msimu huu.',
  'core.drm.licenseFailed': 'Haiwezi kupata leseni kwa msimu huu.',
  'core.drm.keySystemUnsupported': 'Kifaa hiki hakiwezi kucheza faili zilizolindwa.',

  // State / dev
  'core.state.queueEmpty': 'Hakuna kitu katika foleni.',
  'core.state.notReady': 'Mchezaji bado hajako tayari.',

  // A11y announcements
  'core.a11y.playing': 'Inacheza {title}',
  'core.a11y.paused': 'Imesimamishwa',
  'core.a11y.stopped': 'Imekamatia',
  'core.a11y.seeking': 'Inatafuta {time}',
  'core.a11y.trackChange': 'Sasa inacheza {title}',
  'core.a11y.error': 'Hitilafu ilitokea wakati wa kucheza',
  'core.a11y.muted': 'Sifiri',
  'core.a11y.unmuted': 'Sauti kwenye',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Kucheza kumesimamishwa — kichupo kingine sasa kinacheza.',
  'plugin.media-session.unsupported': 'Vidhibiti vya vyombo vya habari vya OS havielewi katika kivinjari hiki.',

  // Sababu: kifaa na skrini
  'core.reason.video_codec_missing': 'Kifaa hiki hakiwezi kucheza video ya {codec}.',
  'core.reason.sound_codec_missing': 'Kifaa hiki hakiwezi kucheza sauti ya {codec}.',
  'core.reason.container_unsupported': 'Kicheza hiki hakifungui faili za {source}.',
  'core.reason.video_profile_unsupported': 'Kifaa hiki hakicheza aina hii ya {codec}.',
  'core.reason.video_chroma_unsupported': 'Kifaa hiki hakionyeshi maelezo ya rangi ya {source}.',
  'core.reason.video_bit_depth_unsupported': 'Video ina biti {source}. Kifaa hiki kinacheza hadi biti {device}.',
  'core.reason.video_hdr_format_unsupported': 'Kifaa hiki hakicheza toleo la HDR {source}.',
  'core.reason.video_size_unsupported': 'Picha ni kubwa mno kwa kifaa hiki.',
  'core.reason.video_frame_rate_unsupported': 'Video ina fremu {source} kwa sekunde. Kifaa hiki kinacheza hadi {device}.',
  'core.reason.video_level_unsupported': 'Video ni nzito mno kwa kifaa hiki.',
  'core.reason.video_bitrate_unsupported': 'Video ina data nyingi kuliko kifaa hiki kinavyoweza kusoma.',
  'core.reason.video_interlaced_unsupported': 'Kifaa hiki hakicheza video ya interlaced.',
  'core.reason.screen_no_hdr': 'Skrini hii haionyeshi HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Skrini hii haionyeshi {source}.',
  'core.reason.sound_version_unsupported': 'Kifaa hiki hakicheza toleo hili la sauti ya {codec}.',
  'core.reason.sound_channels_unsupported': 'Sauti ina chaneli {source}. Kifaa hiki kinacheza hadi {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Kifaa hiki hakicheza sauti ya {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Kifaa hiki hakicheza sauti ya biti {source}.',
  'core.reason.output_passthrough_unsupported': 'Spika au kipokezi chako hakikubali sauti ya {source}.',
  'core.reason.output_channels_unsupported': 'Kutoa sauti kwako kunakubali hadi chaneli {device}.',
  'core.reason.output_sample_rate_unsupported': 'Kutoa sauti kwako hakukubali {source} Hz.',
  'core.reason.video_property_unsupported': 'Kifaa hiki hakicheza video hii ({property}).',
  'core.reason.screen_property_unsupported': 'Skrini hii haiwezi kuonyesha video hii ({property}).',
  'core.reason.sound_property_unsupported': 'Kifaa hiki hakicheza sauti hii ({property}).',
  'core.reason.output_property_unsupported': 'Kutoa sauti kwako hakukubali sauti hii ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Kicheza hiki hakicheza {codec} katika aina hii ya faili.',
  'core.reason.video_combination_unsupported': 'Ukubwa huu na kasi hii ya fremu pamoja ni mengi mno kwa kifaa hiki.',
  'core.reason.sound_combination_unsupported': 'Kifaa hiki hakicheza sauti hii katika umbo hili.',

  // Sababu: imepimwa kwenye kifaa hiki
  'core.reason.measured_decode_error': 'Toleo hili lilisimama kwenye kifaa hiki.',
  'core.reason.measured_black_picture': 'Toleo hili halikuonyesha picha kwenye kifaa hiki.',
  'core.reason.measured_no_sound': 'Toleo hili halikutoa sauti kwenye kifaa hiki.',

  // Sababu: sasa hivi
  'core.reason.device_hot': 'Kifaa ni moto mno kwa ubora huu.',
  'core.reason.device_busy': 'Kifaa kina shughuli nyingi mno kwa ubora huu.',
  'core.reason.power_saving': 'Hali ya kuokoa nguvu imewashwa.',
  'core.reason.low_memory': 'Kifaa kina kumbukumbu ndogo.',
  'core.reason.decoders_in_use': 'Programu nyingine inacheza video.',
  'core.reason.screen_hdcp_missing': 'Kebo au skrini hairuhusu video iliyolindwa.',
  'core.reason.turned_off_by_user': 'Chaguo hili limezimwa kwenye mipangilio.',
  'core.reason.output_in_use': 'Programu nyingine inatumia kutoa sauti.',
  'core.reason.line_too_slow': 'Muunganisho wako ni mdogo mno kwa toleo hili.',

  // Sababu: vinavyofanya kazi tayari
  'core.reason.system_says_smooth': 'Inacheza vizuri.',
  'core.reason.system_says_yes': 'Inaweza kufunguliwa.',
  'core.reason.system_says_rough': 'Inacheza, lakini inaweza kugugumia.',
  'core.reason.no_decoder_chip': 'Inacheza bila chipu ya video, kwa hiyo inaweza kugugumia.',
  'core.reason.measured_smooth': 'Ilicheza vizuri kwenye kifaa hiki awali.',
  'core.reason.measured_dropped_frames': 'Iligugumia kwenye kifaa hiki awali.',
  'core.reason.screen_shows_range': 'Skrini inaonyesha kama ilivyo.',
  'core.reason.screen_shows_base_range': 'Skrini inaonyesha video hii ya HDR bila data ya ziada.',
  'core.reason.screen_range_mapped': 'HDR inaonyeshwa kama rangi ya kawaida.',
  'core.reason.output_plays': 'Sauti inacheza.',
  'core.reason.output_passthrough': 'Sauti inakwenda kwa kipokezi chako bila kubadilishwa.',
  'core.reason.output_bit_perfect': 'Sauti haibadilishwi kabisa.',
  'core.reason.output_resampled': 'Sauti inabadilishwa kuwa kasi nyingine ya sampuli.',
  'core.reason.output_downmixed': 'Surround inacheza kwa chaneli chache.',
  'core.reason.line_fits': 'Muunganisho wako ni wa kasi ya kutosha.',

  // Sababu: haijulikani
  'core.reason.system_no_answer': 'Kifaa hakikujibu. Tunajaribu.',
  'core.reason.system_unreliable': 'Jibu la kifaa haliaminiki. Tunajaribu.',
  'core.reason.source_value_missing': 'Taarifa kuhusu faili hii haipo. Tunajaribu.',
  'core.reason.line_not_measured': 'Muunganisho bado haujapimwa.',

  // Sababu: seva na faili
  'core.reason.network_unreachable': 'Seva haipatikani.',
  'core.reason.source_missing': 'Faili hii haipo kwenye seva sasa.',
  'core.reason.source_corrupt': 'Faili hii imeharibika.',
  'core.reason.source_protected': 'Faili hii inalindwa dhidi ya kunakili.',
  'core.reason.access_denied': 'Huna ruhusa ya kufikia hili.',
  'core.reason.server_error': 'Seva ina tatizo.',
  'core.reason.server_busy': 'Seva ina shughuli nyingi na watazamaji wengine.',
  'core.reason.server_cannot_make': 'Seva hii haiwezi kutengeneza toleo lingine.',
  'core.reason.offer_stale': 'Faili imebadilika.',
  'core.reason.stopped_by_user': 'Imesimamishwa.',
  'core.reason.engine_failed': 'Kichezaji hakiwezi kuanza.',
  'core.reason.unexplained_error': 'Hiki hakiwezi kuchezwa hapa.',
  'core.reason.nothing_left': 'Hakuna toleo la hii linalocheza hapa: {reason}.',
};

export default swTranslations;
