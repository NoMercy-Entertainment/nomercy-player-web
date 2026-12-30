// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Spanish core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'es',
 *   translations: {
 *     ...defaultTranslations,
 *     es: esTranslations,
 *   },
 * });
 */
export const esTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Sin conexión a Internet.',
  'core.network.timeout': 'El servidor tarda demasiado en responder.',
  'core.network.serverError': 'El servidor tiene problemas. Vuelve a intentarlo en un momento.',
  'core.network.notFound': 'Ese contenido no se pudo encontrar.',
  'core.network.rateLimited': 'Demasiadas solicitudes. Por favor reduce la velocidad.',

  // Auth
  'core.auth.unauthenticated': 'Vuelve a iniciar sesión.',
  'core.auth.forbidden': 'Tu cuenta no tiene acceso a este contenido.',
  'core.auth.refreshFailed': 'No se pudo actualizar tu sesión. Vuelve a iniciar sesión.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Toca o haz clic en cualquier lugar para iniciar la reproducción.',
  'core.policy.userGestureRequired': 'Toca para habilitar el audio.',
  'core.policy.pipDenied': 'La imagen dentro de imagen no está permitida en este contexto.',
  'core.policy.fullscreenDenied': 'Pantalla completa no está permitida en este contexto.',
  'core.policy.wakeLockDenied': 'La pantalla puede atenuarse durante la reproducción.',

  // Media
  'core.media.unsupported': 'Este dispositivo no admite este formato.',

  'core.player.problem': 'El reproductor tiene un problema.',
  'core.subtitles.unavailable': 'Los subtítulos no están disponibles.',
  'core.cast.stopped': 'La transmisión se ha detenido.',
  'core.cast.unavailable': 'No se puede transmitir a otro dispositivo.',
  'core.cast.requestFailed': 'El dispositivo receptor no puede completar esta solicitud.',
  'core.lyrics.unavailable': 'La letra no está disponible.',
  'core.policy.outputPickUnavailable': 'La salida de sonido no se puede cambiar en este dispositivo.',
  'core.policy.audioOutputBlocked': 'Se bloqueó el cambio de salida de sonido.',
  'core.policy.audioOutputPermissionDenied': 'Se denegó el permiso para usar esta salida de sonido.',
  'core.policy.audioOutputGone': 'Esta salida de sonido ya no está disponible.',
  'core.policy.audioOutputFailed': 'No se pudo cambiar la salida de sonido.',
  'core.policy.audioOutputTimeout': 'La salida de sonido no respondió a tiempo.',
  'core.media.video': 'Este dispositivo no reproduce este vídeo.',
  'core.media.screen': 'Esta pantalla no puede mostrar este vídeo.',
  'core.media.sound': 'Este dispositivo no reproduce este sonido.',
  'core.media.output': 'Tu salida de sonido no acepta este sonido.',
  'core.media.decodeFailed': 'Reproducción fallida — cambio a la siguiente fuente disponible.',
  'core.media.allDecodeFailed': 'Esto no se puede reproducir aquí.',

  // DRM
  'core.drm.outputProtection': 'Tu pantalla no cumple con los requisitos de protección para este contenido.',
  'core.drm.licenseFailed': 'No se pudo obtener una licencia para este contenido.',
  'core.drm.keySystemUnsupported': 'Este dispositivo no puede reproducir archivos protegidos.',

  // State / dev
  'core.state.queueEmpty': 'No hay nada en la cola.',
  'core.state.notReady': 'El reproductor no está listo aún.',

  // A11y announcements
  'core.a11y.playing': 'Reproducción {title}',
  'core.a11y.paused': 'Pausado',
  'core.a11y.stopped': 'Detenido',
  'core.a11y.seeking': 'Buscando a {time}',
  'core.a11y.trackChange': 'Ahora se está reproduciendo {title}',
  'core.a11y.error': 'Se produjo un error durante la reproducción',
  'core.a11y.muted': 'Silenciado',
  'core.a11y.unmuted': 'Sonido activado',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Reproducción pausada — otra pestaña se está reproduciendo ahora.',
  'plugin.media-session.unsupported': 'Los controles de medios del sistema operativo no están disponibles en este navegador.',

  // Motivos: dispositivo y pantalla
  'core.reason.video_codec_missing': 'Este dispositivo no puede reproducir vídeo {codec}.',
  'core.reason.sound_codec_missing': 'Este dispositivo no puede reproducir sonido {codec}.',
  'core.reason.container_unsupported': 'Este reproductor no abre archivos {source}.',
  'core.reason.video_profile_unsupported': 'Este dispositivo no reproduce este tipo de {codec}.',
  'core.reason.video_chroma_unsupported': 'Este dispositivo no muestra el detalle de color {source}.',
  'core.reason.video_bit_depth_unsupported': 'El vídeo es de {source} bits. Este dispositivo reproduce hasta {device} bits.',
  'core.reason.video_hdr_format_unsupported': 'Este dispositivo no reproduce la versión HDR {source}.',
  'core.reason.video_size_unsupported': 'La imagen es demasiado grande para este dispositivo.',
  'core.reason.video_frame_rate_unsupported': 'El vídeo tiene {source} fotogramas por segundo. Este dispositivo reproduce hasta {device}.',
  'core.reason.video_level_unsupported': 'El vídeo es demasiado exigente para este dispositivo.',
  'core.reason.video_bitrate_unsupported': 'El vídeo tiene más datos de los que este dispositivo puede leer.',
  'core.reason.video_interlaced_unsupported': 'Este dispositivo no reproduce vídeo entrelazado.',
  'core.reason.screen_no_hdr': 'Esta pantalla no muestra HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Esta pantalla no muestra {source}.',
  'core.reason.sound_version_unsupported': 'Este dispositivo no reproduce esta versión de sonido {codec}.',
  'core.reason.sound_channels_unsupported': 'El sonido tiene {source} canales. Este dispositivo reproduce hasta {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Este dispositivo no reproduce sonido a {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Este dispositivo no reproduce sonido de {source} bits.',
  'core.reason.output_passthrough_unsupported': 'Tu altavoz o receptor no acepta sonido {source}.',
  'core.reason.output_channels_unsupported': 'Tu salida de sonido acepta hasta {device} canales.',
  'core.reason.output_sample_rate_unsupported': 'Tu salida de sonido no acepta {source} Hz.',
  'core.reason.video_property_unsupported': 'Este dispositivo no reproduce este vídeo ({property}).',
  'core.reason.screen_property_unsupported': 'Esta pantalla no puede mostrar este vídeo ({property}).',
  'core.reason.sound_property_unsupported': 'Este dispositivo no reproduce este sonido ({property}).',
  'core.reason.output_property_unsupported': 'Tu salida de sonido no acepta este sonido ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Este reproductor no reproduce {codec} en este tipo de archivo.',
  'core.reason.video_combination_unsupported': 'Este tamaño y esta frecuencia de imagen juntos son demasiado para este dispositivo.',
  'core.reason.sound_combination_unsupported': 'Este dispositivo no reproduce este sonido en esta forma.',

  // Motivos: medido en este dispositivo
  'core.reason.measured_decode_error': 'Esta versión se detuvo en este dispositivo.',
  'core.reason.measured_black_picture': 'Esta versión no mostró imagen en este dispositivo.',
  'core.reason.measured_no_sound': 'Esta versión no dio sonido en este dispositivo.',

  // Motivos: ahora mismo
  'core.reason.device_hot': 'El dispositivo está demasiado caliente para esta calidad.',
  'core.reason.device_busy': 'El dispositivo está demasiado ocupado para esta calidad.',
  'core.reason.power_saving': 'El ahorro de energía está activado.',
  'core.reason.low_memory': 'El dispositivo tiene poca memoria.',
  'core.reason.decoders_in_use': 'Otra aplicación está reproduciendo vídeo.',
  'core.reason.screen_hdcp_missing': 'El cable o la pantalla no permiten vídeo protegido.',
  'core.reason.turned_off_by_user': 'Esta opción está desactivada en los ajustes.',
  'core.reason.output_in_use': 'Otra aplicación usa la salida de sonido.',
  'core.reason.line_too_slow': 'Tu conexión es demasiado lenta para esta versión.',

  // Motivos: lo que sí puede funcionar
  'core.reason.system_says_smooth': 'Se reproduce bien.',
  'core.reason.system_says_yes': 'Se puede abrir.',
  'core.reason.system_says_rough': 'Se reproduce, pero puede entrecortarse.',
  'core.reason.no_decoder_chip': 'Se reproduce sin chip de vídeo, así que puede entrecortarse.',
  'core.reason.measured_smooth': 'Antes se reprodujo bien en este dispositivo.',
  'core.reason.measured_dropped_frames': 'Antes se entrecortó en este dispositivo.',
  'core.reason.screen_shows_range': 'La pantalla lo muestra tal como es.',
  'core.reason.screen_shows_base_range': 'La pantalla muestra este vídeo HDR sin los datos extra.',
  'core.reason.screen_range_mapped': 'El HDR se muestra como color normal.',
  'core.reason.output_plays': 'El sonido se reproduce.',
  'core.reason.output_passthrough': 'El sonido llega a tu receptor sin cambios.',
  'core.reason.output_bit_perfect': 'El sonido no se cambia en absoluto.',
  'core.reason.output_resampled': 'El sonido se convierte a otra frecuencia de muestreo.',
  'core.reason.output_downmixed': 'El sonido envolvente se reproduce con menos canales.',
  'core.reason.line_fits': 'Tu conexión es lo bastante rápida.',

  // Motivos: desconocido
  'core.reason.system_no_answer': 'El dispositivo no respondió. Lo intentamos.',
  'core.reason.system_unreliable': 'La respuesta del dispositivo no es fiable. Lo intentamos.',
  'core.reason.source_value_missing': 'Falta un dato de este archivo. Lo intentamos.',
  'core.reason.line_not_measured': 'La conexión aún no se ha medido.',

  // Motivos: servidor y archivo
  'core.reason.network_unreachable': 'No se puede acceder al servidor.',
  'core.reason.source_missing': 'Este archivo ya no está en el servidor.',
  'core.reason.source_corrupt': 'Este archivo está dañado.',
  'core.reason.source_protected': 'Este archivo está protegido contra copias.',
  'core.reason.access_denied': 'No tienes acceso a esto.',
  'core.reason.server_error': 'El servidor tiene un problema.',
  'core.reason.server_busy': 'El servidor está ocupado con otros espectadores.',
  'core.reason.server_cannot_make': 'Este servidor no puede crear otra versión.',
  'core.reason.offer_stale': 'El archivo cambió.',
  'core.reason.stopped_by_user': 'Detenido.',
  'core.reason.engine_failed': 'El reproductor no puede iniciarse.',
  'core.reason.unexplained_error': 'Esto no se puede reproducir aquí.',
  'core.reason.nothing_left': 'Ninguna versión de esto se reproduce aquí: {reason}.',
};

export default esTranslations;
