// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Galician core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'gl',
 *   translations: {
 *     ...defaultTranslations,
 *     gl: glTranslations,
 *   },
 * });
 */
export const glTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Sen conexión a Internet.',
  'core.network.timeout': 'O servidor tarda demasiado en responder.',
  'core.network.serverError': 'O servidor ten problemas. Inténteo de novo en un momento.',
  'core.network.notFound': 'Non se pudo atopar ese contido.',
  'core.network.rateLimited': 'Demasiadas solicitudes. Por favor, ralentice.',

  // Auth
  'core.auth.unauthenticated': 'Inicia sesión de novo.',
  'core.auth.forbidden': 'A túa conta non ten acceso a este contido.',
  'core.auth.refreshFailed': 'Non se pudo actualizar a súa sesión. Inicie sesión de novo.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Toque ou faga clic en calquera lugar para iniciar a reprodución.',
  'core.policy.userGestureRequired': 'Toque para activar o son.',
  'core.policy.pipDenied': 'A imaxe en imaxe non está permitida neste contexto.',
  'core.policy.fullscreenDenied': 'A pantalla completa non está permitida neste contexto.',
  'core.policy.wakeLockDenied': 'A pantalla pode escurecerse durante a reprodución.',

  // Media
  'core.media.unsupported': 'Este dispositivo non admite este formato.',

  'core.player.problem': 'O reprodutor ten un problema.',
  'core.subtitles.unavailable': 'Os subtítulos non están dispoñibles.',
  'core.cast.stopped': 'A transmisión detívose.',
  'core.cast.unavailable': 'Non se pode transmitir a outro dispositivo.',
  'core.cast.requestFailed': 'O dispositivo receptor non pode completar esta solicitude.',
  'core.lyrics.unavailable': 'A letra non está dispoñible.',
  'core.policy.outputPickUnavailable': 'Non se pode cambiar a saída de son neste dispositivo.',
  'core.policy.audioOutputBlocked': 'Bloqueouse o cambio de saída de son.',
  'core.policy.audioOutputPermissionDenied': 'Denegouse o permiso para usar esta saída de son.',
  'core.policy.audioOutputGone': 'Esta saída de son xa non está dispoñible.',
  'core.policy.audioOutputFailed': 'Non se puido cambiar a saída de son.',
  'core.policy.audioOutputTimeout': 'A saída de son non respondeu a tempo.',
  'core.media.video': 'Este dispositivo non reproduce este vídeo.',
  'core.media.screen': 'Esta pantalla non pode mostrar este vídeo.',
  'core.media.sound': 'Este dispositivo non reproduce este son.',
  'core.media.output': 'A súa saída de son non acepta este son.',
  'core.media.decodeFailed': 'Reprodución fallida — cambio á seguinte fonte dispoñible.',
  'core.media.allDecodeFailed': 'Isto non se pode reproducir aquí.',

  // DRM
  'core.drm.outputProtection': 'A túa pantalla non cumpre os requisitos de protección para este contido.',
  'core.drm.licenseFailed': 'Non se pudo obter unha licencia para este contido.',
  'core.drm.keySystemUnsupported': 'Este dispositivo non pode reproducir ficheiros protexidos.',

  // State / dev
  'core.state.queueEmpty': 'Non hai nada na cola.',
  'core.state.notReady': 'O reproductor aínda non está listo.',

  // A11y announcements
  'core.a11y.playing': 'Reproducindo {title}',
  'core.a11y.paused': 'Pausado',
  'core.a11y.stopped': 'Detido',
  'core.a11y.seeking': 'Buscando a {time}',
  'core.a11y.trackChange': 'Reproducindo {title} agora',
  'core.a11y.error': 'Produciuse un erro durante a reprodución',
  'core.a11y.muted': 'Silenciado',
  'core.a11y.unmuted': 'Son activado',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Reprodución pausada — outro separador está reproducindo agora.',
  'plugin.media-session.unsupported': 'Os controis de medios do SO non están dispoñibles neste navegador.',

  // Motivos: dispositivo e pantalla
  'core.reason.video_codec_missing': 'Este dispositivo non pode reproducir vídeo {codec}.',
  'core.reason.sound_codec_missing': 'Este dispositivo non pode reproducir son {codec}.',
  'core.reason.container_unsupported': 'Este reprodutor non abre ficheiros {source}.',
  'core.reason.video_profile_unsupported': 'Este dispositivo non reproduce este tipo de {codec}.',
  'core.reason.video_chroma_unsupported': 'Este dispositivo non mostra o detalle de cor {source}.',
  'core.reason.video_bit_depth_unsupported': 'O vídeo é de {source} bits. Este dispositivo reproduce ata {device} bits.',
  'core.reason.video_hdr_format_unsupported': 'Este dispositivo non reproduce a versión HDR {source}.',
  'core.reason.video_size_unsupported': 'A imaxe é demasiado grande para este dispositivo.',
  'core.reason.video_frame_rate_unsupported': 'O vídeo ten {source} fotogramas por segundo. Este dispositivo reproduce ata {device}.',
  'core.reason.video_level_unsupported': 'O vídeo é demasiado esixente para este dispositivo.',
  'core.reason.video_bitrate_unsupported': 'O vídeo ten máis datos dos que este dispositivo pode ler.',
  'core.reason.video_interlaced_unsupported': 'Este dispositivo non reproduce vídeo entrelazado.',
  'core.reason.screen_no_hdr': 'Esta pantalla non mostra HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Esta pantalla non mostra {source}.',
  'core.reason.sound_version_unsupported': 'Este dispositivo non reproduce esta versión do son {codec}.',
  'core.reason.sound_channels_unsupported': 'O son ten {source} canles. Este dispositivo reproduce ata {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Este dispositivo non reproduce son a {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Este dispositivo non reproduce son de {source} bits.',
  'core.reason.output_passthrough_unsupported': 'O seu altofalante ou receptor non acepta son {source}.',
  'core.reason.output_channels_unsupported': 'A súa saída de son acepta ata {device} canles.',
  'core.reason.output_sample_rate_unsupported': 'A súa saída de son non acepta {source} Hz.',
  'core.reason.video_property_unsupported': 'Este dispositivo non reproduce este vídeo ({property}).',
  'core.reason.screen_property_unsupported': 'Esta pantalla non pode mostrar este vídeo ({property}).',
  'core.reason.sound_property_unsupported': 'Este dispositivo non reproduce este son ({property}).',
  'core.reason.output_property_unsupported': 'A súa saída de son non acepta este son ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Este reprodutor non reproduce {codec} neste tipo de ficheiro.',
  'core.reason.video_combination_unsupported': 'Este tamaño e esta taxa de fotogramas xuntos son demasiado para este dispositivo.',
  'core.reason.sound_combination_unsupported': 'Este dispositivo non reproduce este son nesta forma.',

  // Motivos: medido neste dispositivo
  'core.reason.measured_decode_error': 'Esta versión detívose neste dispositivo.',
  'core.reason.measured_black_picture': 'Esta versión non mostrou imaxe neste dispositivo.',
  'core.reason.measured_no_sound': 'Esta versión non deu son neste dispositivo.',

  // Motivos: agora mesmo
  'core.reason.device_hot': 'O dispositivo está demasiado quente para esta calidade.',
  'core.reason.device_busy': 'O dispositivo está demasiado ocupado para esta calidade.',
  'core.reason.power_saving': 'O aforro de enerxía está activado.',
  'core.reason.low_memory': 'O dispositivo ten pouca memoria.',
  'core.reason.decoders_in_use': 'Outra aplicación está reproducindo vídeo.',
  'core.reason.screen_hdcp_missing': 'O cable ou a pantalla non permiten vídeo protexido.',
  'core.reason.turned_off_by_user': 'Esta opción está desactivada nos axustes.',
  'core.reason.output_in_use': 'Outra aplicación usa a saída de son.',
  'core.reason.line_too_slow': 'A súa conexión é demasiado lenta para esta versión.',

  // Motivos: o que si pode funcionar
  'core.reason.system_says_smooth': 'Reprodúcese ben.',
  'core.reason.system_says_yes': 'Pódese abrir.',
  'core.reason.system_says_rough': 'Reprodúcese, pero pode entrecortarse.',
  'core.reason.no_decoder_chip': 'Reprodúcese sen chip de vídeo, así que pode entrecortarse.',
  'core.reason.measured_smooth': 'Antes reproducíase ben neste dispositivo.',
  'core.reason.measured_dropped_frames': 'Antes entrecortábase neste dispositivo.',
  'core.reason.screen_shows_range': 'A pantalla amósao tal como é.',
  'core.reason.screen_shows_base_range': 'A pantalla amosa este vídeo HDR sen os datos extra.',
  'core.reason.screen_range_mapped': 'O HDR amósase como cor normal.',
  'core.reason.output_plays': 'O son reprodúcese.',
  'core.reason.output_passthrough': 'O son vai ao seu receptor sen cambios.',
  'core.reason.output_bit_perfect': 'O son non se cambia en absoluto.',
  'core.reason.output_resampled': 'O son convértese a outra frecuencia de mostraxe.',
  'core.reason.output_downmixed': 'O envolvente reprodúcese con menos canles.',
  'core.reason.line_fits': 'A súa conexión é suficientemente rápida.',

  // Motivos: descoñecido
  'core.reason.system_no_answer': 'O dispositivo non respondeu. Probamos de novo.',
  'core.reason.system_unreliable': 'A resposta do dispositivo non é fiable. Probamos de novo.',
  'core.reason.source_value_missing': 'Falta un dato deste ficheiro. Probamos de novo.',
  'core.reason.line_not_measured': 'A conexión aínda non se mediu.',

  // Motivos: servidor e ficheiro
  'core.reason.network_unreachable': 'Non se pode acceder ao servidor.',
  'core.reason.source_missing': 'Este ficheiro xa non está no servidor.',
  'core.reason.source_corrupt': 'Este ficheiro está danado.',
  'core.reason.source_protected': 'Este ficheiro está protexido contra copias.',
  'core.reason.access_denied': 'Non ten acceso a isto.',
  'core.reason.server_error': 'O servidor ten un problema.',
  'core.reason.server_busy': 'O servidor está ocupado con outros espectadores.',
  'core.reason.server_cannot_make': 'Este servidor non pode crear outra versión.',
  'core.reason.offer_stale': 'O ficheiro cambiou.',
  'core.reason.stopped_by_user': 'Detido.',
  'core.reason.engine_failed': 'O reprodutor non pode iniciarse.',
  'core.reason.unexplained_error': 'Isto non se pode reproducir aquí.',
  'core.reason.nothing_left': 'Ningunha versión disto se reproduce aquí: {reason}.',
};

export default glTranslations;
