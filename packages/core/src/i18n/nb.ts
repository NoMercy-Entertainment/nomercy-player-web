// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Norwegian Bokmål core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'nb',
 *   translations: {
 *     ...defaultTranslations,
 *     nb: nbTranslations,
 *   },
 * });
 */
export const nbTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Ingen internettforbindelse.',
  'core.network.timeout': 'Serveren bruker for lang tid på å svare.',
  'core.network.serverError': 'Serveren har problemer. Prøv igjen om en stund.',
  'core.network.notFound': 'Det innholdet kunne ikke finnes.',
  'core.network.rateLimited': 'For mange forespørsler. Vennligst reduser hastigheten.',

  // Auth
  'core.auth.unauthenticated': 'Logg inn på nytt.',
  'core.auth.forbidden': 'Kontoen din har ingen tilgang til dette innholdet.',
  'core.auth.refreshFailed': 'Kunne ikke oppdatere økten din. Logg inn igjen.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Trykk eller klikk hvor som helst for å starte avspilling.',
  'core.policy.userGestureRequired': 'Trykk for å aktivere lyd.',
  'core.policy.pipDenied': 'Bilde-i-bilde er ikke tillatt i denne konteksten.',
  'core.policy.fullscreenDenied': 'Fullskjerm er ikke tillatt i denne konteksten.',
  'core.policy.wakeLockDenied': 'Skjermen kan bli mørkere under avspilling.',

  // Media
  'core.media.unsupported': 'Denne enheten kan ikke spille av dette formatet.',

  'core.player.problem': 'Spilleren har et problem.',
  'core.subtitles.unavailable': 'Undertekster er ikke tilgjengelige.',
  'core.cast.stopped': 'Casting har stoppet.',
  'core.cast.unavailable': 'Casting er ikke tilgjengelig.',
  'core.cast.requestFailed': 'Cast-enheten kan ikke fullføre denne forespørselen.',
  'core.lyrics.unavailable': 'Sangteksten er ikke tilgjengelig.',
  'core.policy.outputPickUnavailable': 'Lydutgangen kan ikke endres på denne enheten.',
  'core.policy.audioOutputBlocked': 'Bytte av lydutgang ble blokkert.',
  'core.policy.audioOutputPermissionDenied': 'Tilgang til denne lydutgangen ble nektet.',
  'core.policy.audioOutputGone': 'Denne lydutgangen er ikke lenger tilgjengelig.',
  'core.policy.audioOutputFailed': 'Kunne ikke bytte lydutgang.',
  'core.policy.audioOutputTimeout': 'Lydutgangen svarte ikke i tide.',
  'core.media.video': 'Denne enheten spiller ikke av denne videoen.',
  'core.media.screen': 'Denne skjermen kan ikke vise denne videoen.',
  'core.media.sound': 'Denne enheten spiller ikke av denne lyden.',
  'core.media.output': 'Lydutgangen din tar ikke imot denne lyden.',
  'core.media.decodeFailed': 'Avspilling mislyktes — bytting til neste tilgjengelige kilde.',
  'core.media.allDecodeFailed': 'Dette kan ikke spilles av her.',

  // DRM
  'core.drm.outputProtection': 'Skjermen din oppfyller ikke beskyttelseskravene for dette innholdet.',
  'core.drm.licenseFailed': 'Kunne ikke få en lisens for dette innholdet.',
  'core.drm.keySystemUnsupported': 'Denne enheten kan ikke spille av beskyttede filer.',

  // State / dev
  'core.state.queueEmpty': 'Det er ingenting i køen.',
  'core.state.notReady': 'Avspilleren er ikke klar ennå.',

  // A11y announcements
  'core.a11y.playing': 'Spiller av {title}',
  'core.a11y.paused': 'Pausert',
  'core.a11y.stopped': 'Stoppet',
  'core.a11y.seeking': 'Søker til {time}',
  'core.a11y.trackChange': 'Spiller nå av {title}',
  'core.a11y.error': 'En feil oppstod under avspilling',
  'core.a11y.muted': 'Dempet',
  'core.a11y.unmuted': 'Lyd på',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Avspilling ble satt på pause — en annen fane spilles nå av.',
  'plugin.media-session.unsupported': 'OS-mediekontroller er ikke tilgjengelige i denne nettleseren.',
  'core.reason.video_codec_missing': 'Denne enheten kan ikke spille av {codec}-video.',
  'core.reason.sound_codec_missing': 'Denne enheten kan ikke spille av {codec}-lyd.',
  'core.reason.container_unsupported': 'Denne spilleren åpner ikke {source}-filer.',
  'core.reason.video_profile_unsupported': 'Denne enheten spiller ikke av denne typen {codec}.',
  'core.reason.video_chroma_unsupported': 'Denne enheten viser ikke {source}-fargedetaljer.',
  'core.reason.video_bit_depth_unsupported': 'Videoen er {source}-bit. Denne enheten spiller av opptil {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Denne enheten spiller ikke HDR-versjon {source}.',
  'core.reason.video_size_unsupported': 'Bildet er for stort for denne enheten.',
  'core.reason.video_frame_rate_unsupported': 'Videoen har {source} bilder per sekund. Denne enheten spiller av opptil {device}.',
  'core.reason.video_level_unsupported': 'Videoen er for krevende for denne enheten.',
  'core.reason.video_bitrate_unsupported': 'Videoen inneholder mer data enn denne enheten kan lese.',
  'core.reason.video_interlaced_unsupported': 'Denne enheten spiller ikke av interlaced video.',
  'core.reason.screen_no_hdr': 'Denne skjermen viser ikke HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Denne skjermen viser ikke {source}.',
  'core.reason.sound_version_unsupported': 'Denne enheten spiller ikke av denne versjonen av {codec}-lyd.',
  'core.reason.sound_channels_unsupported': 'Lyden har {source} kanaler. Denne enheten spiller av opptil {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Denne enheten spiller ikke lyd med {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Denne enheten spiller ikke av {source}-bit lyd.',
  'core.reason.output_passthrough_unsupported': 'Høyttaleren eller receiveren din tar ikke imot {source}-lyd.',
  'core.reason.output_channels_unsupported': 'Lydutgangen din takler opptil {device} kanaler.',
  'core.reason.output_sample_rate_unsupported': 'Lydutgangen din tar ikke imot {source} Hz.',
  'core.reason.video_property_unsupported': 'Denne enheten spiller ikke av denne videoen ({property}).',
  'core.reason.screen_property_unsupported': 'Denne skjermen kan ikke vise denne videoen ({property}).',
  'core.reason.sound_property_unsupported': 'Denne enheten spiller ikke av denne lyden ({property}).',
  'core.reason.output_property_unsupported': 'Lydutgangen din tar ikke imot denne lyden ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Denne spilleren spiller ikke av {codec} i denne filtypen.',
  'core.reason.video_combination_unsupported': 'Dette formatet og denne bildefrekvensen sammen er for mye for denne enheten.',
  'core.reason.sound_combination_unsupported': 'Denne enheten spiller ikke av denne lyden i denne formen.',
  'core.reason.measured_decode_error': 'Denne versjonen stoppet på denne enheten.',
  'core.reason.measured_black_picture': 'Denne versjonen ga ikke noe bilde på denne enheten.',
  'core.reason.measured_no_sound': 'Denne versjonen ga ingen lyd på denne enheten.',
  'core.reason.device_hot': 'Enheten er for varm for denne kvaliteten.',
  'core.reason.device_busy': 'Enheten er for opptatt for denne kvaliteten.',
  'core.reason.power_saving': 'Strømsparing er på.',
  'core.reason.low_memory': 'Enheten har for lite minne.',
  'core.reason.decoders_in_use': 'En annen app spiller av video.',
  'core.reason.screen_hdcp_missing': 'Kabelen eller skjermen tillater ikke beskyttet video.',
  'core.reason.turned_off_by_user': 'Dette er slått av i innstillingene.',
  'core.reason.output_in_use': 'En annen app bruker lydutgangen.',
  'core.reason.line_too_slow': 'Forbindelsen din er for treg for denne versjonen.',
  'core.reason.system_says_smooth': 'Spiller bra.',
  'core.reason.system_says_yes': 'Kan åpnes.',
  'core.reason.system_says_rough': 'Spiller, men kan hakke.',
  'core.reason.no_decoder_chip': 'Spiller uten videobrikke, så det kan hakke.',
  'core.reason.measured_smooth': 'Spilte bra på denne enheten tidligere.',
  'core.reason.measured_dropped_frames': 'Hakket på denne enheten tidligere.',
  'core.reason.screen_shows_range': 'Skjermen viser det slik det er.',
  'core.reason.screen_shows_base_range': 'Skjermen viser denne HDR-videoen uten de ekstra dataene.',
  'core.reason.screen_range_mapped': 'HDR vises som vanlig farge.',
  'core.reason.output_plays': 'Lyden spiller.',
  'core.reason.output_passthrough': 'Lyden går uendret til receiveren din.',
  'core.reason.output_bit_perfect': 'Lyden blir ikke endret i det hele tatt.',
  'core.reason.output_resampled': 'Lyden blir omgjort til en annen samplefrekvens.',
  'core.reason.output_downmixed': 'Surround spilles av med færre kanaler.',
  'core.reason.line_fits': 'Forbindelsen din er rask nok.',
  'core.reason.system_no_answer': 'Enheten svarte ikke. Vi prøver igjen.',
  'core.reason.system_unreliable': 'Svaret fra enheten kan ikke stoles på. Vi prøver igjen.',
  'core.reason.source_value_missing': 'En opplysning om denne filen mangler. Vi prøver igjen.',
  'core.reason.line_not_measured': 'Forbindelsen er ikke målt ennå.',
  'core.reason.network_unreachable': 'Serveren kan ikke nås.',
  'core.reason.source_missing': 'Denne filen ligger ikke på serveren nå.',
  'core.reason.source_corrupt': 'Denne filen er skadet.',
  'core.reason.source_protected': 'Denne filen er beskyttet mot kopiering.',
  'core.reason.access_denied': 'Du har ikke tilgang til dette.',
  'core.reason.server_error': 'Serveren har et problem.',
  'core.reason.server_busy': 'Serveren er opptatt med andre seere.',
  'core.reason.server_cannot_make': 'Denne serveren kan ikke lage en annen versjon.',
  'core.reason.offer_stale': 'Filen er endret.',
  'core.reason.stopped_by_user': 'Stoppet.',
  'core.reason.engine_failed': 'Spilleren kan ikke starte.',
  'core.reason.unexplained_error': 'Dette kan ikke spilles av her.',
  'core.reason.nothing_left': 'Ingen versjon av dette spiller her: {reason}.',
};

export default nbTranslations;
