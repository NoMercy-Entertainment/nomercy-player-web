// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Basque core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'eu',
 *   translations: {
 *     ...defaultTranslations,
 *     eu: euTranslations,
 *   },
 * });
 */
export const euTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Interneterako konexiorik ez.',
  'core.network.timeout': 'Zerbitzariak denbora gehiegi behar du erantzuteko.',
  'core.network.serverError': 'Zerbitzariak arazoak ditu. Berriro saiatu denbora batean.',
  'core.network.notFound': 'Eduki hori ezin izan da aurkitu.',
  'core.network.rateLimited': 'Buru asko. Mesedez, moteldu.',

  // Auth
  'core.auth.unauthenticated': 'Hasi saioa berriro.',
  'core.auth.forbidden': 'Zure kontua ez du eduki honetarako sarbiderik.',
  'core.auth.refreshFailed': 'Zure sesioa ezin izan da berritu. Saioa hasi berriro.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Sakatu edo klikatu nonbait erreprodukzioa hasteko.',
  'core.policy.userGestureRequired': 'Sakatu audioa gaitzeko.',
  'core.policy.pipDenied': 'Irudi-irudian ez dago baimenduta testuinguru honetan.',
  'core.policy.fullscreenDenied': 'Pantaila osoa ez dago baimenduta testuinguru honetan.',
  'core.policy.wakeLockDenied': 'Pantaila ilundu daiteke erreprodukzioan zehar.',

  // Media
  'core.media.unsupported': 'Gailu honek ezin du formatu hau erreproduzitu.',

  'core.player.problem': 'Erreproduzitzaileak arazo bat du.',
  'core.subtitles.unavailable': 'Azpitituluak ez daude erabilgarri.',
  'core.cast.stopped': 'Igorpena gelditu da.',
  'core.cast.unavailable': 'Ezin da beste gailu batera igorri.',
  'core.cast.requestFailed': 'Gailu hartzaileak ezin du eskaera hau osatu.',
  'core.lyrics.unavailable': 'Abestiaren hitzak ez daude erabilgarri.',
  'core.policy.outputPickUnavailable': 'Gailu honetan ezin da audio-irteera aldatu.',
  'core.policy.audioOutputBlocked': 'Audio-irteeraren aldaketa blokeatu da.',
  'core.policy.audioOutputPermissionDenied': 'Audio-irteera hau erabiltzeko baimena ukatu da.',
  'core.policy.audioOutputGone': 'Audio-irteera hau ez dago jada erabilgarri.',
  'core.policy.audioOutputFailed': 'Ezin izan da audio-irteera aldatu.',
  'core.policy.audioOutputTimeout': 'Audio-irteerak ez du garaiz erantzun.',
  'core.media.video': 'Gailu honek ez du bideo hau erreproduzitzen.',
  'core.media.screen': 'Pantaila honek ezin du bideo hau erakutsi.',
  'core.media.sound': 'Gailu honek ez du audio hau erreproduzitzen.',
  'core.media.output': 'Zure audio-irteerak ez du audio hau onartzen.',
  'core.media.decodeFailed': 'Erreprodukzioa huts egin du — hurrengo iturri erabilgarrian aldatzen.',
  'core.media.allDecodeFailed': 'Hau ezin da hemen erreproduzitu.',

  // DRM
  'core.drm.outputProtection': 'Zure pantailak ez ditu eduki honetarako babes-baldintzak betetzen.',
  'core.drm.licenseFailed': 'Eduki honen lizentzia ezin izan da lortu.',
  'core.drm.keySystemUnsupported': 'Gailu honek ezin ditu babestutako fitxategiak erreproduzitu.',

  // State / dev
  'core.state.queueEmpty': 'Ezer ez dago ilaran.',
  'core.state.notReady': 'Erreproduzigailua ez dago oraindik prest.',

  // A11y announcements
  'core.a11y.playing': '{title} erreproduzitzen',
  'core.a11y.paused': 'Pausatuta',
  'core.a11y.stopped': 'Geldiarazi da',
  'core.a11y.seeking': '{time}-ra bilatzen',
  'core.a11y.trackChange': '{title} erreproduzitzen ari da orain',
  'core.a11y.error': 'Errore bat gertatu da erreprodukzioan zehar',
  'core.a11y.muted': 'Isilatuta',
  'core.a11y.unmuted': 'Audioa gaitu',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Erreprodukzioa pausatuta — beste fitxa bat erreproduzitzen ari da orain.',
  'plugin.media-session.unsupported': 'SE-ko media-kontolak ez daude erabilgarri nabigatzaile honetan.',

  // Arrazoiak: gailua eta pantaila
  'core.reason.video_codec_missing': 'Gailu honek ezin du {codec} bideoa erreproduzitu.',
  'core.reason.sound_codec_missing': 'Gailu honek ezin du {codec} audioa erreproduzitu.',
  'core.reason.container_unsupported': 'Erreproduzitzaile honek ez ditu {source} fitxategiak irekitzen.',
  'core.reason.video_profile_unsupported': 'Gailu honek ez du {codec} mota hau erreproduzitzen.',
  'core.reason.video_chroma_unsupported': 'Gailu honek ez du {source} kolore-xehetasunik erakusten.',
  'core.reason.video_bit_depth_unsupported': 'Bideoa {source} bitekoa da. Gailu honek {device} bit arte erreproduzitzen ditu.',
  'core.reason.video_hdr_format_unsupported': 'Gailu honek ez du {source} HDR bertsioa erreproduzitzen.',
  'core.reason.video_size_unsupported': 'Irudia handiegia da gailu honentzat.',
  'core.reason.video_frame_rate_unsupported': 'Bideoak segundoko {source} marko ditu. Gailu honek {device} arte erreproduzitzen ditu.',
  'core.reason.video_level_unsupported': 'Bideoa gailu honentzat zamatsuegia da.',
  'core.reason.video_bitrate_unsupported': 'Bideoak gailu honek irakur dezakeena baino datu gehiago ditu.',
  'core.reason.video_interlaced_unsupported': 'Gailu honek ez du bideo entrelazatua erreproduzitzen.',
  'core.reason.screen_no_hdr': 'Pantaila honek ez du HDR-rik erakusten.',
  'core.reason.screen_hdr_format_unsupported': 'Pantaila honek ez du {source} erakusten.',
  'core.reason.sound_version_unsupported': 'Gailu honek ez du {codec} audioaren bertsio hau erreproduzitzen.',
  'core.reason.sound_channels_unsupported': 'Audioak {source} kanal ditu. Gailu honek {device} arte erreproduzitzen ditu.',
  'core.reason.sound_sample_rate_unsupported': 'Gailu honek ez du {source} Hz-ko audioa erreproduzitzen.',
  'core.reason.sound_bit_depth_unsupported': 'Gailu honek ez du {source} bitekoa den audioa erreproduzitzen.',
  'core.reason.output_passthrough_unsupported': 'Zure bozgorailuak edo hargailuak ez du {source} audioa onartzen.',
  'core.reason.output_channels_unsupported': 'Zure audio-irteerak {device} kanal arte onartzen ditu.',
  'core.reason.output_sample_rate_unsupported': 'Zure audio-irteerak ez du {source} Hz onartzen.',
  'core.reason.video_property_unsupported': 'Gailu honek ez du bideo hau erreproduzitzen ({property}).',
  'core.reason.screen_property_unsupported': 'Pantaila honek ezin du bideo hau erakutsi ({property}).',
  'core.reason.sound_property_unsupported': 'Gailu honek ez du audio hau erreproduzitzen ({property}).',
  'core.reason.output_property_unsupported': 'Zure audio-irteerak ez du audio hau onartzen ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Erreproduzitzaile honek ez du {codec} erreproduzitzen fitxategi mota honetan.',
  'core.reason.video_combination_unsupported': 'Tamaina hau eta marko-tasa hau batera gailu honentzat gehiegi dira.',
  'core.reason.sound_combination_unsupported': 'Gailu honek ez du audio hau forma honetan erreproduzitzen.',

  // Arrazoiak: gailu honetan neurtuta
  'core.reason.measured_decode_error': 'Bertsio hau gelditu egin da gailu honetan.',
  'core.reason.measured_black_picture': 'Bertsio honek ez zuen irudirik erakutsi gailu honetan.',
  'core.reason.measured_no_sound': 'Bertsio honek ez zuen audiorik eman gailu honetan.',

  // Arrazoiak: orain
  'core.reason.device_hot': 'Gailua beroegi dago kalitate honetarako.',
  'core.reason.device_busy': 'Gailua lanpetuegi dago kalitate honetarako.',
  'core.reason.power_saving': 'Energia aurrezteko modua piztuta dago.',
  'core.reason.low_memory': 'Gailuak memoria gutxi du.',
  'core.reason.decoders_in_use': 'Beste aplikazio bat bideoa erreproduzitzen ari da.',
  'core.reason.screen_hdcp_missing': 'Kableak edo pantailak ez dute babestutako bideoa onartzen.',
  'core.reason.turned_off_by_user': 'Hau desaktibatuta dago ezarpenetan.',
  'core.reason.output_in_use': 'Beste aplikazio batek audio-irteera erabiltzen ari da.',
  'core.reason.line_too_slow': 'Zure konexioa motelegia da bertsio honetarako.',

  // Arrazoiak: zer egin daitekeen
  'core.reason.system_says_smooth': 'Ondo erreproduzitzen da.',
  'core.reason.system_says_yes': 'Irekitzea posible da.',
  'core.reason.system_says_rough': 'Erreproduzitzen da, baina trabatu daiteke.',
  'core.reason.no_decoder_chip': 'Bideo-txip gabe erreproduzitzen da, beraz trabatu daiteke.',
  'core.reason.measured_smooth': 'Lehen ondo erreproduzitu zen gailu honetan.',
  'core.reason.measured_dropped_frames': 'Lehen trabatu zen gailu honetan.',
  'core.reason.screen_shows_range': 'Pantailak bere horretan erakusten du.',
  'core.reason.screen_shows_base_range': 'Pantailak HDR bideo hau erakusten du datu gehigarririk gabe.',
  'core.reason.screen_range_mapped': 'HDR kolore arrunt gisa erakusten da.',
  'core.reason.output_plays': 'Audioa erreproduzitzen da.',
  'core.reason.output_passthrough': 'Audioa aldatu gabe doa zure hargailura.',
  'core.reason.output_bit_perfect': 'Audioa ez da batere aldatzen.',
  'core.reason.output_resampled': 'Audioa beste laginketa-maiztasun batera bihurtzen da.',
  'core.reason.output_downmixed': 'Surround audioa kanal gutxiagorekin erreproduzitzen da.',
  'core.reason.line_fits': 'Zure konexioa nahikoa azkarra da.',

  // Arrazoiak: ezezaguna
  'core.reason.system_no_answer': 'Gailuak ez du erantzun. Saiatzen ari gara.',
  'core.reason.system_unreliable': 'Gailuaren erantzunak ez dira fidagarriak. Saiatzen ari gara.',
  'core.reason.source_value_missing': 'Fitxategi honen datu bat falta da. Saiatzen ari gara.',
  'core.reason.line_not_measured': 'Konexioa oraindik ez da neurtu.',

  // Arrazoiak: zerbitzaria eta fitxategia
  'core.reason.network_unreachable': 'Ezin da zerbitzarira iritsi.',
  'core.reason.source_missing': 'Fitxategi hau ez dago orain zerbitzarian.',
  'core.reason.source_corrupt': 'Fitxategi hau hondatuta dago.',
  'core.reason.source_protected': 'Fitxategi hau kopiatzeko babestuta dago.',
  'core.reason.access_denied': 'Ez duzu horretarako sarbiderik.',
  'core.reason.server_error': 'Zerbitzariak arazo bat du.',
  'core.reason.server_busy': 'Zerbitzaria beste ikusle batzuekin lanpetuta dago.',
  'core.reason.server_cannot_make': 'Zerbitzari honek ezin du beste bertsio bat sortu.',
  'core.reason.offer_stale': 'Fitxategia aldatu da.',
  'core.reason.stopped_by_user': 'Geldituta.',
  'core.reason.engine_failed': 'Ezin da erreproduzitzailea abiarazi.',
  'core.reason.unexplained_error': 'Hau ezin da hemen erreproduzitu.',
  'core.reason.nothing_left': 'Hemen ez da bertsio hau erreproduzitzen: {reason}.',
};

export default euTranslations;
