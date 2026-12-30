// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Zulu core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'zu',
 *   translations: {
 *     ...defaultTranslations,
 *     zu: zuTranslations,
 *   },
 * });
 */
export const zuTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Ayikho ikhannekshini ye-Inthanekhi.',
  'core.network.timeout': 'Iseva ithatha isikhathi eside ukuphendula.',
  'core.network.serverError': 'Isiveri sinezinkinga. Zama kwakhona emhluthweni.',
  'core.network.notFound': 'Lelo nokuqukethwe akalikhona lokuhlola.',
  'core.network.rateLimited': 'Imibuzo emininzi kakhulu. Ngiyabinqumela.',

  // Auth
  'core.auth.unauthenticated': 'Ngena ngemvume futhi.',
  'core.auth.forbidden': 'I-akhawunti yakho ayinalo inkulumo yokufakela okuqukethwe okunjalo.',
  'core.auth.refreshFailed': 'Ayikwazi ukubuyela kusesiweni sakho. Ngena kabusha.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Thonitho noma ucinzekelele kunoma akulungile ukuqala ukudlala.',
  'core.policy.userGestureRequired': 'Thonitho ukuze kuvuleke umsindo.',
  'core.policy.pipDenied': 'Isithombe efakweni kwisithombe akuvumiswanga kulesi simanje.',
  'core.policy.fullscreenDenied': 'I-skrini ephelele akuvumiswanga kulesi simanje.',
  'core.policy.wakeLockDenied': 'I-skrini ingaba nimnyama ngesikhathi sokudlala.',

  // Media
  'core.media.unsupported': 'Le divayisi ayikwazi ukudlala le fomethi.',

  'core.player.problem': 'Isidlali sinenkinga.',
  'core.subtitles.unavailable': 'Imibhalo engezansi ayitholakali.',
  'core.cast.stopped': 'Ukusakaza kumile.',
  'core.cast.unavailable': 'Ukusakaza kwenye idivayisi akutholakali.',
  'core.cast.requestFailed': 'Idivayisi eyamukelayo ayikwazi ukuqedela lesi sicelo.',
  'core.lyrics.unavailable': 'Amagama engoma awatholakali.',
  'core.policy.outputPickUnavailable': 'Ukuphuma komsindo akunakushintshwa kule divayisi.',
  'core.policy.audioOutputBlocked': 'Ukushintsha ukuphuma komsindo kuvinjiwe.',
  'core.policy.audioOutputPermissionDenied': 'Imvume yokusebenzisa lokhu kuphuma komsindo yenqatshiwe.',
  'core.policy.audioOutputGone': 'Lokhu kuphuma komsindo akusatholakali.',
  'core.policy.audioOutputFailed': 'Ukuphuma komsindo akukwazanga ukushintshwa.',
  'core.policy.audioOutputTimeout': 'Ukuphuma komsindo akuphendulanga ngesikhathi.',
  'core.media.video': 'Le divayisi alidlali le vidiyo.',
  'core.media.screen': 'Le skrini ayikwazi ukubonisa le vidiyo.',
  'core.media.sound': 'Le divayisi alidlali lo msindo.',
  'core.media.output': 'Ukuphuma komsindo kwakho akwemukeli lo msindo.',
  'core.media.decodeFailed': 'Ukudlala kuwedluliselwe — ukushintsha kwenkundla elandelayo efanele.',
  'core.media.allDecodeFailed': 'Lokhu akukwazi ukudlalwa lapha.',

  // DRM
  'core.drm.outputProtection': 'Isikrini sakho asikugcini izidingo zokukhusela okunjalo kuqukethwe.',
  'core.drm.licenseFailed': 'Ayikwazi ukuthola ilayisense yokuleloqhinindikwa.',
  'core.drm.keySystemUnsupported': 'Le divayisi ayikwazi ukudlala amafayela avikelwe.',

  // State / dev
  'core.state.queueEmpty': 'Ayikho okuthile emithi.',
  'core.state.notReady': 'Umdlali akambi ulungele.',

  // A11y announcements
  'core.a11y.playing': 'Udlala {title}',
  'core.a11y.paused': 'Uphumzile',
  'core.a11y.stopped': 'Imiselwe',
  'core.a11y.seeking': 'Ekhela ku-{time}',
  'core.a11y.trackChange': 'Manje udlala u-{title}',
  'core.a11y.error': 'Ikona lidale ngesikhathi sokudlala',
  'core.a11y.muted': 'Isilungu',
  'core.a11y.unmuted': 'Umsindo uvuleke',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Ukudlala kuphumzile — ithabu enye manje iyadlala.',
  'plugin.media-session.unsupported': 'Izilawuli zemediyam ze-OS azitholakali kulolu hlelo lwesithupha.',
  // Izizathu: idivayisi neskrini
  'core.reason.video_codec_missing': 'Le divayisi alikwazi ukudlala ividiyo {codec}.',
  'core.reason.sound_codec_missing': 'Le divayisi alikwazi ukudlala umsindo {codec}.',
  'core.reason.container_unsupported': 'Lo mdlali awuvuli amafayela {source}.',
  'core.reason.video_profile_unsupported': 'Le divayisi alidlali lolu hlobo lwe-{codec}.',
  'core.reason.video_chroma_unsupported': 'Le divayisi alibonisi imininingwane yombala {source}.',
  'core.reason.video_bit_depth_unsupported': 'Ividiyo inge-{source}-bit. Le divayisi idlala kuya ku-{device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Le divayisi alidlali inguqulo ye-HDR {source}.',
  'core.reason.video_size_unsupported': 'Isithombe sikhulu kakhulu kule divayisi.',
  'core.reason.video_frame_rate_unsupported': 'Ividiyo inamafreyimu {source} ngomzuzwana. Le divayisi idlala kuya ku-{device}.',
  'core.reason.video_level_unsupported': 'Ividiyo inzima kakhulu kule divayisi.',
  'core.reason.video_bitrate_unsupported': 'Ividiyo inedatha eningi kunaleyo le divayisi engayifunda.',
  'core.reason.video_interlaced_unsupported': 'Le divayisi aliyidlali ividiyo ye-interlaced.',
  'core.reason.screen_no_hdr': 'Le skrini alibonisi i-HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Le skrini alibonisi {source}.',
  'core.reason.sound_version_unsupported': 'Le divayisi alidlali le nguqulo ye-{codec} yomsindo.',
  'core.reason.sound_channels_unsupported': 'Umsindo unamachaneli {source}. Le divayisi idlala kuya ku-{device}.',
  'core.reason.sound_sample_rate_unsupported': 'Le divayisi alidlali umsindo ongu-{source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Le divayisi alidlali umsindo ongu-{source}-bit.',
  'core.reason.output_passthrough_unsupported': 'Isipikha noma i-receiver yakho ayemukeli umsindo {source}.',
  'core.reason.output_channels_unsupported': 'Ukuphuma komsindo kwakho kwemukela kuya ku-{device} amachaneli.',
  'core.reason.output_sample_rate_unsupported': 'Ukuphuma komsindo kwakho akwemukeli {source} Hz.',
  'core.reason.video_property_unsupported': 'Le divayisi alidlali le vidiyo ({property}).',
  'core.reason.screen_property_unsupported': 'Le skrini ayikwazi ukubonisa le vidiyo ({property}).',
  'core.reason.sound_property_unsupported': 'Le divayisi alidlali lo msindo ({property}).',
  'core.reason.output_property_unsupported': 'Ukuphuma komsindo kwakho akwemukeli lo msindo ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Lo mdlali akadlali {codec} kulolu hlobo lwefayela.',
  'core.reason.video_combination_unsupported': 'Lolu saizi nezinga lamafreyimu ndawonye zikhulu kakhulu kule divayisi.',
  'core.reason.sound_combination_unsupported': 'Le divayisi aliwadlali lo msindo kule fomu.',

  // Izizathu: ezilinganiswe kule divayisi
  'core.reason.measured_decode_error': 'Le nguqulo imisile kule divayisi.',
  'core.reason.measured_black_picture': 'Le nguqulo ayibonisanga isithombe kule divayisi.',
  'core.reason.measured_no_sound': 'Le nguqulo ayinikanga msindo kule divayisi.',

  // Izizathu: manje
  'core.reason.device_hot': 'Idivayisi ifudumele kakhulu kulo kwalithi.',
  'core.reason.device_busy': 'Idivayisi imatasa kakhulu kulo kwalithi.',
  'core.reason.power_saving': 'Ukonga amandla kuvuliwe.',
  'core.reason.low_memory': 'Idivayisi inenkumbulo encane.',
  'core.reason.decoders_in_use': 'Olunye uhlelo lokusebenza ludlala ividiyo.',
  'core.reason.screen_hdcp_missing': 'Ucingo noma iskrini akuvumi ividiyo evikelwe.',
  'core.reason.turned_off_by_user': 'Lokhu kuvaliwe kuzilungiselelo.',
  'core.reason.output_in_use': 'Enye i-app isebenzisa ukuphuma komsindo.',
  'core.reason.line_too_slow': 'Ikhannekshini yakho ilibazisa kakhulu ngalolu hlobo.',

  // Izizathu: okusele kuyasebenza
  'core.reason.system_says_smooth': 'Idlala kahle.',
  'core.reason.system_says_yes': 'Ingavulwa.',
  'core.reason.system_says_rough': 'Iyadlala, kodwa ingaqhaqhazela.',
  'core.reason.no_decoder_chip': 'Idlala ngaphandle kwe-chip yevidiyo, ngakho ingaqhaqhazela.',
  'core.reason.measured_smooth': 'Ngaphambili idlale kahle kule divayisi.',
  'core.reason.measured_dropped_frames': 'Ngaphambili iqhaqhazele kule divayisi.',
  'core.reason.screen_shows_range': 'Iskrini libonisa njengoba kunjalo.',
  'core.reason.screen_shows_base_range': 'Iskrini libonisa le vidiyo ye-HDR ngaphandle kwedatha eyengeziwe.',
  'core.reason.screen_range_mapped': 'I-HDR iboniswa njengombala ojwayelekile.',
  'core.reason.output_plays': 'Umsindo uyadlala.',
  'core.reason.output_passthrough': 'Umsindo uya kwi-receiver yakho ungashintshiwe.',
  'core.reason.output_bit_perfect': 'Umsindo awushintshwa neze.',
  'core.reason.output_resampled': 'Umsindo uguqulelwa kwelinye izinga lesampula.',
  'core.reason.output_downmixed': 'Umsindo we-surround udlala ngamachaneli ambalwa.',
  'core.reason.line_fits': 'Ikhannekshini yakho isheshe ngokwanele.',

  // Izizathu: akaziwa
  'core.reason.system_no_answer': 'Idivayisi ayiphendulanga. Sizozama.',
  'core.reason.system_unreliable': 'Impendulo yedivayisi ayithembeki. Sizozama.',
  'core.reason.source_value_missing': 'Olunye ulwazi ngale fayela alukho. Sizozama.',
  'core.reason.line_not_measured': 'Ikhannekshini aikalinganiswa.',

  // Izizathu: isiveri nefayela
  'core.reason.network_unreachable': 'Isiveri asifinyeleleki.',
  'core.reason.source_missing': 'Le fayela akusekho kwisiveri manje.',
  'core.reason.source_corrupt': 'Le fayela yonakele.',
  'core.reason.source_protected': 'Le fayela ivikelwe ekukopisweni.',
  'core.reason.access_denied': 'Awunalo ilungelo lokufinyelela kulokhu.',
  'core.reason.server_error': 'Iseva inenkinga.',
  'core.reason.server_busy': 'Isiveri simatasa nabanye ababukeli.',
  'core.reason.server_cannot_make': 'Lesi siveri asikwazi ukwenza enye inguqulo.',
  'core.reason.offer_stale': 'Ifayela lishintshile.',
  'core.reason.stopped_by_user': 'Kumisiwe.',
  'core.reason.engine_failed': 'Isidlali asikwazi ukuqala.',
  'core.reason.unexplained_error': 'Lokhu akukwazi ukudlalwa lapha.',
  'core.reason.nothing_left': 'Akukho nguqulo yalokhu edlala lapha: {reason}.',
};

export default zuTranslations;
