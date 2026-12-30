// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Occitan core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'oc',
 *   translations: {
 *     ...defaultTranslations,
 *     oc: ocTranslations,
 *   },
 * });
 */
export const ocTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Pas de connexion Internet.',
  'core.network.timeout': 'Lo servidor met tròp de temps a respondre.',
  'core.network.serverError': 'Lo servidor a de problèmas. Tornatz prebar dins un moment.',
  'core.network.notFound': 'Aqueu contengut a pas pogut èstre trovat.',
  'core.network.rateLimited': 'Tròp de demandas. Se vos plai, vos ralentissètz.',

  // Auth
  'core.auth.unauthenticated': 'Tornatz vos connectar.',
  'core.auth.forbidden': 'Vòstre compte a pas d\'accès a aqueu contengut.',
  'core.auth.refreshFailed': 'Aurà pas pogut actualizar vòstra sesilha. Connexionatz de nòu.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Toquetz o clicatz pertot per aicí per comensar la lectura.',
  'core.policy.userGestureRequired': 'Toquetz per activar l\'àudio.',
  'core.policy.pipDenied': 'Imatge dins imatge es pas autorizat dins aqueu contèxt.',
  'core.policy.fullscreenDenied': 'Ecran complet es pas autorizat dins aqueu contèxt.',
  'core.policy.wakeLockDenied': 'L\'ecran pòt escurcir durant la lectura.',

  // Media
  'core.media.unsupported': 'Aqueste aparelh pòt pas legir aqueste format.',

  'core.player.problem': 'Lo lector a un problèma.',
  'core.subtitles.unavailable': 'Los sostítols son pas disponibles.',
  'core.cast.stopped': 'La difusion s\'es arrestada.',
  'core.cast.unavailable': 'La difusion sus un autre aparelh es pas disponibla.',
  'core.cast.requestFailed': 'L\'aparelh receptor pòt pas completar aquesta requèsta.',
  'core.lyrics.unavailable': 'Las paraulas son pas disponiblas.',
  'core.policy.outputPickUnavailable': 'La sortida de son se pòt pas cambiar sus aqueste aparelh.',
  'core.policy.audioOutputBlocked': 'Lo cambiament de sortida de son es estat blocat.',
  'core.policy.audioOutputPermissionDenied': 'L’accès a aquesta sortida de son es estat refusat.',
  'core.policy.audioOutputGone': 'Aquesta sortida de son es pas pus disponibla.',
  'core.policy.audioOutputFailed': 'Impossible de cambiar la sortida de son.',
  'core.policy.audioOutputTimeout': 'La sortida de son a pas respondut a temps.',
  'core.media.video': 'Aqueste aparelh legís pas aquesta video.',
  'core.media.screen': 'Aqueste ecran pòt pas mostrar aquesta video.',
  'core.media.sound': 'Aqueste aparelh legís pas aqueste àudio.',
  'core.media.output': 'La sortida àudio accepta pas aqueste àudio.',
  'core.media.decodeFailed': 'Lectura fracassada — basculament a la font disponibla seguenta.',
  'core.media.allDecodeFailed': 'Aquò se pòt pas legir aquí.',

  // DRM
  'core.drm.outputProtection': 'Vòstra écran satisfai pas als recuèissions de proteccion per aqueu contengut.',
  'core.drm.licenseFailed': 'Aurà pas pogut obtenir una licéncia per aqueu contengut.',
  'core.drm.keySystemUnsupported': 'Aqueste aparelh pòt pas legir de fichièrs protegits.',

  // State / dev
  'core.state.queueEmpty': 'I a res dins la cua.',
  'core.state.notReady': 'Lo lecor es pas encòra prèst.',

  // A11y announcements
  'core.a11y.playing': 'Lectura {title}',
  'core.a11y.paused': 'En pauza',
  'core.a11y.stopped': 'Arrestat',
  'core.a11y.seeking': 'Recèrca {time}',
  'core.a11y.trackChange': 'Lectura {title}',
  'core.a11y.error': 'Una error s\'es producha durant la lectura',
  'core.a11y.muted': 'Muet',
  'core.a11y.unmuted': 'Son activat',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Lectura en pauza — un autre onglet es ara en lectura.',
  'plugin.media-session.unsupported': 'Los controles de mèdia de l\'OS son pas disponibles dins aqueu navegador.',
  'core.reason.video_codec_missing': 'Aqueste aparelh pòt pas legir de video {codec}.',
  'core.reason.sound_codec_missing': 'Aqueste aparelh pòt pas legir l\'àudio {codec}.',
  'core.reason.container_unsupported': 'Aqueste lector sap pas dobrir los fichièrs {source}.',
  'core.reason.video_profile_unsupported': 'Aqueste aparelh legís pas aquesta varianta de {codec}.',
  'core.reason.video_chroma_unsupported': 'Aqueste aparelh mostra pas los detalhs de color {source}.',
  'core.reason.video_bit_depth_unsupported': 'La video es de {source} bits. Aqueste aparelh legís fins a {device} bits.',
  'core.reason.video_hdr_format_unsupported': 'Aqueste aparelh legís pas la version HDR {source}.',
  'core.reason.video_size_unsupported': 'L\'imatge es tròp granda per aqueste aparelh.',
  'core.reason.video_frame_rate_unsupported': 'La video a {source} imatges per segond. Aqueste aparelh legís fins a {device}.',
  'core.reason.video_level_unsupported': 'La video es tròp pesanta per aqueste aparelh.',
  'core.reason.video_bitrate_unsupported': 'La video conten mai de donadas que lo aparelh pòt legir.',
  'core.reason.video_interlaced_unsupported': 'Aqueste aparelh legís pas las videos entrelaçadas.',
  'core.reason.screen_no_hdr': 'Aqueste ecran mostra pas l\'HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Aqueste ecran mostra pas {source}.',
  'core.reason.sound_version_unsupported': 'Aqueste aparelh legís pas aquesta version de l\'àudio {codec}.',
  'core.reason.sound_channels_unsupported': 'L\'àudio a {source} canals. Aqueste aparelh legís fins a {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Aqueste aparelh legís pas l\'àudio a {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Aqueste aparelh legís pas l\'àudio de {source} bits.',
  'core.reason.output_passthrough_unsupported': 'Vòstre enceinte o receptor accepta pas l\'àudio {source}.',
  'core.reason.output_channels_unsupported': 'La sortida àudio pòt gerir fins a {device} canals.',
  'core.reason.output_sample_rate_unsupported': 'La sortida àudio accepta pas {source} Hz.',
  'core.reason.video_property_unsupported': 'Aqueste aparelh legís pas aquesta video ({property}).',
  'core.reason.screen_property_unsupported': 'Aqueste ecran pòt pas mostrar aquesta video ({property}).',
  'core.reason.sound_property_unsupported': 'Aqueste aparelh legís pas aqueste àudio ({property}).',
  'core.reason.output_property_unsupported': 'La sortida àudio accepta pas aqueste àudio ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Aqueste lector legís pas {codec} dins aqueste tipe de fichièr.',
  'core.reason.video_combination_unsupported': 'Aqueste format e aquesta cadença d\'imatges juntas son tròp per aqueste aparelh.',
  'core.reason.sound_combination_unsupported': 'Aqueste aparelh legís pas aqueste àudio en aquesta forma.',
  'core.reason.measured_decode_error': 'Aquesta version s\'es arrestada sus aqueste aparelh.',
  'core.reason.measured_black_picture': 'Aquesta version a pas donat d\'imatge sus aqueste aparelh.',
  'core.reason.measured_no_sound': 'Aquesta version a pas donat de son sus aqueste aparelh.',
  'core.reason.device_hot': 'L\'aparelh es tròp caud per aquesta qualitat.',
  'core.reason.device_busy': 'L\'aparelh es tròp ocupat per aquesta qualitat.',
  'core.reason.power_saving': 'L\'economia d\'energia es activada.',
  'core.reason.low_memory': 'L\'aparelh a pas pro de memòria.',
  'core.reason.decoders_in_use': 'Una autra aplicacion legís una vidèo.',
  'core.reason.screen_hdcp_missing': 'Lo cable o l\'ecran autorizan pas la video protegida.',
  'core.reason.turned_off_by_user': 'Aquesta opcion es desactivada dins los paramètres.',
  'core.reason.output_in_use': 'Una autra aplicacion utiliza la sortida àudio.',
  'core.reason.line_too_slow': 'Vòstra connexion es tròp lenta per aquesta version.',
  'core.reason.system_says_smooth': 'Legís plan.',
  'core.reason.system_says_yes': 'Se pòt dobrir.',
  'core.reason.system_says_rough': 'Legís, mas pòt saccar.',
  'core.reason.no_decoder_chip': 'Legís sens circuit video, donc pòt saccar.',
  'core.reason.measured_smooth': 'Legiá plan sus aqueste aparelh abans.',
  'core.reason.measured_dropped_frames': 'Saquèt sus aqueste aparelh abans.',
  'core.reason.screen_shows_range': 'L\'ecran mostra lo contengut tal qual es.',
  'core.reason.screen_shows_base_range': 'L\'ecran mostra aquesta video HDR sens las donadas suplementàrias.',
  'core.reason.screen_range_mapped': 'L\'HDR es mostrat coma una color normala.',
  'core.reason.output_plays': 'L\'àudio se jòga.',
  'core.reason.output_passthrough': 'L\'àudio passa sens cambiar a vòstre receptor.',
  'core.reason.output_bit_perfect': 'L\'àudio es pas cambiat de cap manièra.',
  'core.reason.output_resampled': 'L\'àudio es convertit a una autra frequéncia d\'echantilhonatge.',
  'core.reason.output_downmixed': 'Lo surround es jogat amb mens de canals.',
  'core.reason.line_fits': 'Vòstra connexion es prou rapida.',
  'core.reason.system_no_answer': 'L\'aparelh a pas respondut. Tornam ensajar.',
  'core.reason.system_unreliable': 'La responsa de l\'aparelh es pas fisabla. Tornam ensajar.',
  'core.reason.source_value_missing': 'Una informacion sus aqueste fichièr manca. Tornam ensajar.',
  'core.reason.line_not_measured': 'La connexion es pas encara mesurada.',
  'core.reason.network_unreachable': 'Lo servidor es pas accessible.',
  'core.reason.source_missing': 'Aqueste fichièr es pas sul servidor ara.',
  'core.reason.source_corrupt': 'Aqueste fichièr es endomenjat.',
  'core.reason.source_protected': 'Aqueste fichièr es protegit contra la còpia.',
  'core.reason.access_denied': 'Avètz pas accès a aquò.',
  'core.reason.server_error': 'Lo servidor a un problèma.',
  'core.reason.server_busy': 'Lo servidor es ocupat amb d\'autres espectators.',
  'core.reason.server_cannot_make': 'Aqueste servidor pòt pas crear una autra version.',
  'core.reason.offer_stale': 'Lo fichièr a cambiat.',
  'core.reason.stopped_by_user': 'Arrestat.',
  'core.reason.engine_failed': 'Lo lector pòt pas aviar.',
  'core.reason.unexplained_error': 'Aquò se pòt pas legir aquí.',
  'core.reason.nothing_left': 'Cap de version d\'aquò se jòga pas aquí: {reason}.',
};

export default ocTranslations;
