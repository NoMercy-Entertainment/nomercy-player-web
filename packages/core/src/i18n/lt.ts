// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Lithuanian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'lt',
 *   translations: {
 *     ...defaultTranslations,
 *     lt: ltTranslations,
 *   },
 * });
 */
export const ltTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Nėra interneto ryšio.',
  'core.network.timeout': 'Serveris atsako per lėtai.',
  'core.network.serverError': 'Serveris turi problemų. Bandykite vėl po kurio laiko.',
  'core.network.notFound': 'Šio turinio nepavyko rasti.',
  'core.network.rateLimited': 'Per daug prašymų. Prašome sulėtinti.',

  // Auth
  'core.auth.unauthenticated': 'Prisijunkite iš naujo.',
  'core.auth.forbidden': 'Jūsų paskyra neturi prieigos prie šio turinio.',
  'core.auth.refreshFailed': 'Nepavyko atnaujinti jūsų sesijos. Prisijunkite iš naujo.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Palieskite arba spustelėkite bet kurioje vietoje, kad pradėtumėte atkūrimą.',
  'core.policy.userGestureRequired': 'Palieskite, norėdami įjungti garsą.',
  'core.policy.pipDenied': 'Nuotrauka nuotraukoje šiame kontekste neleistina.',
  'core.policy.fullscreenDenied': 'Pilnas ekranas šiame kontekste neleistinas.',
  'core.policy.wakeLockDenied': 'Atkūrimo metu ekranas gali parusvėti.',

  // Media
  'core.media.unsupported': 'Šis įrenginys nepalaiko šio formato.',

  'core.player.problem': 'Leistuve kilo problema.',
  'core.subtitles.unavailable': 'Subtitrai nepasiekiami.',
  'core.cast.stopped': 'Perdavimas sustojo.',
  'core.cast.unavailable': 'Perduoti į kitą įrenginį negalima.',
  'core.cast.requestFailed': 'Priimantis įrenginys negali įvykdyti šios užklausos.',
  'core.lyrics.unavailable': 'Dainos žodžiai nepasiekiami.',
  'core.policy.outputPickUnavailable': 'Šiame įrenginyje negalima pakeisti garso išvesties.',
  'core.policy.audioOutputBlocked': 'Garso išvesties keitimas užblokuotas.',
  'core.policy.audioOutputPermissionDenied': 'Leidimas naudoti šią garso išvestį nesuteiktas.',
  'core.policy.audioOutputGone': 'Ši garso išvestis nebepasiekiama.',
  'core.policy.audioOutputFailed': 'Nepavyko pakeisti garso išvesties.',
  'core.policy.audioOutputTimeout': 'Garso išvestis laiku neatsakė.',
  'core.media.video': 'Šis įrenginys neatkuria šio vaizdo.',
  'core.media.screen': 'Šis ekranas negali rodyti šio vaizdo.',
  'core.media.sound': 'Šis įrenginys neatkuria šio garso.',
  'core.media.output': 'Jūsų garso išvestis nepriima šio garso.',
  'core.media.decodeFailed': 'Atkūrimas nepavyko — perjungimas į kitą prieinamą šaltinį.',
  'core.media.allDecodeFailed': 'Čia to paleisti negalima.',

  // DRM
  'core.drm.outputProtection': 'Jūsų ekranas neatitinka šio turinio apsaugos reikalavimų.',
  'core.drm.licenseFailed': 'Nepavyko gauti šio turinio licencijos.',
  'core.drm.keySystemUnsupported': 'Šis įrenginys neatkuria apsaugotų failų.',

  // State / dev
  'core.state.queueEmpty': 'Eilėje nėra nieko.',
  'core.state.notReady': 'Grotuvas dar nėra paruoštas.',

  // A11y announcements
  'core.a11y.playing': '{title} atkūrimas',
  'core.a11y.paused': 'Pauzuota',
  'core.a11y.stopped': 'Sustabdyta',
  'core.a11y.seeking': 'Ieško {time}',
  'core.a11y.trackChange': 'Dabar atkūrima {title}',
  'core.a11y.error': 'Atkūrimo metu įvyko klaida',
  'core.a11y.muted': 'Nutildyta',
  'core.a11y.unmuted': 'Garsas įjungtas',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Atkūrimas sustabdytas — kita skirtukas dabar atkūrinama.',
  'plugin.media-session.unsupported': 'OS medijos valdikliai nėra pasiekiami šioje naršyklėje.',

  'core.reason.video_codec_missing': 'Šis įrenginys negali atkurti {codec} vaizdo.',
  'core.reason.sound_codec_missing': 'Šis įrenginys negali atkurti {codec} garso.',
  'core.reason.container_unsupported': 'Šis grotuvas neatidaro {source} failų.',
  'core.reason.video_profile_unsupported': 'Šis įrenginys neatkuria tokio tipo {codec}.',
  'core.reason.video_chroma_unsupported': 'Šis įrenginys nerodo {source} spalvų detalių.',
  'core.reason.video_bit_depth_unsupported': 'Vaizdo gylis – {source} bitai. Šis įrenginys atkuria iki {device} bitų.',
  'core.reason.video_hdr_format_unsupported': 'Šis įrenginys neatkuria HDR versijos {source}.',
  'core.reason.video_size_unsupported': 'Vaizdas per didelis šiam įrenginiui.',
  'core.reason.video_frame_rate_unsupported': 'Vaizdo kadrų dažnis – {source} kadrai per sekundę. Šis įrenginys atkuria iki {device}.',
  'core.reason.video_level_unsupported': 'Vaizdas per sudėtingas šiam įrenginiui.',
  'core.reason.video_bitrate_unsupported': 'Vaizdo duomenų srautas didesnis, nei šis įrenginys gali nuskaityti.',
  'core.reason.video_interlaced_unsupported': 'Šis įrenginys neatkuria interlaced vaizdo.',
  'core.reason.screen_no_hdr': 'Šis ekranas nerodo HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Šis ekranas nerodo {source}.',
  'core.reason.sound_version_unsupported': 'Šis įrenginys neatkuria šios {codec} garso versijos.',
  'core.reason.sound_channels_unsupported': 'Garsas turi {source} kanalų. Šis įrenginys atkuria iki {device} kanalų.',
  'core.reason.sound_sample_rate_unsupported': 'Šis įrenginys neatkuria {source} Hz garso.',
  'core.reason.sound_bit_depth_unsupported': 'Šis įrenginys neatkuria {source} bitų garso.',
  'core.reason.output_passthrough_unsupported': 'Jūsų garsiakalbis ar imtuvas nepriima {source} garso.',
  'core.reason.output_channels_unsupported': 'Jūsų garso išvestis priima iki {device} kanalų.',
  'core.reason.output_sample_rate_unsupported': 'Jūsų garso išvestis nepriima {source} Hz.',
  'core.reason.video_property_unsupported': 'Šis įrenginys neatkuria šio vaizdo ({property}).',
  'core.reason.screen_property_unsupported': 'Šis ekranas negali rodyti šio vaizdo ({property}).',
  'core.reason.sound_property_unsupported': 'Šis įrenginys neatkuria šio garso ({property}).',
  'core.reason.output_property_unsupported': 'Jūsų garso išvestis nepriima šio garso ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Šis grotuvas neatkuria {codec} tokio tipo failuose.',
  'core.reason.video_combination_unsupported': 'Šis dydis ir kadrų dažnis kartu per dideli šiam įrenginiui.',
  'core.reason.sound_combination_unsupported': 'Šis įrenginys neatkuria šio garso šia forma.',
  'core.reason.measured_decode_error': 'Ši versija šiame įrenginyje sustojo.',
  'core.reason.measured_black_picture': 'Ši versija šiame įrenginyje nerodė vaizdo.',
  'core.reason.measured_no_sound': 'Ši versija šiame įrenginyje negrojo garso.',
  'core.reason.device_hot': 'Įrenginys per karštas šiai kokybei.',
  'core.reason.device_busy': 'Įrenginys per daug užimtas šiai kokybei.',
  'core.reason.power_saving': 'Įjungtas energijos taupymas.',
  'core.reason.low_memory': 'Įrenginyje mažai atminties.',
  'core.reason.decoders_in_use': 'Kita programa leidžia vaizdo įrašą.',
  'core.reason.screen_hdcp_missing': 'Kabelis ar ekranas neleidžia saugomo vaizdo.',
  'core.reason.turned_off_by_user': 'Ši parinktis išjungta nuostatose.',
  'core.reason.output_in_use': 'Kita programa naudoja garso išvestį.',
  'core.reason.line_too_slow': 'Jūsų ryšys per lėtas šiai versijai.',
  'core.reason.system_says_smooth': 'Gerai atkuriama.',
  'core.reason.system_says_yes': 'Galima atidaryti.',
  'core.reason.system_says_rough': 'Atkuriama, bet gali strigti.',
  'core.reason.no_decoder_chip': 'Atkuriama be vaizdo lusto, todėl gali strigti.',
  'core.reason.measured_smooth': 'Anksčiau šiame įrenginyje atkurta gerai.',
  'core.reason.measured_dropped_frames': 'Anksčiau šiame įrenginyje strigo.',
  'core.reason.screen_shows_range': 'Ekranas rodo tokį, koks yra.',
  'core.reason.screen_shows_base_range': 'Ekranas rodo šį HDR vaizdą be papildomų duomenų.',
  'core.reason.screen_range_mapped': 'HDR rodomas kaip įprastos spalvos.',
  'core.reason.output_plays': 'Garsas grojamas.',
  'core.reason.output_passthrough': 'Garsas nepakitęs pasiekia jūsų imtuvą.',
  'core.reason.output_bit_perfect': 'Garsas visai nekeičiamas.',
  'core.reason.output_resampled': 'Garsas keičiamas į kitą diskretizavimo dažnį.',
  'core.reason.output_downmixed': 'Erdvinis garsas grojamas mažesniu kanalų skaičiumi.',
  'core.reason.line_fits': 'Jūsų ryšys pakankamai greitas.',
  'core.reason.system_no_answer': 'Įrenginys neatsakė. Bandysime dar kartą.',
  'core.reason.system_unreliable': 'Įrenginio atsakymui negalima pasitikėti. Bandysime dar kartą.',
  'core.reason.source_value_missing': 'Trūksta vienos informacijos apie šį failą. Bandysime dar kartą.',
  'core.reason.line_not_measured': 'Ryšys dar neišmatuotas.',
  'core.reason.network_unreachable': 'Serveris nepasiekiamas.',
  'core.reason.source_missing': 'Šio failo dabar serveryje nėra.',
  'core.reason.source_corrupt': 'Šis failas sugadintas.',
  'core.reason.source_protected': 'Šis failas apsaugotas nuo kopijavimo.',
  'core.reason.access_denied': 'Jūs neturite prieigos prie to.',
  'core.reason.server_error': 'Serveryje kilo problema.',
  'core.reason.server_busy': 'Serveris užimtas kitais žiūrovais.',
  'core.reason.server_cannot_make': 'Šis serveris negali sukurti kitos versijos.',
  'core.reason.offer_stale': 'Failas pasikeitė.',
  'core.reason.stopped_by_user': 'Sustabdyta.',
  'core.reason.engine_failed': 'Leistuvas nepasileidžia.',
  'core.reason.unexplained_error': 'Čia to paleisti negalima.',
  'core.reason.nothing_left': 'Joks šio turinio variantas čia neatkuriamas: {reason}.',
};

export default ltTranslations;
