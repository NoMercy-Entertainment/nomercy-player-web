// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Italian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'it',
 *   translations: {
 *     ...defaultTranslations,
 *     it: itTranslations,
 *   },
 * });
 */
export const itTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Nessuna connessione Internet.',
  'core.network.timeout': 'Il server impiega troppo tempo a rispondere.',
  'core.network.serverError': 'Il server ha problemi. Riprova tra un momento.',
  'core.network.notFound': 'Quel contenuto non è stato trovato.',
  'core.network.rateLimited': 'Troppe richieste. Per favore rallenta.',

  // Auth
  'core.auth.unauthenticated': 'Accedi di nuovo.',
  'core.auth.forbidden': 'Il tuo account non ha accesso a questo contenuto.',
  'core.auth.refreshFailed': 'Non è stato possibile aggiornare la tua sessione. Accedi di nuovo.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Tocca o fai clic ovunque per iniziare la riproduzione.',
  'core.policy.userGestureRequired': 'Tocca per abilitare l\'audio.',
  'core.policy.pipDenied': 'Immagine nell\'immagine non è consentita in questo contesto.',
  'core.policy.fullscreenDenied': 'Lo schermo intero non è consentito in questo contesto.',
  'core.policy.wakeLockDenied': 'Lo schermo potrebbe oscurarsi durante la riproduzione.',

  // Media
  'core.media.unsupported': 'Questo dispositivo non supporta questo formato.',

  'core.player.problem': 'Il lettore ha un problema.',
  'core.subtitles.unavailable': 'I sottotitoli non sono disponibili.',
  'core.cast.stopped': 'La trasmissione si è interrotta.',
  'core.cast.unavailable': 'La trasmissione a un altro dispositivo non è disponibile.',
  'core.cast.requestFailed': 'Il dispositivo ricevente non può completare questa richiesta.',
  'core.lyrics.unavailable': 'Il testo del brano non è disponibile.',
  'core.policy.outputPickUnavailable': 'Su questo dispositivo non è possibile cambiare l\'uscita audio.',
  'core.policy.audioOutputBlocked': 'Il cambio dell’uscita audio è stato bloccato.',
  'core.policy.audioOutputPermissionDenied': 'L’accesso a questa uscita audio è stato negato.',
  'core.policy.audioOutputGone': 'Questa uscita audio non è più disponibile.',
  'core.policy.audioOutputFailed': 'Impossibile cambiare l’uscita audio.',
  'core.policy.audioOutputTimeout': 'L’uscita audio non ha risposto in tempo.',
  'core.media.video': 'Questo dispositivo non riproduce questo video.',
  'core.media.screen': 'Questo schermo non può mostrare questo video.',
  'core.media.sound': 'Questo dispositivo non riproduce questo audio.',
  'core.media.output': 'La tua uscita audio non accetta questo audio.',
  'core.media.decodeFailed': 'Riproduzione non riuscita — passaggio alla prossima fonte disponibile.',
  'core.media.allDecodeFailed': 'Qui la riproduzione non è possibile.',

  // DRM
  'core.drm.outputProtection': 'Il tuo display non soddisfa i requisiti di protezione per questo contenuto.',
  'core.drm.licenseFailed': 'Non è stato possibile ottenere una licenza per questo contenuto.',
  'core.drm.keySystemUnsupported': 'Questo dispositivo non può riprodurre file protetti.',

  // State / dev
  'core.state.queueEmpty': 'Non c\'è nulla in coda.',
  'core.state.notReady': 'Il lettore non è ancora pronto.',

  // Motivi: dispositivo e schermo
  'core.reason.video_codec_missing': 'Questo dispositivo non può riprodurre video {codec}.',
  'core.reason.sound_codec_missing': 'Questo dispositivo non può riprodurre audio {codec}.',
  'core.reason.container_unsupported': 'Questo lettore non apre i file {source}.',
  'core.reason.video_profile_unsupported': 'Questo dispositivo non riproduce questo tipo di {codec}.',
  'core.reason.video_chroma_unsupported': 'Questo dispositivo non riproduce il dettaglio colore {source}.',
  'core.reason.video_bit_depth_unsupported': 'Il video è a {source} bit. Questo dispositivo arriva a {device} bit.',
  'core.reason.video_hdr_format_unsupported': 'Questo dispositivo non riproduce la versione HDR {source}.',
  'core.reason.video_size_unsupported': 'L\'immagine è troppo grande per questo dispositivo.',
  'core.reason.video_frame_rate_unsupported': 'Il video ha {source} fotogrammi al secondo. Questo dispositivo arriva a {device}.',
  'core.reason.video_level_unsupported': 'Il video è troppo pesante per questo dispositivo.',
  'core.reason.video_bitrate_unsupported': 'Il video contiene più dati di quanti questo dispositivo possa leggere.',
  'core.reason.video_interlaced_unsupported': 'Questo dispositivo non riproduce video interlacciato.',
  'core.reason.screen_no_hdr': 'Questo schermo non mostra l\'HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Questo schermo non mostra {source}.',
  'core.reason.sound_version_unsupported': 'Questo dispositivo non riproduce questa versione dell\'audio {codec}.',
  'core.reason.sound_channels_unsupported': 'L\'audio ha {source} canali. Questo dispositivo arriva a {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Questo dispositivo non riproduce audio a {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Questo dispositivo non riproduce audio a {source} bit.',
  'core.reason.output_passthrough_unsupported': 'Il tuo altoparlante o ricevitore non accetta l\'audio {source}.',
  'core.reason.output_channels_unsupported': 'La tua uscita audio accetta fino a {device} canali.',
  'core.reason.output_sample_rate_unsupported': 'La tua uscita audio non accetta {source} Hz.',
  'core.reason.video_property_unsupported': 'Questo dispositivo non riproduce questo video ({property}).',
  'core.reason.screen_property_unsupported': 'Questo schermo non può mostrare questo video ({property}).',
  'core.reason.sound_property_unsupported': 'Questo dispositivo non riproduce questo audio ({property}).',
  'core.reason.output_property_unsupported': 'La tua uscita audio non accetta questo audio ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Questo lettore non riproduce {codec} in questo tipo di file.',
  'core.reason.video_combination_unsupported': 'Questa dimensione e questa frequenza insieme sono troppo per questo dispositivo.',
  'core.reason.sound_combination_unsupported': 'Questo dispositivo non riproduce questo audio in questa forma.',
  'core.reason.measured_decode_error': 'Questa versione si è fermata su questo dispositivo.',
  'core.reason.measured_black_picture': 'Questa versione non ha mostrato immagini su questo dispositivo.',
  'core.reason.measured_no_sound': 'Questa versione non ha dato audio su questo dispositivo.',
  'core.reason.device_hot': 'Il dispositivo è troppo caldo per questa qualità.',
  'core.reason.device_busy': 'Il dispositivo è troppo occupato per questa qualità.',
  'core.reason.power_saving': 'Il risparmio energetico è attivo.',
  'core.reason.low_memory': 'Il dispositivo ha poca memoria.',
  'core.reason.decoders_in_use': 'Un\'altra app sta riproducendo un video.',
  'core.reason.screen_hdcp_missing': 'Il cavo o lo schermo non consente video protetti.',
  'core.reason.turned_off_by_user': 'Questa opzione è disattivata nelle impostazioni.',
  'core.reason.output_in_use': 'Un\'altra app sta usando l\'uscita audio.',
  'core.reason.line_too_slow': 'La tua connessione è troppo lenta per questa versione.',
  'core.reason.system_says_smooth': 'Si riproduce bene.',
  'core.reason.system_says_yes': 'Si può aprire.',
  'core.reason.system_says_rough': 'Si riproduce, ma può andare a scatti.',
  'core.reason.no_decoder_chip': 'Si riproduce senza un chip video, quindi può andare a scatti.',
  'core.reason.measured_smooth': 'In passato si è riprodotto bene su questo dispositivo.',
  'core.reason.measured_dropped_frames': 'In passato è andato a scatti su questo dispositivo.',
  'core.reason.screen_shows_range': 'Lo schermo lo mostra così com\'è.',
  'core.reason.screen_shows_base_range': 'Lo schermo mostra questo video HDR senza i dati aggiuntivi.',
  'core.reason.screen_range_mapped': 'L\'HDR è mostrato con colori normali.',
  'core.reason.output_plays': 'L\'audio si riproduce.',
  'core.reason.output_passthrough': 'L\'audio arriva intatto al tuo ricevitore.',
  'core.reason.output_bit_perfect': 'L\'audio non viene modificato in alcun modo.',
  'core.reason.output_resampled': 'L\'audio viene convertito a un\'altra frequenza di campionamento.',
  'core.reason.output_downmixed': 'L\'audio surround viene riprodotto su meno canali.',
  'core.reason.line_fits': 'La tua connessione è abbastanza veloce.',
  'core.reason.system_no_answer': 'Il dispositivo non ha risposto. Proviamo lo stesso.',
  'core.reason.system_unreliable': 'La risposta del dispositivo non è affidabile. Proviamo lo stesso.',
  'core.reason.source_value_missing': 'Manca un dato su questo file. Proviamo lo stesso.',
  'core.reason.line_not_measured': 'La connessione non è ancora stata misurata.',
  'core.reason.network_unreachable': 'Il server non è raggiungibile.',
  'core.reason.source_missing': 'Questo file al momento non è sul server.',
  'core.reason.source_corrupt': 'Questo file è danneggiato.',
  'core.reason.source_protected': 'Questo file è protetto da copia.',
  'core.reason.access_denied': 'Non hai accesso a questo contenuto.',
  'core.reason.server_error': 'Il server ha un problema.',
  'core.reason.server_busy': 'Il server è occupato con altri spettatori.',
  'core.reason.server_cannot_make': 'Questo server non può creare un\'altra versione.',
  'core.reason.offer_stale': 'Il file è cambiato.',
  'core.reason.stopped_by_user': 'Fermato.',
  'core.reason.engine_failed': 'Il lettore non si avvia.',
  'core.reason.unexplained_error': 'Qui la riproduzione non è possibile.',
  'core.reason.nothing_left': 'Nessuna versione di questo contenuto si riproduce qui: {reason}.',

  // A11y announcements
  'core.a11y.playing': 'Riproduzione {title}',
  'core.a11y.paused': 'In pausa',
  'core.a11y.stopped': 'Fermato',
  'core.a11y.seeking': 'Ricerca su {time}',
  'core.a11y.trackChange': 'Riproduzione {title}',
  'core.a11y.error': 'Si è verificato un errore durante la riproduzione',
  'core.a11y.muted': 'Silenziato',
  'core.a11y.unmuted': 'Audio attivato',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Riproduzione sospesa — un\'altra scheda sta riproducendo.',
  'plugin.media-session.unsupported': 'I controlli media del sistema operativo non sono disponibili in questo browser.',
};

export default itTranslations;
