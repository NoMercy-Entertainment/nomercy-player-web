// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Catalan core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ca',
 *   translations: {
 *     ...defaultTranslations,
 *     ca: caTranslations,
 *   },
 * });
 */
export const caTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Sense connexió a internet.',
  'core.network.timeout': 'El servidor triga massa a respondre.',
  'core.network.serverError': 'El servidor té problemes. Torna a intentar-ho en un moment.',
  'core.network.notFound': 'Aquell contingut no s\'ha pogut trobar.',
  'core.network.rateLimited': 'Massa sol·licituds. Torna a reduir la velocitat.',

  // Auth
  'core.auth.unauthenticated': 'Cal tornar a iniciar la sessió.',
  'core.auth.forbidden': 'El teu compte no té accés a aquest contingut.',
  'core.auth.refreshFailed': 'No s\'ha pogut actualitzar la teva sessió. Torna a iniciar sessió.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Toca o fes clic a qualsevol lloc per iniciar la reproducció.',
  'core.policy.userGestureRequired': 'Toca per habilitar l\'àudio.',
  'core.policy.pipDenied': 'La imatge en imatge no és permet en aquest context.',
  'core.policy.fullscreenDenied': 'Pantalla completa no és permit en aquest context.',
  'core.policy.wakeLockDenied': 'La pantalla es pot enfosquir durant la reproducció.',

  // Media
  'core.media.unsupported': 'Aquest dispositiu no admet aquest format.',

  'core.player.problem': 'El reproductor té un problema.',
  'core.subtitles.unavailable': 'Els subtítols no estan disponibles.',
  'core.cast.stopped': 'La transmissió s\'ha aturat.',
  'core.cast.unavailable': 'No es pot transmetre a un altre dispositiu.',
  'core.cast.requestFailed': 'El dispositiu receptor no pot completar aquesta sol·licitud.',
  'core.lyrics.unavailable': 'La lletra no està disponible.',
  'core.policy.outputPickUnavailable': 'La sortida de so no es pot canviar en aquest dispositiu.',
  'core.policy.audioOutputBlocked': 'S’ha bloquejat el canvi de sortida d’àudio.',
  'core.policy.audioOutputPermissionDenied': 'S’ha denegat el permís per usar aquesta sortida d’àudio.',
  'core.policy.audioOutputGone': 'Aquesta sortida d’àudio ja no està disponible.',
  'core.policy.audioOutputFailed': 'No s’ha pogut canviar la sortida d’àudio.',
  'core.policy.audioOutputTimeout': 'La sortida d’àudio no ha respost a temps.',
  'core.media.video': 'Aquest dispositiu no reprodueix aquest vídeo.',
  'core.media.screen': 'Aquesta pantalla no pot mostrar aquest vídeo.',
  'core.media.sound': 'Aquest dispositiu no reprodueix aquest àudio.',
  'core.media.output': 'La teva sortida d\'àudio no accepta aquest àudio.',
  'core.media.decodeFailed': 'La reproducció ha fallat — canvi a la següent font disponible.',
  'core.media.allDecodeFailed': 'Això no es pot reproduir aquí.',

  // DRM
  'core.drm.outputProtection': 'La teva pantalla no compleix els requisits de protecció per a aquest contingut.',
  'core.drm.licenseFailed': 'No s\'ha pogut obtenir una llicència per a aquest contingut.',
  'core.drm.keySystemUnsupported': 'Aquest dispositiu no pot reproduir fitxers protegits.',

  // State / dev
  'core.state.queueEmpty': 'No hi ha res a la cua.',
  'core.state.notReady': 'El reproductor no està preparat encara.',

  // A11y announcements
  'core.a11y.playing': 'Reproducció {title}',
  'core.a11y.paused': 'Pausat',
  'core.a11y.stopped': 'Detingut',
  'core.a11y.seeking': 'Cercant a {time}',
  'core.a11y.trackChange': 'Ara s\'està reproduint {title}',
  'core.a11y.error': 'S\'ha produït un error durant la reproducció',
  'core.a11y.muted': 'Silenciat',
  'core.a11y.unmuted': 'Apagat',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Reproducció pausada — una altra pestanya està reproduint ara.',
  'plugin.media-session.unsupported': 'Els controls de mitjans del SO no estan disponibles en aquest navegador.',

  // Motius: dispositiu i pantalla
  'core.reason.video_codec_missing': 'Aquest dispositiu no pot reproduir vídeo {codec}.',
  'core.reason.sound_codec_missing': 'Aquest dispositiu no pot reproduir àudio {codec}.',
  'core.reason.container_unsupported': 'Aquest reproductor no obre fitxers {source}.',
  'core.reason.video_profile_unsupported': 'Aquest dispositiu no reprodueix aquest tipus de {codec}.',
  'core.reason.video_chroma_unsupported': 'Aquest dispositiu no mostra el detall de color {source}.',
  'core.reason.video_bit_depth_unsupported': 'El vídeo és de {source} bits. Aquest dispositiu reprodueix fins a {device} bits.',
  'core.reason.video_hdr_format_unsupported': 'Aquest dispositiu no reprodueix la versió HDR {source}.',
  'core.reason.video_size_unsupported': 'La imatge és massa gran per a aquest dispositiu.',
  'core.reason.video_frame_rate_unsupported': 'El vídeo té {source} fotogrames per segon. Aquest dispositiu reprodueix fins a {device}.',
  'core.reason.video_level_unsupported': 'El vídeo és massa exigent per a aquest dispositiu.',
  'core.reason.video_bitrate_unsupported': 'El vídeo té més dades de les que aquest dispositiu pot llegir.',
  'core.reason.video_interlaced_unsupported': 'Aquest dispositiu no reprodueix vídeo entrellaçat.',
  'core.reason.screen_no_hdr': 'Aquesta pantalla no mostra HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Aquesta pantalla no mostra {source}.',
  'core.reason.sound_version_unsupported': 'Aquest dispositiu no reprodueix aquesta versió d\'àudio {codec}.',
  'core.reason.sound_channels_unsupported': 'L\'àudio té {source} canals. Aquest dispositiu reprodueix fins a {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Aquest dispositiu no reprodueix àudio a {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Aquest dispositiu no reprodueix àudio de {source} bits.',
  'core.reason.output_passthrough_unsupported': 'El teu altaveu o receptor no accepta àudio {source}.',
  'core.reason.output_channels_unsupported': 'La teva sortida d\'àudio accepta fins a {device} canals.',
  'core.reason.output_sample_rate_unsupported': 'La teva sortida d\'àudio no accepta {source} Hz.',
  'core.reason.video_property_unsupported': 'Aquest dispositiu no reprodueix aquest vídeo ({property}).',
  'core.reason.screen_property_unsupported': 'Aquesta pantalla no pot mostrar aquest vídeo ({property}).',
  'core.reason.sound_property_unsupported': 'Aquest dispositiu no reprodueix aquest àudio ({property}).',
  'core.reason.output_property_unsupported': 'La teva sortida d\'àudio no accepta aquest àudio ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Aquest reproductor no reprodueix {codec} en aquest tipus de fitxer.',
  'core.reason.video_combination_unsupported': 'Aquesta mida i aquesta velocitat de fotogrames junts són massa per a aquest dispositiu.',
  'core.reason.sound_combination_unsupported': 'Aquest dispositiu no reprodueix aquest àudio en aquesta forma.',

  // Motius: mesurat en aquest dispositiu
  'core.reason.measured_decode_error': 'Aquesta versió s\'ha aturat en aquest dispositiu.',
  'core.reason.measured_black_picture': 'Aquesta versió no va mostrar imatge en aquest dispositiu.',
  'core.reason.measured_no_sound': 'Aquesta versió no va donar so en aquest dispositiu.',

  // Motius: ara mateix
  'core.reason.device_hot': 'El dispositiu està massa calent per a aquesta qualitat.',
  'core.reason.device_busy': 'El dispositiu està massa ocupat per a aquesta qualitat.',
  'core.reason.power_saving': 'L\'estalvi d\'energia està activat.',
  'core.reason.low_memory': 'El dispositiu té poca memòria.',
  'core.reason.decoders_in_use': 'Una altra aplicació reprodueix vídeo.',
  'core.reason.screen_hdcp_missing': 'El cable o la pantalla no permeten el vídeo protegit.',
  'core.reason.turned_off_by_user': 'Això està desactivat a la configuració.',
  'core.reason.output_in_use': 'Una altra aplicació fa servir la sortida d\'àudio.',
  'core.reason.line_too_slow': 'La teva connexió és massa lenta per a aquesta versió.',

  // Motius: què sí que pot
  'core.reason.system_says_smooth': 'Es reprodueix bé.',
  'core.reason.system_says_yes': 'Es pot obrir.',
  'core.reason.system_says_rough': 'Es reprodueix, però pot faltar fluïdesa.',
  'core.reason.no_decoder_chip': 'Es reprodueix sense xip de vídeo, així que pot anar a batzegades.',
  'core.reason.measured_smooth': 'Abans es va reproduir bé en aquest dispositiu.',
  'core.reason.measured_dropped_frames': 'Abans va anar a batzegades en aquest dispositiu.',
  'core.reason.screen_shows_range': 'La pantalla el mostra tal com és.',
  'core.reason.screen_shows_base_range': 'La pantalla mostra aquest vídeo HDR sense les dades addicionals.',
  'core.reason.screen_range_mapped': 'L\'HDR es mostra com a color normal.',
  'core.reason.output_plays': 'El so es reprodueix.',
  'core.reason.output_passthrough': 'El so va al receptor sense canvis.',
  'core.reason.output_bit_perfect': 'El so no es canvia gens.',
  'core.reason.output_resampled': 'El so es converteix a una altra freqüència de mostreig.',
  'core.reason.output_downmixed': 'El so envoltant es reprodueix amb menys canals.',
  'core.reason.line_fits': 'La teva connexió és prou ràpida.',

  // Motius: desconegut
  'core.reason.system_no_answer': 'El dispositiu no ha respost. Ho tornem a provar.',
  'core.reason.system_unreliable': 'La resposta del dispositiu no és fiable. Ho tornem a provar.',
  'core.reason.source_value_missing': 'Falta una dada d\'aquest fitxer. Ho tornem a provar.',
  'core.reason.line_not_measured': 'La connexió encara no s\'ha mesurat.',

  // Motius: servidor i fitxer
  'core.reason.network_unreachable': 'No es pot arribar al servidor.',
  'core.reason.source_missing': 'Aquest fitxer ara no és al servidor.',
  'core.reason.source_corrupt': 'Aquest fitxer està malmès.',
  'core.reason.source_protected': 'Aquest fitxer està protegit contra còpies.',
  'core.reason.access_denied': 'No tens accés a això.',
  'core.reason.server_error': 'El servidor té un problema.',
  'core.reason.server_busy': 'El servidor està ocupat amb altres espectadors.',
  'core.reason.server_cannot_make': 'Aquest servidor no pot fer una altra versió.',
  'core.reason.offer_stale': 'El fitxer ha canviat.',
  'core.reason.stopped_by_user': 'Aturat.',
  'core.reason.engine_failed': 'El reproductor no es pot iniciar.',
  'core.reason.unexplained_error': 'Això no es pot reproduir aquí.',
  'core.reason.nothing_left': 'Cap versió d\'això es reprodueix aquí: {reason}.',
};

export default caTranslations;
