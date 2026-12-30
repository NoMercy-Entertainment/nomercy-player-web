// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Dutch core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'nl',
 *   translations: {
 *     ...defaultTranslations,
 *     nl: nlTranslations,
 *   },
 * });
 */
export const nlTranslations: Record<string, string> = {
  // Netwerk
  'core.network.offline': 'Geen internetverbinding.',
  'core.network.timeout': 'De server reageert niet op tijd.',
  'core.network.serverError': 'De server heeft problemen. Probeer het over een moment opnieuw.',
  'core.network.notFound': 'Die inhoud kon niet worden gevonden.',
  'core.network.rateLimited': 'Te veel verzoeken. Probeer het zo dadelijk opnieuw.',

  // Authenticatie
  'core.auth.unauthenticated': 'Je moet opnieuw inloggen.',
  'core.auth.forbidden': 'Je account heeft geen toegang tot deze inhoud.',
  'core.auth.refreshFailed': 'Je sessie kon niet worden vernieuwd. Meld je opnieuw aan.',

  // Browserbeleid
  'core.policy.autoplayBlocked': 'Tik of klik ergens om het afspelen te starten.',
  'core.policy.userGestureRequired': 'Tik om audio in te schakelen.',
  'core.policy.pipDenied': 'Beeld-in-beeld is niet toegestaan in deze context.',
  'core.policy.fullscreenDenied': 'Volledig scherm is niet toegestaan in deze context.',
  'core.policy.wakeLockDenied': 'Het scherm kan dimmen tijdens het afspelen.',

  // Media
  'core.media.unsupported': 'Dit apparaat kan dit formaat niet afspelen.',

  'core.player.problem': 'De speler heeft een probleem.',
  'core.subtitles.unavailable': 'Ondertiteling is niet beschikbaar.',
  'core.cast.stopped': 'Het casten is gestopt.',
  'core.cast.unavailable': 'Casten is niet beschikbaar.',
  'core.cast.requestFailed': 'Het castapparaat kan dit verzoek niet uitvoeren.',
  'core.lyrics.unavailable': 'De songtekst is niet beschikbaar.',
  'core.policy.outputPickUnavailable': 'De geluidsuitgang kan op dit apparaat niet worden gewijzigd.',
  'core.policy.audioOutputBlocked': 'Het wisselen naar deze geluidsuitgang is geblokkeerd.',
  'core.policy.audioOutputPermissionDenied': 'Toegang tot deze geluidsuitgang is geweigerd.',
  'core.policy.audioOutputGone': 'Deze geluidsuitgang is niet meer beschikbaar.',
  'core.policy.audioOutputFailed': 'De geluidsuitgang kon niet worden gewijzigd.',
  'core.policy.audioOutputTimeout': 'De geluidsuitgang reageerde niet op tijd.',
  'core.media.video': 'Dit apparaat kan deze video niet afspelen.',
  'core.media.screen': 'Dit scherm kan deze video niet tonen.',
  'core.media.sound': 'Dit apparaat kan dit geluid niet afspelen.',
  'core.media.output': 'Je geluidsuitgang kan dit geluid niet afspelen.',
  'core.media.decodeFailed': 'Afspelen mislukt — overschakelen naar de volgende beschikbare bron.',
  'core.media.allDecodeFailed': 'Dit kan hier niet worden afgespeeld.',

  // DRM
  'core.drm.outputProtection': 'Je beeldscherm voldoet niet aan de beveiligingsvereisten voor deze inhoud.',
  'core.drm.licenseFailed': 'Kon geen licentie ophalen voor deze inhoud.',
  'core.drm.keySystemUnsupported': 'Dit apparaat kan geen beveiligde bestanden afspelen.',

  // Toestand / ontwikkeling
  'core.state.queueEmpty': 'De wachtrij is leeg.',
  'core.state.notReady': 'De speler is nog niet gereed.',

  // A11y aankondigingen
  'core.a11y.playing': '{title} wordt afgespeeld',
  'core.a11y.paused': 'Gepauzeerd',
  'core.a11y.stopped': 'Gestopt',
  'core.a11y.seeking': 'Doorspoelen naar {time}',
  'core.a11y.trackChange': 'Nu wordt afgespeeld: {title}',
  'core.a11y.error': 'Er is een fout opgetreden tijdens het afspelen',
  'core.a11y.muted': 'Gedempt',
  'core.a11y.unmuted': 'Dempen opgeheven',

  // Kit-plugin levenscyclus (consumentgericht)
  'plugin.tab-leader.lost': 'Afspelen gepauzeerd — een ander tabblad speelt nu af.',
  'plugin.media-session.unsupported': 'OS-mediabediening is niet beschikbaar in deze browser.',

  // Hoofdstukken
  'core.chapters.untitled': 'Hoofdstuk',

  // Redenen: apparaat en scherm
  'core.reason.video_codec_missing': 'Dit apparaat kan geen {codec}-video afspelen.',
  'core.reason.sound_codec_missing': 'Dit apparaat kan geen {codec}-geluid afspelen.',
  'core.reason.container_unsupported': 'Deze speler kan {source}-bestanden niet openen.',
  'core.reason.video_profile_unsupported': 'Dit apparaat kan dit soort {codec} niet afspelen.',
  'core.reason.video_chroma_unsupported': 'Dit apparaat kan video met {source}-kleurdetail niet afspelen.',
  'core.reason.video_bit_depth_unsupported': 'De video is {source}-bit. Dit apparaat speelt tot {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Dit apparaat kan HDR-versie {source} niet afspelen.',
  'core.reason.video_size_unsupported': 'Het beeld is te groot voor dit apparaat.',
  'core.reason.video_frame_rate_unsupported': 'De video heeft {source} beelden per seconde. Dit apparaat speelt tot {device}.',
  'core.reason.video_level_unsupported': 'De video is te zwaar voor dit apparaat.',
  'core.reason.video_bitrate_unsupported': 'De video bevat meer gegevens dan dit apparaat kan lezen.',
  'core.reason.video_interlaced_unsupported': 'Dit apparaat kan interlaced video niet afspelen.',
  'core.reason.screen_no_hdr': 'Dit scherm kan geen HDR tonen.',
  'core.reason.screen_hdr_format_unsupported': 'Dit scherm kan {source} niet tonen.',
  'core.reason.sound_version_unsupported': 'Dit apparaat kan deze versie van {codec}-geluid niet afspelen.',
  'core.reason.sound_channels_unsupported': 'Het geluid heeft {source} kanalen. Dit apparaat speelt tot {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Dit apparaat kan geluid van {source} Hz niet afspelen.',
  'core.reason.sound_bit_depth_unsupported': 'Dit apparaat kan {source}-bit geluid niet afspelen.',
  'core.reason.output_passthrough_unsupported': 'Je speaker of receiver kan {source}-geluid niet afspelen.',
  'core.reason.output_channels_unsupported': 'Je geluidsuitgang kan tot {device} kanalen aan.',
  'core.reason.output_sample_rate_unsupported': 'Je geluidsuitgang kan geluid van {source} Hz niet afspelen.',
  'core.reason.video_property_unsupported': 'Dit apparaat kan deze video niet afspelen ({property}).',
  'core.reason.screen_property_unsupported': 'Dit scherm kan deze video niet tonen ({property}).',
  'core.reason.sound_property_unsupported': 'Dit apparaat kan dit geluid niet afspelen ({property}).',
  'core.reason.output_property_unsupported': 'Je geluidsuitgang kan dit geluid niet afspelen ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Deze speler kan {codec} in dit soort bestand niet afspelen.',
  'core.reason.video_combination_unsupported': 'Dit formaat en deze beeldsnelheid samen zijn te veel voor dit apparaat.',
  'core.reason.sound_combination_unsupported': 'Dit apparaat kan dit geluid in deze vorm niet afspelen.',

  // Redenen: gemeten op dit apparaat
  'core.reason.measured_decode_error': 'Deze versie is op dit apparaat gestopt.',
  'core.reason.measured_black_picture': 'Deze versie gaf geen beeld op dit apparaat.',
  'core.reason.measured_no_sound': 'Deze versie gaf geen geluid op dit apparaat.',

  // Redenen: nu even
  'core.reason.device_hot': 'Het apparaat is te warm voor deze kwaliteit.',
  'core.reason.device_busy': 'Het apparaat is te druk voor deze kwaliteit.',
  'core.reason.power_saving': 'Energiebesparing staat aan.',
  'core.reason.low_memory': 'Het apparaat heeft te weinig geheugen.',
  'core.reason.decoders_in_use': 'Een andere app speelt een video af.',
  'core.reason.screen_hdcp_missing': 'De kabel of het scherm staat geen beveiligde video toe.',
  'core.reason.turned_off_by_user': 'Dit staat uit in de instellingen.',
  'core.reason.output_in_use': 'Een andere app gebruikt de geluidsuitgang.',
  'core.reason.line_too_slow': 'Je verbinding is te traag voor deze versie.',

  // Redenen: wat wel kan
  'core.reason.system_says_smooth': 'Speelt goed.',
  'core.reason.system_says_yes': 'Kan geopend worden.',
  'core.reason.system_says_rough': 'Speelt, maar kan haperen.',
  'core.reason.no_decoder_chip': 'Speelt zonder videochip, dus het kan haperen.',
  'core.reason.measured_smooth': 'Speelde eerder goed op dit apparaat.',
  'core.reason.measured_dropped_frames': 'Haperde eerder op dit apparaat.',
  'core.reason.screen_shows_range': 'Het scherm toont het zoals het is.',
  'core.reason.screen_shows_base_range': 'Het scherm toont deze HDR-video zonder de extra gegevens.',
  'core.reason.screen_range_mapped': 'HDR wordt als gewone kleur getoond.',
  'core.reason.output_plays': 'Het geluid speelt.',
  'core.reason.output_passthrough': 'Het geluid gaat onveranderd naar je receiver.',
  'core.reason.output_bit_perfect': 'Het geluid wordt helemaal niet veranderd.',
  'core.reason.output_resampled': 'Het geluid wordt omgezet naar een andere samplefrequentie.',
  'core.reason.output_downmixed': 'Surround wordt met minder kanalen afgespeeld.',
  'core.reason.line_fits': 'Je verbinding is snel genoeg.',

  // Redenen: onbekend
  'core.reason.system_no_answer': 'Het apparaat gaf geen antwoord. We proberen het.',
  'core.reason.system_unreliable': 'Het antwoord van het apparaat is niet te vertrouwen. We proberen het.',
  'core.reason.source_value_missing': 'Een gegeven over dit bestand ontbreekt. We proberen het.',
  'core.reason.line_not_measured': 'De verbinding is nog niet gemeten.',

  // Redenen: server en bestand
  'core.reason.network_unreachable': 'De server is niet bereikbaar.',
  'core.reason.source_missing': 'Dit bestand staat nu niet op de server.',
  'core.reason.source_corrupt': 'Dit bestand is beschadigd.',
  'core.reason.source_protected': 'Dit bestand is tegen kopiëren beveiligd.',
  'core.reason.access_denied': 'Je hebt hier geen toegang toe.',
  'core.reason.server_error': 'De server heeft een probleem.',
  'core.reason.server_busy': 'De server is druk met andere kijkers.',
  'core.reason.server_cannot_make': 'Deze server kan geen andere versie maken.',
  'core.reason.offer_stale': 'Het bestand is veranderd.',
  'core.reason.stopped_by_user': 'Gestopt.',
  'core.reason.engine_failed': 'De speler kan niet starten.',
  'core.reason.unexplained_error': 'Dit kan hier niet worden afgespeeld.',
  'core.reason.nothing_left': 'Geen enkele versie hiervan speelt hier: {reason}.',
};

export default nlTranslations;
