// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * German core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'de',
 *   translations: {
 *     ...defaultTranslations,
 *     de: deTranslations,
 *   },
 * });
 */
export const deTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Keine Internetverbindung.',
  'core.network.timeout': 'Der Server braucht zu lange zum Antworten.',
  'core.network.serverError': 'Der Server hat Probleme. Versuchen Sie es in einem Moment erneut.',
  'core.network.notFound': 'Dieser Inhalt konnte nicht gefunden werden.',
  'core.network.rateLimited': 'Zu viele Anfragen. Bitte verlangsamen Sie.',

  // Auth
  'core.auth.unauthenticated': 'Bitte melden Sie sich erneut an.',
  'core.auth.forbidden': 'Ihr Konto hat keinen Zugriff auf diesen Inhalt.',
  'core.auth.refreshFailed': 'Ihre Sitzung konnte nicht aktualisiert werden. Melden Sie sich erneut an.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Tippen oder klicken Sie überall, um die Wiedergabe zu starten.',
  'core.policy.userGestureRequired': 'Tippen Sie, um Audio zu aktivieren.',
  'core.policy.pipDenied': 'Bild-in-Bild ist in diesem Kontext nicht zulässig.',
  'core.policy.fullscreenDenied': 'Vollbildmodus ist in diesem Kontext nicht zulässig.',
  'core.policy.wakeLockDenied': 'Der Bildschirm kann sich während der Wiedergabe verdunkeln.',

  // Media
  'core.media.unsupported': 'Dieses Gerät kann dieses Format nicht abspielen.',

  'core.player.problem': 'Der Player hat ein Problem.',
  'core.subtitles.unavailable': 'Untertitel sind nicht verfügbar.',
  'core.cast.stopped': 'Die Übertragung wurde beendet.',
  'core.cast.unavailable': 'Die Übertragung auf ein anderes Gerät ist nicht verfügbar.',
  'core.cast.requestFailed': 'Das Empfangsgerät kann diese Anfrage nicht abschließen.',
  'core.lyrics.unavailable': 'Der Liedtext ist nicht verfügbar.',
  'core.policy.outputPickUnavailable': 'Die Audioausgabe lässt sich auf diesem Gerät nicht ändern.',
  'core.policy.audioOutputBlocked': 'Der Wechsel der Audioausgabe wurde blockiert.',
  'core.policy.audioOutputPermissionDenied': 'Der Zugriff auf diese Audioausgabe wurde verweigert.',
  'core.policy.audioOutputGone': 'Diese Audioausgabe ist nicht mehr verfügbar.',
  'core.policy.audioOutputFailed': 'Die Audioausgabe konnte nicht geändert werden.',
  'core.policy.audioOutputTimeout': 'Die Audioausgabe hat nicht rechtzeitig reagiert.',
  'core.media.video': 'Dieses Gerät spielt dieses Video nicht ab.',
  'core.media.screen': 'Dieser Bildschirm kann dieses Video nicht zeigen.',
  'core.media.sound': 'Dieses Gerät spielt dieses Audio nicht ab.',
  'core.media.output': 'Ihr Audioausgang nimmt dieses Audio nicht an.',
  'core.media.decodeFailed': 'Wiedergabe fehlgeschlagen — Wechsel zur nächsten verfügbaren Quelle.',
  'core.media.allDecodeFailed': 'Das lässt sich hier nicht abspielen.',

  // DRM
  'core.drm.outputProtection': 'Ihre Anzeige erfüllt nicht die Schutzanforderungen für diesen Inhalt.',
  'core.drm.licenseFailed': 'Konnte keine Lizenz für diesen Inhalt erhalten.',
  'core.drm.keySystemUnsupported': 'Dieses Gerät kann geschützte Dateien nicht abspielen.',

  // State / dev
  'core.state.queueEmpty': 'Es gibt nichts in der Warteschlange.',
  'core.state.notReady': 'Der Player ist noch nicht bereit.',

  // A11y announcements
  'core.a11y.playing': 'Wiedergabe {title}',
  'core.a11y.paused': 'Pausiert',
  'core.a11y.stopped': 'Gestoppt',
  'core.a11y.seeking': 'Suche zu {time}',
  'core.a11y.trackChange': 'Jetzt wird {title} abgespielt',
  'core.a11y.error': 'Während der Wiedergabe ist ein Fehler aufgetreten',
  'core.a11y.muted': 'Stummgeschaltet',
  'core.a11y.unmuted': 'Stummschaltung aufgehoben',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Wiedergabe angehalten — ein anderes Tab wird jetzt abgespielt.',
  'plugin.media-session.unsupported': 'OS-Mediensteuerungen sind in diesem Browser nicht verfügbar.',

  // Gründe: Gerät und Bildschirm
  'core.reason.video_codec_missing': 'Dieses Gerät kann kein {codec}-Video abspielen.',
  'core.reason.sound_codec_missing': 'Dieses Gerät kann kein {codec}-Audio abspielen.',
  'core.reason.container_unsupported': 'Dieser Player öffnet keine {source}-Dateien.',
  'core.reason.video_profile_unsupported': 'Dieses Gerät spielt diese Art von {codec} nicht ab.',
  'core.reason.video_chroma_unsupported': 'Dieses Gerät zeigt keine {source}-Farbdetails an.',
  'core.reason.video_bit_depth_unsupported': 'Das Video hat {source} Bit. Dieses Gerät spielt bis zu {device} Bit ab.',
  'core.reason.video_hdr_format_unsupported': 'Dieses Gerät spielt die HDR-Version {source} nicht ab.',
  'core.reason.video_size_unsupported': 'Das Bild ist für dieses Gerät zu groß.',
  'core.reason.video_frame_rate_unsupported': 'Das Video hat {source} Bilder pro Sekunde. Dieses Gerät spielt bis zu {device} ab.',
  'core.reason.video_level_unsupported': 'Das Video ist für dieses Gerät zu anspruchsvoll.',
  'core.reason.video_bitrate_unsupported': 'Das Video enthält mehr Daten, als dieses Gerät lesen kann.',
  'core.reason.video_interlaced_unsupported': 'Dieses Gerät spielt kein Zeilensprung-Video ab.',
  'core.reason.screen_no_hdr': 'Dieser Bildschirm zeigt kein HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Dieser Bildschirm zeigt {source} nicht.',
  'core.reason.sound_version_unsupported': 'Dieses Gerät spielt diese Version von {codec}-Audio nicht ab.',
  'core.reason.sound_channels_unsupported': 'Der Ton hat {source} Kanäle. Dieses Gerät spielt bis zu {device} ab.',
  'core.reason.sound_sample_rate_unsupported': 'Dieses Gerät spielt kein Audio mit {source} Hz ab.',
  'core.reason.sound_bit_depth_unsupported': 'Dieses Gerät spielt kein {source}-Bit-Audio ab.',
  'core.reason.output_passthrough_unsupported': 'Ihr Lautsprecher oder Receiver nimmt kein {source}-Audio an.',
  'core.reason.output_channels_unsupported': 'Ihr Audioausgang nimmt bis zu {device} Kanäle an.',
  'core.reason.output_sample_rate_unsupported': 'Ihr Audioausgang nimmt kein {source} Hz an.',
  'core.reason.video_property_unsupported': 'Dieses Gerät spielt dieses Video nicht ab ({property}).',
  'core.reason.screen_property_unsupported': 'Dieser Bildschirm kann dieses Video nicht zeigen ({property}).',
  'core.reason.sound_property_unsupported': 'Dieses Gerät spielt dieses Audio nicht ab ({property}).',
  'core.reason.output_property_unsupported': 'Ihr Audioausgang nimmt dieses Audio nicht an ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Dieser Player spielt {codec} in dieser Dateiart nicht ab.',
  'core.reason.video_combination_unsupported': 'Diese Größe und Bildrate zusammen sind für dieses Gerät zu viel.',
  'core.reason.sound_combination_unsupported': 'Dieses Gerät spielt dieses Audio in dieser Form nicht ab.',

  // Gründe: auf diesem Gerät gemessen
  'core.reason.measured_decode_error': 'Diese Version ist auf diesem Gerät abgebrochen.',
  'core.reason.measured_black_picture': 'Diese Version zeigte auf diesem Gerät kein Bild.',
  'core.reason.measured_no_sound': 'Diese Version gab auf diesem Gerät keinen Ton aus.',

  // Gründe: gerade jetzt
  'core.reason.device_hot': 'Das Gerät ist für diese Qualität zu warm.',
  'core.reason.device_busy': 'Das Gerät ist für diese Qualität zu beschäftigt.',
  'core.reason.power_saving': 'Energiesparmodus ist aktiv.',
  'core.reason.low_memory': 'Das Gerät hat wenig Speicher.',
  'core.reason.decoders_in_use': 'Eine andere App spielt gerade ein Video ab.',
  'core.reason.screen_hdcp_missing': 'Das Kabel oder der Bildschirm erlaubt geschützte Videos nicht.',
  'core.reason.turned_off_by_user': 'Diese Funktion ist in den Einstellungen ausgeschaltet.',
  'core.reason.output_in_use': 'Eine andere App nutzt den Audioausgang.',
  'core.reason.line_too_slow': 'Ihre Verbindung ist für diese Version zu langsam.',

  // Gründe: was trotzdem geht
  'core.reason.system_says_smooth': 'Läuft gut.',
  'core.reason.system_says_yes': 'Kann geöffnet werden.',
  'core.reason.system_says_rough': 'Läuft, kann aber ruckeln.',
  'core.reason.no_decoder_chip': 'Läuft ohne Videochip und kann deshalb ruckeln.',
  'core.reason.measured_smooth': 'Lief auf diesem Gerät schon einmal gut.',
  'core.reason.measured_dropped_frames': 'Ruckelte auf diesem Gerät schon einmal.',
  'core.reason.screen_shows_range': 'Der Bildschirm zeigt es so, wie es ist.',
  'core.reason.screen_shows_base_range': 'Der Bildschirm zeigt dieses HDR-Video ohne die zusätzlichen Daten.',
  'core.reason.screen_range_mapped': 'HDR wird als normale Farbe gezeigt.',
  'core.reason.output_plays': 'Der Ton wird abgespielt.',
  'core.reason.output_passthrough': 'Der Ton geht unverändert an Ihren Receiver.',
  'core.reason.output_bit_perfect': 'Der Ton wird überhaupt nicht verändert.',
  'core.reason.output_resampled': 'Der Ton wird auf eine andere Abtastrate umgerechnet.',
  'core.reason.output_downmixed': 'Surround wird mit weniger Kanälen abgespielt.',
  'core.reason.line_fits': 'Ihre Verbindung ist schnell genug.',

  // Gründe: unbekannt
  'core.reason.system_no_answer': 'Das Gerät hat nicht geantwortet. Wir versuchen es.',
  'core.reason.system_unreliable': 'Die Antwort des Geräts ist nicht verlässlich. Wir versuchen es.',
  'core.reason.source_value_missing': 'Eine Angabe zu dieser Datei fehlt. Wir versuchen es.',
  'core.reason.line_not_measured': 'Die Verbindung wurde noch nicht gemessen.',

  // Gründe: Server und Datei
  'core.reason.network_unreachable': 'Der Server ist nicht erreichbar.',
  'core.reason.source_missing': 'Diese Datei ist im Moment nicht auf dem Server.',
  'core.reason.source_corrupt': 'Diese Datei ist beschädigt.',
  'core.reason.source_protected': 'Diese Datei ist kopiergeschützt.',
  'core.reason.access_denied': 'Sie haben keinen Zugriff darauf.',
  'core.reason.server_error': 'Der Server hat ein Problem.',
  'core.reason.server_busy': 'Der Server ist mit anderen Zuschauern beschäftigt.',
  'core.reason.server_cannot_make': 'Dieser Server kann keine weitere Version erstellen.',
  'core.reason.offer_stale': 'Die Datei hat sich geändert.',
  'core.reason.stopped_by_user': 'Gestoppt.',
  'core.reason.engine_failed': 'Der Player kann nicht starten.',
  'core.reason.unexplained_error': 'Das lässt sich hier nicht abspielen.',
  'core.reason.nothing_left': 'Keine Version davon läuft hier: {reason}.',
};

export default deTranslations;
