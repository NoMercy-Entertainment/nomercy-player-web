// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Sinhala core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'si',
 *   translations: {
 *     ...defaultTranslations,
 *     si: siTranslations,
 *   },
 * });
 */
export const siTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'අන්තර්ජාල සම්බන්ධතා නැත.',
  'core.network.timeout': 'සේවාදායකය ප්‍රතිචාර දැක්වීමට වැඩි කාලයක් ගනී.',
  'core.network.serverError': 'සර්වරයට ගැටළු ඇත. මොහොතකින් නැවත උත්සාහ කරන්න.',
  'core.network.notFound': 'එම සামගිය සොයාගත නොහැක.',
  'core.network.rateLimited': 'ඉතා ගණනක් ඉල්ලීම්. කරුණාකර මන්දගාමී කරන්න.',

  // Auth
  'core.auth.unauthenticated': 'නැවත පුරනය වන්න.',
  'core.auth.forbidden': 'ඔබේ ගිණුමට මෙම සामගිය වෙත ප්‍රවේශ අයිතියක් නැත.',
  'core.auth.refreshFailed': 'ඔබේ සැසිය නැවුම් කිරීමට නොහැකි විය. නැවත පිවිසෙන්න.',

  // Browser policy
  'core.policy.autoplayBlocked': 'ධාවනය ආරම්භ කිරීමට කොතැනක් ස්පර්ශ එකතු නැතහොත් ක්ලික් කරන්න.',
  'core.policy.userGestureRequired': 'ශබ්දය සක්‍රිය කිරීමට ස්පර්ශ කරන්න.',
  'core.policy.pipDenied': 'මෙම සන්දර්භයේ පින් පින්-සඳහා පින්තුර අයිතිවාසිකම් නැත.',
  'core.policy.fullscreenDenied': 'මෙම සන්දර්භයේ සම්පූර්ණ තිරය අයිතිවාසිකම් නැත.',
  'core.policy.wakeLockDenied': 'ධාවනය අතරතුර තිරය අඳුරු වීමට ඉඩ දිය හැකිය.',

  // Media
  'core.media.unsupported': 'මෙම උපාංගයට මෙම ආකෘතිය ධාවනය කළ නොහැක.',

  'core.player.problem': 'ධාවකයේ ගැටලුවක් ඇත.',
  'core.subtitles.unavailable': 'උපසිරැසි ලබා ගත නොහැක.',
  'core.cast.stopped': 'විකාශය නතර වී ඇත.',
  'core.cast.unavailable': 'වෙනත් උපාංගයකට විකාශය කළ නොහැක.',
  'core.cast.requestFailed': 'ලබාගන්නා උපාංගයට මෙම ඉල්ලීම සම්පූර්ණ කළ නොහැක.',
  'core.lyrics.unavailable': 'ගීත පද ලබා ගත නොහැක.',
  'core.policy.outputPickUnavailable': 'මෙම උපාංගයේ ශබ්ද ප්‍රතිදානය වෙනස් කළ නොහැක.',
  'core.policy.audioOutputBlocked': 'ශ්‍රව්‍ය ප්‍රතිදානය වෙනස් කිරීම අවහිර කර ඇත.',
  'core.policy.audioOutputPermissionDenied': 'මෙම ශ්‍රව්‍ය ප්‍රතිදානය භාවිතයට අවසර නොලැබුණි.',
  'core.policy.audioOutputGone': 'මෙම ශ්‍රව්‍ය ප්‍රතිදානය තවදුරටත් ලබා ගත නොහැක.',
  'core.policy.audioOutputFailed': 'ශ්‍රව්‍ය ප්‍රතිදානය වෙනස් කළ නොහැකි විය.',
  'core.policy.audioOutputTimeout': 'ශ්‍රව්‍ය ප්‍රතිදානය නියමිත වේලාවට ප්‍රතිචාර දැක්වූයේ නැත.',
  'core.media.video': 'මෙම උපාංගය මෙම වීඩියෝව වාදනය නොකරයි.',
  'core.media.screen': 'මෙම තිරයට මෙම වීඩියෝව පෙන්විය නොහැක.',
  'core.media.sound': 'මෙම උපාංගය මෙම ශබ්දය වාදනය නොකරයි.',
  'core.media.output': 'ඔබේ ශබ්ද ප්‍රතිදානය මෙම ශබ්දය පිළිගන්නේ නැත.',
  'core.media.decodeFailed': 'ධාවනය අසාර්ථක - ඉදිරියෙන් ඇති ප්‍රවේශ්‍ය මූලාධාරයට මාරු කිරීම.',
  'core.media.allDecodeFailed': 'මෙය මෙහි ධාවනය කළ නොහැක.',

  // DRM
  'core.drm.outputProtection': 'ඔබේ ප්‍රදර්ශනය මෙම සामගිය සඳහා ආරක්ෂණ අවශ්‍යතා සපුරාලන්නේ නැත.',
  'core.drm.licenseFailed': 'මෙම සामගිය සඳහා බලපත්‍රය ලබාගත නොහැකි විය.',
  'core.drm.keySystemUnsupported': 'මෙම උපාංගයට ආරක්ෂිත ගොනු ධාවනය කළ නොහැක.',

  // State / dev
  'core.state.queueEmpty': 'පෙළට කිසිවක් නොමැත.',
  'core.state.notReady': 'ක්‍රීඩකය තවම සූදානම් නොවී ඇත.',

  // A11y announcements
  'core.a11y.playing': '{title} ධාවනය වේ',
  'core.a11y.paused': 'විරතිකර',
  'core.a11y.stopped': 'නතර කිරි',
  'core.a11y.seeking': '{time} කරා සෙවීම',
  'core.a11y.trackChange': 'දැන් {title} ධාවනය වේ',
  'core.a11y.error': 'ධාවනය අතරතුර දෝෂයක් සිදුවිය',
  'core.a11y.muted': 'නිහඩ',
  'core.a11y.unmuted': 'ශබ්දය සක්‍රිය',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'ධාවනය විරතිකර - වෙනත් ටැබය දැන් ධාවනය වේ.',
  'plugin.media-session.unsupported': 'OS මාධ්‍ය පාලනයන් මෙම බ්‍රවුසරයේ ලබා ගත නොහැකිය.',

  // හේතු: උපාංගය සහ තිරය
  'core.reason.video_codec_missing': 'මෙම උපාංගයට {codec} වීඩියෝ වාදනය කළ නොහැක.',
  'core.reason.sound_codec_missing': 'මෙම උපාංගයට {codec} ශබ්දය වාදනය කළ නොහැක.',
  'core.reason.container_unsupported': 'මෙම වාදකය {source} ගොනු විවෘත නොකරයි.',
  'core.reason.video_profile_unsupported': 'මෙම උපාංගය මෙම ආකාරයේ {codec} වාදනය නොකරයි.',
  'core.reason.video_chroma_unsupported': 'මෙම උපාංගය {source} වර්ණ විස්තර පෙන්වන්නේ නැත.',
  'core.reason.video_bit_depth_unsupported': 'වීඩියෝවේ {source}-බිට් ඇත. මෙම උපාංගය {device}-බිට් දක්වා වාදනය කරයි.',
  'core.reason.video_hdr_format_unsupported': 'මෙම උපාංගය HDR අනුවාදය {source} වාදනය නොකරයි.',
  'core.reason.video_size_unsupported': 'රාමුව මෙම උපාංගයට විශාල වැඩිය.',
  'core.reason.video_frame_rate_unsupported': 'වීඩියෝවේ තත්පරයට රාමු {source} ඇත. මෙම උපාංගය {device} දක්වා වාදනය කරයි.',
  'core.reason.video_level_unsupported': 'වීඩියෝව මෙම උපාංගයට බරට වැඩිය.',
  'core.reason.video_bitrate_unsupported': 'වීඩියෝවේ මෙම උපාංගයට කියවිය හැකියට වඩා දත්ත ඇත.',
  'core.reason.video_interlaced_unsupported': 'මෙම උපාංගය අන්තර්-පේළි වීඩියෝ වාදනය නොකරයි.',
  'core.reason.screen_no_hdr': 'මෙම තිරය HDR පෙන්වන්නේ නැත.',
  'core.reason.screen_hdr_format_unsupported': 'මෙම තිරය {source} පෙන්වන්නේ නැත.',
  'core.reason.sound_version_unsupported': 'මෙම උපාංගය මෙම {codec} ශබ්ද අනුවාදය වාදනය නොකරයි.',
  'core.reason.sound_channels_unsupported': 'ශබ්දයේ {source} නාලිකා ඇත. මෙම උපාංගය {device} දක්වා වාදනය කරයි.',
  'core.reason.sound_sample_rate_unsupported': 'මෙම උපාංගය {source} Hz ශබ්දය වාදනය නොකරයි.',
  'core.reason.sound_bit_depth_unsupported': 'මෙම උපාංගය {source}-බිට් ශබ්දය වාදනය නොකරයි.',
  'core.reason.output_passthrough_unsupported': 'ඔබේ ස්පීකරය හෝ රිසීවරය {source} ශබ්දය පිළිගන්නේ නැත.',
  'core.reason.output_channels_unsupported': 'ඔබේ ශබ්ද ප්‍රතිදානය {device} නාලිකා දක්වා පිළිගනී.',
  'core.reason.output_sample_rate_unsupported': 'ඔබේ ශබ්ද ප්‍රතිදානය {source} Hz පිළිගන්නේ නැත.',
  'core.reason.video_property_unsupported': 'මෙම උපාංගය මෙම වීඩියෝව වාදනය නොකරයි ({property}).',
  'core.reason.screen_property_unsupported': 'මෙම තිරයට මෙම වීඩියෝව පෙන්විය නොහැක ({property}).',
  'core.reason.sound_property_unsupported': 'මෙම උපාංගය මෙම ශබ්දය වාදනය නොකරයි ({property}).',
  'core.reason.output_property_unsupported': 'ඔබේ ශබ්ද ප්‍රතිදානය මෙම ශබ්දය පිළිගන්නේ නැත ({property}).',
  'core.reason.container_codec_pair_unsupported': 'මෙම වාදකය මෙම ආකාරයේ ගොනුවේ {codec} වාදනය නොකරයි.',
  'core.reason.video_combination_unsupported': 'මෙම ප්‍රමාණය සහ රාමු අනුපාතය එකතු වී මෙම උපාංගයට වැඩිය.',
  'core.reason.sound_combination_unsupported': 'මෙම උපාංගය මෙම ශබ්දය මෙම ආකාරයෙන් වාදනය නොකරයි.',

  // හේතු: මෙම උපාංගයේ මනින ලදී
  'core.reason.measured_decode_error': 'මෙම අනුවාදය මෙම උපාංගයේ නැවතුනි.',
  'core.reason.measured_black_picture': 'මෙම අනුවාදය මෙම උපාංගයේ රූපයක් පෙන්වූයේ නැත.',
  'core.reason.measured_no_sound': 'මෙම අනුවාදය මෙම උපාංගයේ ශබ්දයක් දුන්නේ නැත.',

  // හේතු: දැන්
  'core.reason.device_hot': 'මෙම ගුණාත්මකභාවයට උපාංගය වැඩියෙන් උණුසුම්ය.',
  'core.reason.device_busy': 'මෙම ගුණාත්මකභාවයට උපාංගය වැඩියෙන් කාර්යබහුලය.',
  'core.reason.power_saving': 'බල ඉතිරිකිරීම ක්‍රියාත්මකය.',
  'core.reason.low_memory': 'උපාංගයේ මතකය අඩුය.',
  'core.reason.decoders_in_use': 'වෙනත් යෙදුමක් වීඩියෝ වාදනය කරයි.',
  'core.reason.screen_hdcp_missing': 'කේබලය හෝ තිරය ආරක්ෂිත වීඩියෝවට ඉඩ නොදේ.',
  'core.reason.turned_off_by_user': 'මෙය සැකසීම් තුළ අක්‍රියයි.',
  'core.reason.output_in_use': 'වෙනත් යෙදුමක් ශබ්ද ප්‍රතිදානය භාවිත කරයි.',
  'core.reason.line_too_slow': 'ඔබේ සම්බන්ධතාව මෙම අනුවාදයට වැඩිය මන්දගාමීය.',

  // හේතු: දැනටමත් ක්‍රියා කරන දේ
  'core.reason.system_says_smooth': 'හොඳින් වාදනය වේ.',
  'core.reason.system_says_yes': 'විවෘත කළ හැක.',
  'core.reason.system_says_rough': 'වාදනය වේ, නමුත් කැඩී යා හැක.',
  'core.reason.no_decoder_chip': 'වීඩියෝ චිප් නැතිව වාදනය වේ, එබැවින් කැඩී යා හැක.',
  'core.reason.measured_smooth': 'මීට පෙර මෙම උපාංගයේ හොඳින් වාදනය විය.',
  'core.reason.measured_dropped_frames': 'මීට පෙර මෙම උපාංගයේ කැඩී ගියේය.',
  'core.reason.screen_shows_range': 'තිරය එය ඇති ආකාරයටම පෙන්වයි.',
  'core.reason.screen_shows_base_range': 'තිරය මෙම HDR වීඩියෝව අමතර දත්ත නැතිව පෙන්වයි.',
  'core.reason.screen_range_mapped': 'HDR සාමාන්‍ය වර්ණයක් ලෙස පෙන්වයි.',
  'core.reason.output_plays': 'ශබ්දය වාදනය වේ.',
  'core.reason.output_passthrough': 'ශබ්දය ඔබේ රිසීවරයට වෙනසක් නොමැතිව යයි.',
  'core.reason.output_bit_perfect': 'ශබ්දය කිසිසේත් වෙනස් නොවේ.',
  'core.reason.output_resampled': 'ශබ්දය වෙනත් නියැදි අනුපාතයකට පරිවර්තනය වේ.',
  'core.reason.output_downmixed': 'සරවුන්ඩ් අඩු නාලිකා ගණනකින් වාදනය වේ.',
  'core.reason.line_fits': 'ඔබේ සම්බන්ධතාව ප්‍රමාණවත් තරම් වේගවත්ය.',

  // හේතු: නොදන්නා
  'core.reason.system_no_answer': 'උපාංගය පිළිතුරු දුන්නේ නැත. අපි උත්සාහ කරමු.',
  'core.reason.system_unreliable': 'උපාංගයේ පිළිතුර විශ්වාස කළ නොහැක. අපි උත්සාහ කරමු.',
  'core.reason.source_value_missing': 'මෙම ගොනුව ගැන තොරතුරක් නැත. අපි උත්සාහ කරමු.',
  'core.reason.line_not_measured': 'සම්බන්ධතාව තවම මනින ලද්දේ නැත.',

  // හේතු: සර්වරය සහ ගොනුව
  'core.reason.network_unreachable': 'සර්වරය වෙත ළඟා විය නොහැක.',
  'core.reason.source_missing': 'මෙම ගොනුව දැන් සර්වරයේ නැත.',
  'core.reason.source_corrupt': 'මෙම ගොනුව හානියට පත්ව ඇත.',
  'core.reason.source_protected': 'මෙම ගොනුව පිටපත් කිරීමෙන් ආරක්ෂා කර ඇත.',
  'core.reason.access_denied': 'මෙයට ඔබට ප්‍රවේශය නැත.',
  'core.reason.server_error': 'සේවාදායකයේ ගැටලුවක් ඇත.',
  'core.reason.server_busy': 'සර්වරය වෙනත් නරඹන්නන් සමඟ කාර්යබහුලය.',
  'core.reason.server_cannot_make': 'මෙම සර්වරයට වෙනත් අනුවාදයක් සෑදිය නොහැක.',
  'core.reason.offer_stale': 'ගොනුව වෙනස් විය.',
  'core.reason.stopped_by_user': 'නතර කරන ලදී.',
  'core.reason.engine_failed': 'ධාවකය ආරම්භ කළ නොහැක.',
  'core.reason.unexplained_error': 'මෙය මෙහි ධාවනය කළ නොහැක.',
  'core.reason.nothing_left': 'මෙහි මෙයින් කිසිම අනුවාදයක් වාදනය නොවේ: {reason}.',
};

export default siTranslations;
