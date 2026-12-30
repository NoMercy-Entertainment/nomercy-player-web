// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Slovenian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'sl',
 *   translations: {
 *     ...defaultTranslations,
 *     sl: slTranslations,
 *   },
 * });
 */
export const slTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Ni internetne povezave.',
  'core.network.timeout': 'Strežnik se prepočasi odziva.',
  'core.network.serverError': 'Strežnik ima težave. Poskusite ponovno čez trenutek.',
  'core.network.notFound': 'Te vsebine ni bilo mogoče najti.',
  'core.network.rateLimited': 'Premalo zahtevkov. Prosim, počakajte.',

  // Auth
  'core.auth.unauthenticated': 'Znova se prijavite.',
  'core.auth.forbidden': 'Vaš račun nima dostopa do te vsebine.',
  'core.auth.refreshFailed': 'Seje ni bilo mogoče osvežiti. Ponovno se prijavite.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Dotaknite se ali kliknite kjerkoli, da začnete predvajanje.',
  'core.policy.userGestureRequired': 'Dotaknite se za vključitev zvoka.',
  'core.policy.pipDenied': 'Slika v sliki ni dovoljena v tem kontekstu.',
  'core.policy.fullscreenDenied': 'Celozaslonski način ni dovoljen v tem kontekstu.',
  'core.policy.wakeLockDenied': 'Zaslon se lahko temni med predvajanjem.',

  // Media
  'core.media.unsupported': 'Ta naprava ne podpira te oblike zapisa.',

  'core.player.problem': 'Predvajalnik ima težavo.',
  'core.subtitles.unavailable': 'Podnapisi niso na voljo.',
  'core.cast.stopped': 'Predvajanje v drugi napravi se je ustavilo.',
  'core.cast.unavailable': 'Predvajanje v drugi napravi ni na voljo.',
  'core.cast.requestFailed': 'Sprejemna naprava ne more dokončati te zahteve.',
  'core.lyrics.unavailable': 'Besedilo pesmi ni na voljo.',
  'core.policy.outputPickUnavailable': 'Na tej napravi ni mogoče spremeniti zvočnega izhoda.',
  'core.policy.audioOutputBlocked': 'Sprememba zvočnega izhoda je bila blokirana.',
  'core.policy.audioOutputPermissionDenied': 'Dostop do tega zvočnega izhoda je bil zavrnjen.',
  'core.policy.audioOutputGone': 'Ta zvočni izhod ni več na voljo.',
  'core.policy.audioOutputFailed': 'Zvočnega izhoda ni bilo mogoče spremeniti.',
  'core.policy.audioOutputTimeout': 'Zvočni izhod se ni pravočasno odzval.',
  'core.media.video': 'Ta naprava ne predvaja tega videa.',
  'core.media.screen': 'Ta zaslon ne more prikazati tega videa.',
  'core.media.sound': 'Ta naprava ne predvaja tega zvoka.',
  'core.media.output': 'Vaš zvočni izhod ne sprejme tega zvoka.',
  'core.media.decodeFailed': 'Predvajanje je neuspešno — preklapljam na naslednji razpoložljiv vir.',
  'core.media.allDecodeFailed': 'Tega tukaj ni mogoče predvajati.',

  // DRM
  'core.drm.outputProtection': 'Vaš zaslon ne izpolnjuje zahtev za zaščito te vsebine.',
  'core.drm.licenseFailed': 'Licence za to vsebino ni bilo mogoče pridobiti.',
  'core.drm.keySystemUnsupported': 'Ta naprava ne predvaja zaščitenih datotek.',

  // State / dev
  'core.state.queueEmpty': 'V čakalni vrsti ni ničesar.',
  'core.state.notReady': 'Predvajalnik še ni pripravljen.',

  // A11y announcements
  'core.a11y.playing': 'Predvajanje {title}',
  'core.a11y.paused': 'Premor',
  'core.a11y.stopped': 'Ustavljeno',
  'core.a11y.seeking': 'Iskanje {time}',
  'core.a11y.trackChange': 'Sedaj predvajanje {title}',
  'core.a11y.error': 'Med predvajanjem je prišlo do napake',
  'core.a11y.muted': 'Utišano',
  'core.a11y.unmuted': 'Zvok prižgan',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Predvajanje je pauznirano — druga zavihek sedaj predvaja.',
  'plugin.media-session.unsupported': 'Kontrolniki medijev OS niso na voljo v tem brskalniku.',

  // Razlogi: naprava in zaslon
  'core.reason.video_codec_missing': 'Ta naprava ne more predvajati videa {codec}.',
  'core.reason.sound_codec_missing': 'Ta naprava ne more predvajati zvoka {codec}.',
  'core.reason.container_unsupported': 'Ta predvajalnik ne odpira datotek {source}.',
  'core.reason.video_profile_unsupported': 'Ta naprava ne predvaja te vrste {codec}.',
  'core.reason.video_chroma_unsupported': 'Ta naprava ne prikazuje barvnih podrobnosti {source}.',
  'core.reason.video_bit_depth_unsupported': 'Video ima {source}-bitno globino. Ta naprava predvaja do {device}-bitne.',
  'core.reason.video_hdr_format_unsupported': 'Ta naprava ne predvaja različice HDR {source}.',
  'core.reason.video_size_unsupported': 'Slika je za to napravo prevelika.',
  'core.reason.video_frame_rate_unsupported': 'Video ima {source} sličic na sekundo. Ta naprava predvaja do {device}.',
  'core.reason.video_level_unsupported': 'Video je za to napravo prezahteven.',
  'core.reason.video_bitrate_unsupported': 'Video vsebuje več podatkov, kot jih ta naprava lahko prebere.',
  'core.reason.video_interlaced_unsupported': 'Ta naprava ne predvaja prepletenega videa.',
  'core.reason.screen_no_hdr': 'Ta zaslon ne prikazuje HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Ta zaslon ne prikazuje {source}.',
  'core.reason.sound_version_unsupported': 'Ta naprava ne predvaja te različice zvoka {codec}.',
  'core.reason.sound_channels_unsupported': 'Zvok ima {source} kanalov. Ta naprava predvaja do {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Ta naprava ne predvaja zvoka s {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Ta naprava ne predvaja zvoka z {source}-bitno globino.',
  'core.reason.output_passthrough_unsupported': 'Vaš zvočnik ali sprejemnik ne sprejme zvoka {source}.',
  'core.reason.output_channels_unsupported': 'Vaš zvočni izhod sprejme do {device} kanalov.',
  'core.reason.output_sample_rate_unsupported': 'Vaš zvočni izhod ne sprejme {source} Hz.',
  'core.reason.video_property_unsupported': 'Ta naprava ne predvaja tega videa ({property}).',
  'core.reason.screen_property_unsupported': 'Ta zaslon ne more prikazati tega videa ({property}).',
  'core.reason.sound_property_unsupported': 'Ta naprava ne predvaja tega zvoka ({property}).',
  'core.reason.output_property_unsupported': 'Vaš zvočni izhod ne sprejme tega zvoka ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Ta predvajalnik ne predvaja {codec} v tej vrsti datoteke.',
  'core.reason.video_combination_unsupported': 'Ta velikost in ta hitrost sličic skupaj sta za to napravo preveč.',
  'core.reason.sound_combination_unsupported': 'Ta naprava ne predvaja tega zvoka v tej obliki.',

  // Razlogi: izmerjeno na tej napravi
  'core.reason.measured_decode_error': 'Ta različica se je na tej napravi ustavila.',
  'core.reason.measured_black_picture': 'Ta različica na tej napravi ni pokazala slike.',
  'core.reason.measured_no_sound': 'Ta različica na tej napravi ni dala zvoka.',

  // Razlogi: zdaj
  'core.reason.device_hot': 'Naprava je za to kakovost preveč vroča.',
  'core.reason.device_busy': 'Naprava je za to kakovost preveč zasedena.',
  'core.reason.power_saving': 'Varčevanje z energijo je vklopljeno.',
  'core.reason.low_memory': 'Naprava ima premalo pomnilnika.',
  'core.reason.decoders_in_use': 'Druga aplikacija predvaja videoposnetek.',
  'core.reason.screen_hdcp_missing': 'Kabel ali zaslon ne dovoljuje zaščitenega videa.',
  'core.reason.turned_off_by_user': 'Ta možnost je v nastavitvah izklopljena.',
  'core.reason.output_in_use': 'Druga aplikacija uporablja zvočni izhod.',
  'core.reason.line_too_slow': 'Vaša povezava je za to različico prepočasna.',

  // Razlogi: kar že deluje
  'core.reason.system_says_smooth': 'Predvaja se dobro.',
  'core.reason.system_says_yes': 'Lahko se odpre.',
  'core.reason.system_says_rough': 'Predvaja se, vendar se lahko zatika.',
  'core.reason.no_decoder_chip': 'Predvaja se brez video čipa, zato se lahko zatika.',
  'core.reason.measured_smooth': 'Na tej napravi se je prej predvajalo dobro.',
  'core.reason.measured_dropped_frames': 'Na tej napravi se je prej zatikalo.',
  'core.reason.screen_shows_range': 'Zaslon ga prikaže takšnega, kot je.',
  'core.reason.screen_shows_base_range': 'Zaslon prikaže ta HDR video brez dodatnih podatkov.',
  'core.reason.screen_range_mapped': 'HDR se prikaže kot običajna barva.',
  'core.reason.output_plays': 'Zvok se predvaja.',
  'core.reason.output_passthrough': 'Zvok gre do vašega sprejemnika nespremenjen.',
  'core.reason.output_bit_perfect': 'Zvok se sploh ne spreminja.',
  'core.reason.output_resampled': 'Zvok se pretvori v drugo vzorčno frekvenco.',
  'core.reason.output_downmixed': 'Surround se predvaja z manj kanali.',
  'core.reason.line_fits': 'Vaša povezava je dovolj hitra.',

  // Razlogi: neznano
  'core.reason.system_no_answer': 'Naprava ni odgovorila. Poskusimo.',
  'core.reason.system_unreliable': 'Odgovor naprave ni zanesljiv. Poskusimo.',
  'core.reason.source_value_missing': 'Manjka podatek o tej datoteki. Poskusimo.',
  'core.reason.line_not_measured': 'Povezava še ni izmerjena.',

  // Razlogi: strežnik in datoteka
  'core.reason.network_unreachable': 'Strežnik ni dosegljiv.',
  'core.reason.source_missing': 'Te datoteke zdaj ni na strežniku.',
  'core.reason.source_corrupt': 'Ta datoteka je poškodovana.',
  'core.reason.source_protected': 'Ta datoteka je zaščitena pred kopiranjem.',
  'core.reason.access_denied': 'Do tega nimate dostopa.',
  'core.reason.server_error': 'Strežnik ima težavo.',
  'core.reason.server_busy': 'Strežnik je zaseden z drugimi gledalci.',
  'core.reason.server_cannot_make': 'Ta strežnik ne more pripraviti druge različice.',
  'core.reason.offer_stale': 'Datoteka se je spremenila.',
  'core.reason.stopped_by_user': 'Ustavljeno.',
  'core.reason.engine_failed': 'Predvajalnika ni mogoče zagnati.',
  'core.reason.unexplained_error': 'Tega tukaj ni mogoče predvajati.',
  'core.reason.nothing_left': 'Nobena različica tega tukaj ne predvaja: {reason}.',
};

export default slTranslations;
