// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Norwegian Nynorsk core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'nn',
 *   translations: {
 *     ...defaultTranslations,
 *     nn: nnTranslations,
 *   },
 * });
 */
export const nnTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Ingen internetttilkopling.',
  'core.network.timeout': 'Tenaren brukar for lang tid på å svare.',
  'core.network.serverError': 'Serveren har problem. Prøv igjen om ei stund.',
  'core.network.notFound': 'Innhaldet kunne ikkje finnast.',
  'core.network.rateLimited': 'For mange førespurnader. Venlegt sakta ned.',

  // Auth
  'core.auth.unauthenticated': 'Logg inn på nytt.',
  'core.auth.forbidden': 'Kontoen din har ikkje tilgang til dette innhaldet.',
  'core.auth.refreshFailed': 'Kunne ikkje oppdatera økta di. Logg inn att.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Trykk eller klikk nokestad for å starta spelingen.',
  'core.policy.userGestureRequired': 'Trykk for å slå på lyd.',
  'core.policy.pipDenied': 'Bilete i bilete er ikkje tillate i denne samanhengen.',
  'core.policy.fullscreenDenied': 'Fullskjerm er ikkje tillate i denne samanhengen.',
  'core.policy.wakeLockDenied': 'Skjermen kan bli mørkare under spelingen.',

  // Media
  'core.media.unsupported': 'Denne eininga kan ikkje spele av dette formatet.',

  'core.player.problem': 'Spelaren har eit problem.',
  'core.subtitles.unavailable': 'Undertekstar er ikkje tilgjengelege.',
  'core.cast.stopped': 'Casting har stoppa.',
  'core.cast.unavailable': 'Casting er ikkje tilgjengeleg.',
  'core.cast.requestFailed': 'Cast-eininga kan ikkje fullføre denne førespurnaden.',
  'core.lyrics.unavailable': 'Songteksten er ikkje tilgjengeleg.',
  'core.policy.outputPickUnavailable': 'Lydutgangen kan ikkje endrast på denne eininga.',
  'core.policy.audioOutputBlocked': 'Byte av lydutgang vart blokkert.',
  'core.policy.audioOutputPermissionDenied': 'Tilgang til denne lydutgangen vart nekta.',
  'core.policy.audioOutputGone': 'Denne lydutgangen er ikkje lenger tilgjengeleg.',
  'core.policy.audioOutputFailed': 'Klarte ikkje å byte lydutgang.',
  'core.policy.audioOutputTimeout': 'Lydutgangen svara ikkje i tide.',
  'core.media.video': 'Denne eininga spelar ikkje av denne videoen.',
  'core.media.screen': 'Denne skjermen kan ikkje vise denne videoen.',
  'core.media.sound': 'Denne eininga spelar ikkje av denne lyden.',
  'core.media.output': 'Lydutgangen din tek ikkje imot denne lyden.',
  'core.media.decodeFailed': 'Spelingen feil - byter til den neste tilgjengelege kjelden.',
  'core.media.allDecodeFailed': 'Dette kan ikkje spelast av her.',

  // DRM
  'core.drm.outputProtection': 'Skjermen din oppfyller ikkje vernekrava for dette innhaldet.',
  'core.drm.licenseFailed': 'Kunne ikkje få ei lisens for dette innhaldet.',
  'core.drm.keySystemUnsupported': 'Denne eininga kan ikkje spele av verna filer.',

  // State / dev
  'core.state.queueEmpty': 'Det er ingenting i køen.',
  'core.state.notReady': 'Spelaren er ikkje klar endå.',

  // A11y announcements
  'core.a11y.playing': 'Spelar av {title}',
  'core.a11y.paused': 'Pausert',
  'core.a11y.stopped': 'Stansa',
  'core.a11y.seeking': 'Søkjer til {time}',
  'core.a11y.trackChange': 'Spelar no av {title}',
  'core.a11y.error': 'Ein feil oppstod under spelingen',
  'core.a11y.muted': 'Dempet',
  'core.a11y.unmuted': 'Lyd på',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Spelingen vart pausa — ein annan fane spelar no av.',
  'plugin.media-session.unsupported': 'OS-mediekontrollar er ikkje tilgjengelege i denne nettlesaren.',
  'core.reason.video_codec_missing': 'Denne eininga kan ikkje spele av {codec}-video.',
  'core.reason.sound_codec_missing': 'Denne eininga kan ikkje spele av {codec}-lyd.',
  'core.reason.container_unsupported': 'Denne spelaren opnar ikkje {source}-filer.',
  'core.reason.video_profile_unsupported': 'Denne eininga spelar ikkje av denne typen {codec}.',
  'core.reason.video_chroma_unsupported': 'Denne eininga viser ikkje {source}-fargedetaljar.',
  'core.reason.video_bit_depth_unsupported': 'Videoen er {source}-bit. Denne eininga spelar av opp til {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Denne eininga spelar ikkje HDR-versjon {source}.',
  'core.reason.video_size_unsupported': 'Biletet er for stort for denne eininga.',
  'core.reason.video_frame_rate_unsupported': 'Videoen har {source} bilete per sekund. Denne eininga spelar av opp til {device}.',
  'core.reason.video_level_unsupported': 'Videoen er for krevjande for denne eininga.',
  'core.reason.video_bitrate_unsupported': 'Videoen inneheld meir data enn denne eininga kan lese.',
  'core.reason.video_interlaced_unsupported': 'Denne eininga spelar ikkje av interlaced video.',
  'core.reason.screen_no_hdr': 'Denne skjermen viser ikkje HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Denne skjermen viser ikkje {source}.',
  'core.reason.sound_version_unsupported': 'Denne eininga spelar ikkje av denne versjonen av {codec}-lyd.',
  'core.reason.sound_channels_unsupported': 'Lyden har {source} kanalar. Denne eininga spelar av opp til {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Denne eininga spelar ikkje lyd med {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Denne eininga spelar ikkje av {source}-bit lyd.',
  'core.reason.output_passthrough_unsupported': 'Høgtalaren eller receiveren din tek ikkje imot {source}-lyd.',
  'core.reason.output_channels_unsupported': 'Lydutgangen din tek opp til {device} kanalar.',
  'core.reason.output_sample_rate_unsupported': 'Lydutgangen din tek ikkje imot {source} Hz.',
  'core.reason.video_property_unsupported': 'Denne eininga spelar ikkje av denne videoen ({property}).',
  'core.reason.screen_property_unsupported': 'Denne skjermen kan ikkje vise denne videoen ({property}).',
  'core.reason.sound_property_unsupported': 'Denne eininga spelar ikkje av denne lyden ({property}).',
  'core.reason.output_property_unsupported': 'Lydutgangen din tek ikkje imot denne lyden ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Denne spelaren spelar ikkje {codec} i denne filtypen.',
  'core.reason.video_combination_unsupported': 'Dette formatet og denne biletefrekvensen saman er for mykje for denne eininga.',
  'core.reason.sound_combination_unsupported': 'Denne eininga spelar ikkje av denne lyden i denne forma.',
  'core.reason.measured_decode_error': 'Denne versjonen stoppa på denne eininga.',
  'core.reason.measured_black_picture': 'Denne versjonen gav ikkje noko bilete på denne eininga.',
  'core.reason.measured_no_sound': 'Denne versjonen gav ingen lyd på denne eininga.',
  'core.reason.device_hot': 'Eininga er for varm for denne kvaliteten.',
  'core.reason.device_busy': 'Eininga er for oppteken for denne kvaliteten.',
  'core.reason.power_saving': 'Straumsparing er på.',
  'core.reason.low_memory': 'Eininga har for lite minne.',
  'core.reason.decoders_in_use': 'Ein annan app spelar av video.',
  'core.reason.screen_hdcp_missing': 'Kabelen eller skjermen tillet ikkje verna video.',
  'core.reason.turned_off_by_user': 'Dette er slått av i innstillingane.',
  'core.reason.output_in_use': 'Ein annan app brukar lydutgangen.',
  'core.reason.line_too_slow': 'Tilkoplinga di er for sein for denne versjonen.',
  'core.reason.system_says_smooth': 'Speler godt.',
  'core.reason.system_says_yes': 'Kan opnast.',
  'core.reason.system_says_rough': 'Speler, men kan hakke.',
  'core.reason.no_decoder_chip': 'Speler utan videobrikke, så det kan hakke.',
  'core.reason.measured_smooth': 'Spela godt på denne eininga tidlegare.',
  'core.reason.measured_dropped_frames': 'Hakka på denne eininga tidlegare.',
  'core.reason.screen_shows_range': 'Skjermen viser det slik det er.',
  'core.reason.screen_shows_base_range': 'Skjermen viser denne HDR-videoen utan dei ekstra data.',
  'core.reason.screen_range_mapped': 'HDR blir vist som vanleg farge.',
  'core.reason.output_plays': 'Lyden spelar.',
  'core.reason.output_passthrough': 'Lyden går uendra til receiveren din.',
  'core.reason.output_bit_perfect': 'Lyden blir ikkje endra i det heile.',
  'core.reason.output_resampled': 'Lyden blir omgjord til ei anna samplefrekvens.',
  'core.reason.output_downmixed': 'Surround blir spela av med færre kanalar.',
  'core.reason.line_fits': 'Tilkoplinga di er rask nok.',
  'core.reason.system_no_answer': 'Eininga svara ikkje. Vi prøver igjen.',
  'core.reason.system_unreliable': 'Svaret frå eininga kan ikkje stolast på. Vi prøver igjen.',
  'core.reason.source_value_missing': 'Ein opplysing om denne fila manglar. Vi prøver igjen.',
  'core.reason.line_not_measured': 'Tilkoplinga er ikkje målt enno.',
  'core.reason.network_unreachable': 'Serveren kan ikkje nåast.',
  'core.reason.source_missing': 'Denne fila ligg ikkje på serveren no.',
  'core.reason.source_corrupt': 'Denne fila er skada.',
  'core.reason.source_protected': 'Denne fila er verna mot kopiering.',
  'core.reason.access_denied': 'Du har ikkje tilgang til dette.',
  'core.reason.server_error': 'Tenaren har eit problem.',
  'core.reason.server_busy': 'Serveren er oppteken med andre sjåarar.',
  'core.reason.server_cannot_make': 'Denne serveren kan ikkje lage ei anna versjon.',
  'core.reason.offer_stale': 'Fila er endra.',
  'core.reason.stopped_by_user': 'Stoppa.',
  'core.reason.engine_failed': 'Spelaren kan ikkje starte.',
  'core.reason.unexplained_error': 'Dette kan ikkje spelast av her.',
  'core.reason.nothing_left': 'Ingen versjon av dette speler her: {reason}.',
};

export default nnTranslations;
