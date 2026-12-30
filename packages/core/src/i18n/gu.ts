// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Gujarati core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'gu',
 *   translations: {
 *     ...defaultTranslations,
 *     gu: guTranslations,
 *   },
 * });
 */
export const guTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'ઇન્ટરનેટ જોડાણ નથી.',
  'core.network.timeout': 'સર્વર જવાબ આપવામાં ઘણો સમય લે છે.',
  'core.network.serverError': 'સર્વર પાસે મુશ્કેલીઓ છે. એક ક્ષણમાં ફરીથી પ્રયાસ કરો.',
  'core.network.notFound': 'તે સામગ્રી શોધી શકાઈ નહીં.',
  'core.network.rateLimited': 'ઘણી બધી વિનંતીઓ. કૃપया ધીમું કરો.',

  // Auth
  'core.auth.unauthenticated': 'ફરી સાઇન ઇન કરો.',
  'core.auth.forbidden': 'તમારા ખાતાને આ સામગ્રીતક પ્રવેશ નથી.',
  'core.auth.refreshFailed': 'તમારા સેશનને તાજું કરી શકાયું નથી. ફરીથી સાઇન ઇન કરો.',

  // Browser policy
  'core.policy.autoplayBlocked': 'ચાલુ કરવાનું શરૂ કરવા માટે ક્યાંય સ્પર્શ કરો અથવા ક્લિક કરો.',
  'core.policy.userGestureRequired': 'સાઉન્ડ સક્ષમ કરવા માટે સ્પર્શ કરો.',
  'core.policy.pipDenied': 'આ સંદર્ભમાં ચિત્રમાં ચિત્ર સુયોજિત નથી.',
  'core.policy.fullscreenDenied': 'આ સંદર્ભમાં સંપૂર્ણ સ્ક્રીન સુયોજિત નથી.',
  'core.policy.wakeLockDenied': 'પ્લેબેક દરમિયાન સ્ક્રીન ડુંગર થઈ શકે છે.',

  // Media
  'core.media.unsupported': 'આ ઉપકરણ આ ફોર્મેટ ચલાવી શકતું નથી.',

  'core.player.problem': 'પ્લેયરમાં સમસ્યા છે.',
  'core.subtitles.unavailable': 'સબટાઇટલ ઉપલબ્ધ નથી.',
  'core.cast.stopped': 'કાસ્ટ બંધ થઈ ગયું છે.',
  'core.cast.unavailable': 'કાસ્ટ કરી શકાતું નથી.',
  'core.cast.requestFailed': 'કાસ્ટ ઉપકરણ આ વિનંતી પૂરી કરી શકતું નથી.',
  'core.lyrics.unavailable': 'ગીતના શબ્દો ઉપલબ્ધ નથી.',
  'core.policy.outputPickUnavailable': 'આ ઉપકરણ પર સાઉન્ડ આઉટપુટ બદલી શકાતું નથી.',
  'core.policy.audioOutputBlocked': 'સાઉન્ડ આઉટપુટ બદલવાનું રોકવામાં આવ્યું.',
  'core.policy.audioOutputPermissionDenied': 'આ સાઉન્ડ આઉટપુટ વાપરવાની મંજૂરી મળી નથી.',
  'core.policy.audioOutputGone': 'આ સાઉન્ડ આઉટપુટ હવે ઉપલબ્ધ નથી.',
  'core.policy.audioOutputFailed': 'સાઉન્ડ આઉટપુટ બદલી શકાયું નથી.',
  'core.policy.audioOutputTimeout': 'સાઉન્ડ આઉટપુટે સમયસર જવાબ આપ્યો નથી.',
  'core.media.video': 'આ ઉપકરણ આ વિડિયો ચલાવતું નથી.',
  'core.media.screen': 'આ સ્ક્રીન આ વિડિયો બતાવી શકતી નથી.',
  'core.media.sound': 'આ ઉપકરણ આ સાઉન્ડ ચલાવતું નથી.',
  'core.media.output': 'તમારું સાઉન્ડ આઉટપુટ આ સાઉન્ડ સ્વીકારતું નથી.',
  'core.media.decodeFailed': 'ચાલુ નિષ્ફળ — આગળના ઉપલબ્ધ સ્રોતમાં સ્વિચ કરી રહ્યા છીએ.',
  'core.media.allDecodeFailed': 'આ અહીં ચલાવી શકાતું નથી.',

  // DRM
  'core.drm.outputProtection': 'તમારો ડિસ્પ્લે આ સામગ્રી માટે સુરક્ષા આવશ્યકતાઓ પૂર્ણ કરતો નથી.',
  'core.drm.licenseFailed': 'આ સામગ્રી માટે લાઇસેન્સ મેળવી શકાયું નથી.',
  'core.drm.keySystemUnsupported': 'આ ઉપકરણ સુરક્ષિત ફાઇલો ચલાવી શકતું નથી.',

  // State / dev
  'core.state.queueEmpty': 'કતારમાં કશું નથી.',
  'core.state.notReady': 'પ્લેયર હજી તૈયાર નથી.',

  // A11y announcements
  'core.a11y.playing': '{title} ચાલુ કર્યું',
  'core.a11y.paused': 'વિરામ આપ્યું',
  'core.a11y.stopped': 'બંધ',
  'core.a11y.seeking': '{time} માટે શોધી રહ્યા છીએ',
  'core.a11y.trackChange': 'હવે {title} ચાલુ છે',
  'core.a11y.error': 'ચાલુ કરવા દરમિયાન ભૂલ આવી',
  'core.a11y.muted': 'મીટ થયેલ',
  'core.a11y.unmuted': 'સાઉન્ડ ચાલુ',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'ચાલુ વિરામ આપ્યું — અન્ય ટેબ હવે ચાલુ છે.',
  'plugin.media-session.unsupported': 'OS મીડિયા નિયંત્રણો આ બ્રાઉઝરમાં ઉપલબ્ધ નથી.',

  // કારણો: ઉપકરણ અને સ્ક્રીન
  'core.reason.video_codec_missing': 'આ ઉપકરણ {codec} વિડિયો ચલાવી શકતું નથી.',
  'core.reason.sound_codec_missing': 'આ ઉપકરણ {codec} સાઉન્ડ ચલાવી શકતું નથી.',
  'core.reason.container_unsupported': 'આ પ્લેયર {source} ફાઇલો ખોલતું નથી.',
  'core.reason.video_profile_unsupported': 'આ ઉપકરણ આ પ્રકારનો {codec} ચલાવતું નથી.',
  'core.reason.video_chroma_unsupported': 'આ ઉપકરણ {source} રંગની વિગતો બતાવતું નથી.',
  'core.reason.video_bit_depth_unsupported': 'વિડિયો {source}-બિટનો છે. આ ઉપકરણ {device}-બિટ સુધીનો ચલાવે છે.',
  'core.reason.video_hdr_format_unsupported': 'આ ઉપકરણ HDR વર્ઝન {source} ચલાવતું નથી.',
  'core.reason.video_size_unsupported': 'ચિત્ર આ ઉપકરણ માટે ઘણું મોટું છે.',
  'core.reason.video_frame_rate_unsupported': 'વિડિયોમાં પ્રતિ સેકન્ડ {source} ફ્રેમ છે. આ ઉપકરણ {device} સુધી ચલાવે છે.',
  'core.reason.video_level_unsupported': 'વિડિયો આ ઉપકરણ માટે ઘણો ભારે છે.',
  'core.reason.video_bitrate_unsupported': 'વિડિયોમાં આ ઉપકરણ વાંચી શકે તેના કરતાં વધુ ડેટા છે.',
  'core.reason.video_interlaced_unsupported': 'આ ઉપકરણ ઇન્ટરલેસ્ડ વિડિયો ચલાવતું નથી.',
  'core.reason.screen_no_hdr': 'આ સ્ક્રીન HDR બતાવતી નથી.',
  'core.reason.screen_hdr_format_unsupported': 'આ સ્ક્રીન {source} બતાવતી નથી.',
  'core.reason.sound_version_unsupported': 'આ ઉપકરણ {codec} સાઉન્ડનું આ વર્ઝન ચલાવતું નથી.',
  'core.reason.sound_channels_unsupported': 'સાઉન્ડમાં {source} ચેનલ છે. આ ઉપકરણ {device} સુધી ચલાવે છે.',
  'core.reason.sound_sample_rate_unsupported': 'આ ઉપકરણ {source} Hz સાઉન્ડ ચલાવતું નથી.',
  'core.reason.sound_bit_depth_unsupported': 'આ ઉપકરણ {source}-બિટ સાઉન્ડ ચલાવતું નથી.',
  'core.reason.output_passthrough_unsupported': 'તમારું સ્પીકર અથવા રિસીવર {source} સાઉન્ડ સ્વીકારતું નથી.',
  'core.reason.output_channels_unsupported': 'તમારું સાઉન્ડ આઉટપુટ {device} ચેનલ સુધી સ્વીકારે છે.',
  'core.reason.output_sample_rate_unsupported': 'તમારું સાઉન્ડ આઉટપુટ {source} Hz સ્વીકારતું નથી.',
  'core.reason.video_property_unsupported': 'આ ઉપકરણ આ વિડિયો ચલાવતું નથી ({property}).',
  'core.reason.screen_property_unsupported': 'આ સ્ક્રીન આ વિડિયો બતાવી શકતી નથી ({property}).',
  'core.reason.sound_property_unsupported': 'આ ઉપકરણ આ સાઉન્ડ ચલાવતું નથી ({property}).',
  'core.reason.output_property_unsupported': 'તમારું સાઉન્ડ આઉટપુટ આ સાઉન્ડ સ્વીકારતું નથી ({property}).',
  'core.reason.container_codec_pair_unsupported': 'આ પ્લેયર આ પ્રકારની ફાઇલમાં {codec} ચલાવતું નથી.',
  'core.reason.video_combination_unsupported': 'આ કદ અને આ ફ્રેમ રેટ એકસાથે આ ઉપકરણ માટે ઘણાં વધુ છે.',
  'core.reason.sound_combination_unsupported': 'આ ઉપકરણ આ સાઉન્ડ આ સ્વરૂપમાં ચલાવતું નથી.',

  // કારણો: આ ઉપકરણ પર માપેલું
  'core.reason.measured_decode_error': 'આ વર્ઝન આ ઉપકરણ પર બંધ થઈ ગયું.',
  'core.reason.measured_black_picture': 'આ વર્ઝને આ ઉપકરણ પર કોઈ ચિત્ર બતાવ્યું નહીં.',
  'core.reason.measured_no_sound': 'આ વર્ઝને આ ઉપકરણ પર કોઈ સાઉન્ડ આપ્યો નહીં.',

  // કારણો: અત્યારે
  'core.reason.device_hot': 'આ ગુણવત્તા માટે ઉપકરણ ઘણું ગરમ છે.',
  'core.reason.device_busy': 'આ ગુણવત્તા માટે ઉપકરણ ઘણું વ્યસ્ત છે.',
  'core.reason.power_saving': 'પાવર સેવિંગ ચાલુ છે.',
  'core.reason.low_memory': 'ઉપકરણમાં મેમરી ઓછી છે.',
  'core.reason.decoders_in_use': 'બીજી ઍપ વિડિયો ચલાવી રહી છે.',
  'core.reason.screen_hdcp_missing': 'કેબલ કે સ્ક્રીન સુરક્ષિત વિડિયોને મંજૂરી આપતાં નથી.',
  'core.reason.turned_off_by_user': 'સેટિંગ્સમાં આ બંધ છે.',
  'core.reason.output_in_use': 'બીજી એપ સાઉન્ડ આઉટપુટનો ઉપયોગ કરી રહી છે.',
  'core.reason.line_too_slow': 'આ વર્ઝન માટે તમારું કનેક્શન ઘણું ધીમું છે.',

  // કારણો: શું કામ કરી શકે
  'core.reason.system_says_smooth': 'સારી રીતે ચાલે છે.',
  'core.reason.system_says_yes': 'ખોલી શકાય છે.',
  'core.reason.system_says_rough': 'ચાલે છે, પણ અટકી શકે છે.',
  'core.reason.no_decoder_chip': 'વિડિયો ચિપ વગર ચાલે છે, તેથી અટકી શકે છે.',
  'core.reason.measured_smooth': 'આ ઉપકરણ પર અગાઉ સારી રીતે ચાલ્યું હતું.',
  'core.reason.measured_dropped_frames': 'આ ઉપકરણ પર અગાઉ અટક્યું હતું.',
  'core.reason.screen_shows_range': 'સ્ક્રીન તેને જેમ છે તેમ બતાવે છે.',
  'core.reason.screen_shows_base_range': 'સ્ક્રીન આ HDR વિડિયો વધારાના ડેટા વિના બતાવે છે.',
  'core.reason.screen_range_mapped': 'HDR સામાન્ય રંગ તરીકે બતાવવામાં આવે છે.',
  'core.reason.output_plays': 'સાઉન્ડ ચાલે છે.',
  'core.reason.output_passthrough': 'સાઉન્ડ બદલાયા વિના તમારા રિસીવર પર જાય છે.',
  'core.reason.output_bit_perfect': 'સાઉન્ડ બિલકુલ બદલાતો નથી.',
  'core.reason.output_resampled': 'સાઉન્ડ બીજા સેમ્પલ રેટમાં બદલવામાં આવે છે.',
  'core.reason.output_downmixed': 'સરાઉન્ડ ઓછી ચેનલો સાથે ચાલે છે.',
  'core.reason.line_fits': 'તમારું કનેક્શન પૂરતું ઝડપી છે.',

  // કારણો: અજાણ્યું
  'core.reason.system_no_answer': 'ઉપકરણે જવાબ આપ્યો નહીં. અમે પ્રયાસ કરીએ છીએ.',
  'core.reason.system_unreliable': 'ઉપકરણના જવાબ પર ભરોસો કરી શકાતો નથી. અમે પ્રયાસ કરીએ છીએ.',
  'core.reason.source_value_missing': 'આ ફાઇલ વિશેની એક માહિતી ગુમ છે. અમે પ્રયાસ કરીએ છીએ.',
  'core.reason.line_not_measured': 'કનેક્શન હજી માપવામાં આવ્યું નથી.',

  // કારણો: સર્વર અને ફાઇલ
  'core.reason.network_unreachable': 'સર્વર સુધી પહોંચી શકાતું નથી.',
  'core.reason.source_missing': 'આ ફાઇલ અત્યારે સર્વર પર નથી.',
  'core.reason.source_corrupt': 'આ ફાઇલ દૂષિત છે.',
  'core.reason.source_protected': 'આ ફાઇલ નકલ સામે સુરક્ષિત છે.',
  'core.reason.access_denied': 'તમારી પાસે આની પહોંચ નથી.',
  'core.reason.server_error': 'સર્વરમાં સમસ્યા છે.',
  'core.reason.server_busy': 'સર્વર બીજા દર્શકો સાથે વ્યસ્ત છે.',
  'core.reason.server_cannot_make': 'આ સર્વર બીજું વર્ઝન બનાવી શકતું નથી.',
  'core.reason.offer_stale': 'ફાઇલ બદલાઈ ગઈ છે.',
  'core.reason.stopped_by_user': 'બંધ કરાયું.',
  'core.reason.engine_failed': 'પ્લેયર શરૂ થઈ શકતું નથી.',
  'core.reason.unexplained_error': 'આ અહીં ચલાવી શકાતું નથી.',
  'core.reason.nothing_left': 'અહીં આનું કોઈ વર્ઝન ચાલતું નથી: {reason}.',
};

export default guTranslations;
