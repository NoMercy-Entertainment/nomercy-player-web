// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Danish core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'da',
 *   translations: {
 *     ...defaultTranslations,
 *     da: daTranslations,
 *   },
 * });
 */
export const daTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Ingen internetforbindelse.',
  'core.network.timeout': 'Serveren er for længe om at svare.',
  'core.network.serverError': 'Serveren har problemer. Prøv igen om et øjeblik.',
  'core.network.notFound': 'Det indhold kunne ikke findes.',
  'core.network.rateLimited': 'For mange anmodninger. Venligst sænk farten.',

  // Auth
  'core.auth.unauthenticated': 'Log ind igen.',
  'core.auth.forbidden': 'Din konto har ikke adgang til dette indhold.',
  'core.auth.refreshFailed': 'Kunne ikke opfriske din session. Log ind igen.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Tryk eller klik et sted for at starte afspilning.',
  'core.policy.userGestureRequired': 'Tryk for at aktivere lyd.',
  'core.policy.pipDenied': 'Billede-i-billede er ikke tilladt i denne sammenhæng.',
  'core.policy.fullscreenDenied': 'Fuldskærm er ikke tilladt i denne sammenhæng.',
  'core.policy.wakeLockDenied': 'Skærmen kan blive mørkere under afspilning.',

  // Media
  'core.media.unsupported': 'Denne enhed kan ikke afspille dette format.',

  'core.player.problem': 'Afspilleren har et problem.',
  'core.subtitles.unavailable': 'Undertekster er ikke tilgængelige.',
  'core.cast.stopped': 'Casting er stoppet.',
  'core.cast.unavailable': 'Casting er ikke tilgængelig.',
  'core.cast.requestFailed': 'Cast-enheden kan ikke gennemføre denne anmodning.',
  'core.lyrics.unavailable': 'Sangteksten er ikke tilgængelig.',
  'core.policy.outputPickUnavailable': 'Lydudgangen kan ikke ændres på denne enhed.',
  'core.policy.audioOutputBlocked': 'Skift af lydudgang blev blokeret.',
  'core.policy.audioOutputPermissionDenied': 'Adgang til denne lydudgang blev nægtet.',
  'core.policy.audioOutputGone': 'Denne lydudgang er ikke længere tilgængelig.',
  'core.policy.audioOutputFailed': 'Lydudgangen kunne ikke ændres.',
  'core.policy.audioOutputTimeout': 'Lydudgangen svarede ikke i tide.',
  'core.media.video': 'Denne enhed afspiller ikke denne video.',
  'core.media.screen': 'Denne skærm kan ikke vise denne video.',
  'core.media.sound': 'Denne enhed afspiller ikke denne lyd.',
  'core.media.output': 'Dit lydudgang tager ikke denne lyd.',
  'core.media.decodeFailed': 'Afspilning mislykkedes — skifter til næste tilgængelige kilde.',
  'core.media.allDecodeFailed': 'Dette kan ikke afspilles her.',

  // DRM
  'core.drm.outputProtection': 'Dit display opfylder ikke beskyttelseskravene for dette indhold.',
  'core.drm.licenseFailed': 'Kunne ikke få en licens til dette indhold.',
  'core.drm.keySystemUnsupported': 'Denne enhed kan ikke afspille beskyttede filer.',

  // State / dev
  'core.state.queueEmpty': 'Der er intet i køen.',
  'core.state.notReady': 'Afspilleren er ikke klar endnu.',

  // A11y announcements
  'core.a11y.playing': 'Afspiller {title}',
  'core.a11y.paused': 'Pauseret',
  'core.a11y.stopped': 'Stoppet',
  'core.a11y.seeking': 'Søger til {time}',
  'core.a11y.trackChange': 'Afspiller nu {title}',
  'core.a11y.error': 'Der opstod en fejl under afspilning',
  'core.a11y.muted': 'Dæmpet',
  'core.a11y.unmuted': 'Lyd slået til',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Afspilning sat på pause — et andet faneblad afspilles nu.',
  'plugin.media-session.unsupported': 'OS-mediekontroller er ikke tilgængelige i denne browser.',

  // Årsager: enhed og skærm
  'core.reason.video_codec_missing': 'Denne enhed kan ikke afspille {codec}-video.',
  'core.reason.sound_codec_missing': 'Denne enhed kan ikke afspille {codec}-lyd.',
  'core.reason.container_unsupported': 'Denne afspiller åbner ikke {source}-filer.',
  'core.reason.video_profile_unsupported': 'Denne enhed afspiller ikke denne slags {codec}.',
  'core.reason.video_chroma_unsupported': 'Denne enhed viser ikke {source}-farvedetaljer.',
  'core.reason.video_bit_depth_unsupported': 'Videoen er {source}-bit. Denne enhed afspiller op til {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Denne enhed afspiller ikke HDR-version {source}.',
  'core.reason.video_size_unsupported': 'Billedet er for stort til denne enhed.',
  'core.reason.video_frame_rate_unsupported': 'Videoen har {source} billeder i sekundet. Denne enhed afspiller op til {device}.',
  'core.reason.video_level_unsupported': 'Videoen er for krævende til denne enhed.',
  'core.reason.video_bitrate_unsupported': 'Videoen indeholder flere data, end denne enhed kan læse.',
  'core.reason.video_interlaced_unsupported': 'Denne enhed afspiller ikke interlaced video.',
  'core.reason.screen_no_hdr': 'Denne skærm viser ikke HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Denne skærm viser ikke {source}.',
  'core.reason.sound_version_unsupported': 'Denne enhed afspiller ikke denne version af {codec}-lyd.',
  'core.reason.sound_channels_unsupported': 'Lyden har {source} kanaler. Denne enhed afspiller op til {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Denne enhed afspiller ikke lyd med {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Denne enhed afspiller ikke {source}-bit lyd.',
  'core.reason.output_passthrough_unsupported': 'Din højttaler eller modtager tager ikke {source}-lyd.',
  'core.reason.output_channels_unsupported': 'Dit lydudgang tager op til {device} kanaler.',
  'core.reason.output_sample_rate_unsupported': 'Dit lydudgang tager ikke {source} Hz.',
  'core.reason.video_property_unsupported': 'Denne enhed afspiller ikke denne video ({property}).',
  'core.reason.screen_property_unsupported': 'Denne skærm kan ikke vise denne video ({property}).',
  'core.reason.sound_property_unsupported': 'Denne enhed afspiller ikke denne lyd ({property}).',
  'core.reason.output_property_unsupported': 'Dit lydudgang tager ikke denne lyd ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Denne afspiller afspiller ikke {codec} i denne slags fil.',
  'core.reason.video_combination_unsupported': 'Denne størrelse og billedfrekvens sammen er for meget for denne enhed.',
  'core.reason.sound_combination_unsupported': 'Denne enhed afspiller ikke denne lyd i denne form.',

  // Årsager: målt på denne enhed
  'core.reason.measured_decode_error': 'Denne version stoppede på denne enhed.',
  'core.reason.measured_black_picture': 'Denne version viste intet billede på denne enhed.',
  'core.reason.measured_no_sound': 'Denne version gav ingen lyd på denne enhed.',

  // Årsager: lige nu
  'core.reason.device_hot': 'Enheden er for varm til denne kvalitet.',
  'core.reason.device_busy': 'Enheden er for travl til denne kvalitet.',
  'core.reason.power_saving': 'Energisparetilstand er slået til.',
  'core.reason.low_memory': 'Enheden har lidt hukommelse tilbage.',
  'core.reason.decoders_in_use': 'En anden app afspiller video.',
  'core.reason.screen_hdcp_missing': 'Kablet eller skærmen tillader ikke beskyttet video.',
  'core.reason.turned_off_by_user': 'Dette er slået fra i indstillingerne.',
  'core.reason.output_in_use': 'En anden app bruger lydudgangen.',
  'core.reason.line_too_slow': 'Din forbindelse er for langsom til denne version.',

  // Årsager: hvad der kan lade sig gøre
  'core.reason.system_says_smooth': 'Afspilles fint.',
  'core.reason.system_says_yes': 'Kan åbnes.',
  'core.reason.system_says_rough': 'Afspilles, men kan hakke.',
  'core.reason.no_decoder_chip': 'Afspilles uden videochip, så det kan hakke.',
  'core.reason.measured_smooth': 'Afspillede fint på denne enhed tidligere.',
  'core.reason.measured_dropped_frames': 'Hakkede på denne enhed tidligere.',
  'core.reason.screen_shows_range': 'Skærmen viser det, som det er.',
  'core.reason.screen_shows_base_range': 'Skærmen viser denne HDR-video uden de ekstra data.',
  'core.reason.screen_range_mapped': 'HDR vises som almindelig farve.',
  'core.reason.output_plays': 'Lyden afspilles.',
  'core.reason.output_passthrough': 'Lyden går uændret til din modtager.',
  'core.reason.output_bit_perfect': 'Lyden ændres slet ikke.',
  'core.reason.output_resampled': 'Lyden omregnes til en anden samplingfrekvens.',
  'core.reason.output_downmixed': 'Surround afspilles med færre kanaler.',
  'core.reason.line_fits': 'Din forbindelse er hurtig nok.',

  // Årsager: ukendt
  'core.reason.system_no_answer': 'Enheden svarede ikke. Vi prøver igen.',
  'core.reason.system_unreliable': 'Enhedens svar kan ikke stoles på. Vi prøver igen.',
  'core.reason.source_value_missing': 'En oplysning om denne fil mangler. Vi prøver igen.',
  'core.reason.line_not_measured': 'Forbindelsen er endnu ikke målt.',

  // Årsager: server og fil
  'core.reason.network_unreachable': 'Serveren kan ikke nås.',
  'core.reason.source_missing': 'Denne fil findes ikke på serveren nu.',
  'core.reason.source_corrupt': 'Denne fil er beskadiget.',
  'core.reason.source_protected': 'Denne fil er kopibeskyttet.',
  'core.reason.access_denied': 'Du har ikke adgang til dette.',
  'core.reason.server_error': 'Serveren har et problem.',
  'core.reason.server_busy': 'Serveren er optaget af andre seere.',
  'core.reason.server_cannot_make': 'Denne server kan ikke lave endnu en version.',
  'core.reason.offer_stale': 'Filen er ændret.',
  'core.reason.stopped_by_user': 'Stoppet.',
  'core.reason.engine_failed': 'Afspilleren kan ikke starte.',
  'core.reason.unexplained_error': 'Dette kan ikke afspilles her.',
  'core.reason.nothing_left': 'Ingen version af dette afspilles her: {reason}.',
};

export default daTranslations;
