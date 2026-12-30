// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Tagalog core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'tl',
 *   translations: {
 *     ...defaultTranslations,
 *     tl: tlTranslations,
 *   },
 * });
 */
export const tlTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Walang koneksyon sa internet.',
  'core.network.timeout': 'Masyadong matagal sumagot ang server.',
  'core.network.serverError': 'Ang server ay may mga problema. Subukan ulit sa ilang sandali.',
  'core.network.notFound': 'Ang nilalaman na iyon ay hindi mahanap.',
  'core.network.rateLimited': 'Masyadong maraming mga kahilingan. Mangyaring gumaan.',

  // Auth
  'core.auth.unauthenticated': 'Mag-sign in ulit.',
  'core.auth.forbidden': 'Ang iyong account ay walang access sa nilalaman na ito.',
  'core.auth.refreshFailed': 'Hindi maisenyo ang iyong sesyon. Mag-log in ulit.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Humawak o mag-click saanman upang simulan ang pagkukuha.',
  'core.policy.userGestureRequired': 'Humawak upang paganahin ang tunog.',
  'core.policy.pipDenied': 'Ang larawan sa larawan ay hindi pinapayagan sa kontekstong ito.',
  'core.policy.fullscreenDenied': 'Ang buong screen ay hindi pinapayagan sa kontekstong ito.',
  'core.policy.wakeLockDenied': 'Ang screen ay maaaring maging madilim sa panahon ng pagkukuha.',

  // Media
  'core.media.unsupported': 'Hindi kayang i-play ng device na ito ang format na ito.',

  'core.player.problem': 'May problema ang player.',
  'core.subtitles.unavailable': 'Walang magagamit na subtitle.',
  'core.cast.stopped': 'Huminto na ang pag-cast.',
  'core.cast.unavailable': 'Hindi makapag-cast.',
  'core.cast.requestFailed': 'Hindi makumpleto ng cast device ang hiling na ito.',
  'core.lyrics.unavailable': 'Walang magagamit na lyrics.',
  'core.policy.outputPickUnavailable': 'Hindi mababago ang sound output sa device na ito.',
  'core.policy.audioOutputBlocked': 'Hinarang ang pagpapalit ng output ng tunog.',
  'core.policy.audioOutputPermissionDenied': 'Tinanggihan ang pahintulot na gamitin ang output na ito.',
  'core.policy.audioOutputGone': 'Hindi na magagamit ang output ng tunog na ito.',
  'core.policy.audioOutputFailed': 'Hindi napalitan ang output ng tunog.',
  'core.policy.audioOutputTimeout': 'Hindi tumugon sa oras ang output ng tunog.',
  'core.media.video': 'Hindi nagpe-play ng video na ito ang device na ito.',
  'core.media.screen': 'Hindi kayang ipakita ng screen na ito ang video na ito.',
  'core.media.sound': 'Hindi nagpe-play ng tunog na ito ang device na ito.',
  'core.media.output': 'Hindi tumatanggap ng tunog na ito ang sound output mo.',
  'core.media.decodeFailed': 'Ang pagkukuha ay nabigo — lumipat sa susunod na available na pinagkukunan.',
  'core.media.allDecodeFailed': 'Hindi ito mape-play dito.',

  // DRM
  'core.drm.outputProtection': 'Ang iyong display ay hindi nakakatugon sa mga pangangailangan sa proteksyon para sa nilalaman na ito.',
  'core.drm.licenseFailed': 'Ang lisensya para sa nilalaman na ito ay hindi makakakuha.',
  'core.drm.keySystemUnsupported': 'Hindi kayang i-play ng device na ito ang mga protektadong file.',

  // State / dev
  'core.state.queueEmpty': 'Walang kahit ano sa queue.',
  'core.state.notReady': 'Ang player ay hindi pa handa.',

  // A11y announcements
  'core.a11y.playing': 'Naglalaro ng {title}',
  'core.a11y.paused': 'Iniwan',
  'core.a11y.stopped': 'Titigil',
  'core.a11y.seeking': 'Naghahanap sa {time}',
  'core.a11y.trackChange': 'Ngayon ay naglalaro ng {title}',
  'core.a11y.error': 'Ang isang error ay nagsimula sa panahon ng pagkukuha',
  'core.a11y.muted': 'Walang tunog',
  'core.a11y.unmuted': 'Tunog na naka-on',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Ang pagkukuha ay iniwan — ang iba pang tab ay ngayon naglalaro.',
  'plugin.media-session.unsupported': 'Ang mga kontrol ng media ng OS ay hindi available sa browser na ito.',

  // Mga dahilan: device at screen
  'core.reason.video_codec_missing': 'Hindi kayang i-play ng device na ito ang {codec} na video.',
  'core.reason.sound_codec_missing': 'Hindi kayang i-play ng device na ito ang {codec} na tunog.',
  'core.reason.container_unsupported': 'Hindi nagbubukas ng {source} na mga file ang player na ito.',
  'core.reason.video_profile_unsupported': 'Hindi nagpe-play ng ganitong uri ng {codec} ang device na ito.',
  'core.reason.video_chroma_unsupported': 'Hindi nagpapakita ng {source} na detalye ng kulay ang device na ito.',
  'core.reason.video_bit_depth_unsupported': 'Ang video ay {source}-bit. Hanggang {device}-bit ang kaya ng device na ito.',
  'core.reason.video_hdr_format_unsupported': 'Hindi nagpe-play ng HDR na bersyong {source} ang device na ito.',
  'core.reason.video_size_unsupported': 'Masyadong malaki ang larawan para sa device na ito.',
  'core.reason.video_frame_rate_unsupported': 'May {source} na frame kada segundo ang video. Hanggang {device} ang kaya ng device na ito.',
  'core.reason.video_level_unsupported': 'Masyadong mabigat ang video para sa device na ito.',
  'core.reason.video_bitrate_unsupported': 'Mas maraming data ang video kaysa kayang basahin ng device na ito.',
  'core.reason.video_interlaced_unsupported': 'Hindi nagpe-play ng interlaced na video ang device na ito.',
  'core.reason.screen_no_hdr': 'Hindi nagpapakita ng HDR ang screen na ito.',
  'core.reason.screen_hdr_format_unsupported': 'Hindi nagpapakita ng {source} ang screen na ito.',
  'core.reason.sound_version_unsupported': 'Hindi nagpe-play ng bersyong ito ng {codec} na tunog ang device na ito.',
  'core.reason.sound_channels_unsupported': 'May {source} na channel ang tunog. Hanggang {device} ang kaya ng device na ito.',
  'core.reason.sound_sample_rate_unsupported': 'Hindi nagpe-play ng tunog na {source} Hz ang device na ito.',
  'core.reason.sound_bit_depth_unsupported': 'Hindi nagpe-play ng {source}-bit na tunog ang device na ito.',
  'core.reason.output_passthrough_unsupported': 'Hindi tumatanggap ng {source} na tunog ang speaker o receiver mo.',
  'core.reason.output_channels_unsupported': 'Hanggang {device} na channel ang tinatanggap ng sound output mo.',
  'core.reason.output_sample_rate_unsupported': 'Hindi tumatanggap ng {source} Hz ang sound output mo.',
  'core.reason.video_property_unsupported': 'Hindi nagpe-play ng video na ito ang device na ito ({property}).',
  'core.reason.screen_property_unsupported': 'Hindi kayang ipakita ng screen na ito ang video na ito ({property}).',
  'core.reason.sound_property_unsupported': 'Hindi nagpe-play ng tunog na ito ang device na ito ({property}).',
  'core.reason.output_property_unsupported': 'Hindi tumatanggap ng tunog na ito ang sound output mo ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Hindi nagpe-play ng {codec} sa ganitong uri ng file ang player na ito.',
  'core.reason.video_combination_unsupported': 'Masyado na ang laki at frame rate na ito nang magkasama para sa device na ito.',
  'core.reason.sound_combination_unsupported': 'Hindi nagpe-play ng tunog na ito sa ganitong anyo ang device na ito.',

  // Mga dahilan: nasukat sa device na ito
  'core.reason.measured_decode_error': 'Huminto ang bersyong ito sa device na ito.',
  'core.reason.measured_black_picture': 'Walang lumabas na larawan ang bersyong ito sa device na ito.',
  'core.reason.measured_no_sound': 'Walang tunog ang bersyong ito sa device na ito.',

  // Mga dahilan: ngayon
  'core.reason.device_hot': 'Masyadong mainit ang device para sa kalidad na ito.',
  'core.reason.device_busy': 'Masyadong abala ang device para sa kalidad na ito.',
  'core.reason.power_saving': 'Naka-on ang power saving.',
  'core.reason.low_memory': 'Kulang sa memorya ang device.',
  'core.reason.decoders_in_use': 'May ibang app na nagpe-play ng video.',
  'core.reason.screen_hdcp_missing': 'Hindi pinapayagan ng cable o screen ang protektadong video.',
  'core.reason.turned_off_by_user': 'Naka-off ito sa mga setting.',
  'core.reason.output_in_use': 'Gumagamit ng sound output ang ibang app.',
  'core.reason.line_too_slow': 'Masyadong mabagal ang koneksyon mo para sa bersyong ito.',

  // Mga dahilan: gumagana na
  'core.reason.system_says_smooth': 'Maayos ang pag-play.',
  'core.reason.system_says_yes': 'Maaari itong buksan.',
  'core.reason.system_says_rough': 'Nagpe-play, pero maaaring mautal.',
  'core.reason.no_decoder_chip': 'Nagpe-play nang walang video chip, kaya maaaring mautal.',
  'core.reason.measured_smooth': 'Maayos na nag-play noon sa device na ito.',
  'core.reason.measured_dropped_frames': 'Nautal noon sa device na ito.',
  'core.reason.screen_shows_range': 'Ipinapakita ng screen ang video gaya ng dati.',
  'core.reason.screen_shows_base_range': 'Ipinapakita ng screen ang HDR na video na ito nang walang dagdag na data.',
  'core.reason.screen_range_mapped': 'Ipinapakita ang HDR bilang normal na kulay.',
  'core.reason.output_plays': 'Tumutugtog ang tunog.',
  'core.reason.output_passthrough': 'Napupunta sa receiver mo ang tunog nang walang pagbabago.',
  'core.reason.output_bit_perfect': 'Hindi binabago ang tunog.',
  'core.reason.output_resampled': 'Ginagawang ibang sample rate ang tunog.',
  'core.reason.output_downmixed': 'Nagpe-play ang surround sa mas kaunting channel.',
  'core.reason.line_fits': 'Sapat na mabilis ang koneksyon mo.',

  // Mga dahilan: hindi alam
  'core.reason.system_no_answer': 'Walang sagot ang device. Sinusubukan namin.',
  'core.reason.system_unreliable': 'Hindi mapagkakatiwalaan ang sagot ng device. Sinusubukan namin.',
  'core.reason.source_value_missing': 'Kulang ang impormasyon tungkol sa file na ito. Sinusubukan namin.',
  'core.reason.line_not_measured': 'Hindi pa nasusukat ang koneksyon.',

  // Mga dahilan: server at file
  'core.reason.network_unreachable': 'Hindi maabot ang server.',
  'core.reason.source_missing': 'Wala na ngayon ang file na ito sa server.',
  'core.reason.source_corrupt': 'Sira ang file na ito.',
  'core.reason.source_protected': 'Protektado laban sa pagkopya ang file na ito.',
  'core.reason.access_denied': 'Wala kang access dito.',
  'core.reason.server_error': 'May problema ang server.',
  'core.reason.server_busy': 'Abala ang server sa ibang manonood.',
  'core.reason.server_cannot_make': 'Hindi kayang gumawa ng ibang bersyon ng server na ito.',
  'core.reason.offer_stale': 'Nagbago ang file.',
  'core.reason.stopped_by_user': 'Itinigil.',
  'core.reason.engine_failed': 'Hindi mabuksan ang player.',
  'core.reason.unexplained_error': 'Hindi ito mape-play dito.',
  'core.reason.nothing_left': 'Walang bersyon nito ang nagpe-play dito: {reason}.',
};

export default tlTranslations;
