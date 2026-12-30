// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Latvian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'lv',
 *   translations: {
 *     ...defaultTranslations,
 *     lv: lvTranslations,
 *   },
 * });
 */
export const lvTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Nav interneta savienojuma.',
  'core.network.timeout': 'Serveris atbild pārāk lēni.',
  'core.network.serverError': 'Serveris saspēlējas problēmām. Mēģiniet vēlreiz pēc laika.',
  'core.network.notFound': 'Šo satura nevarēja atrast.',
  'core.network.rateLimited': 'Pārāk daudz pieprasījumu. Lūdzu, palēniniet.',

  // Auth
  'core.auth.unauthenticated': 'Pierakstieties vēlreiz.',
  'core.auth.forbidden': 'Jūsu konts nespēj piekļūt šim saturam.',
  'core.auth.refreshFailed': 'Nevarēja atsvaidzināt jūsu sesiju. Pieteikties vēlreiz.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Pieskarieties vai noklikšķiniet jebkur, lai sāktu atskaņošanu.',
  'core.policy.userGestureRequired': 'Pieskarieties, lai iespējotu audio.',
  'core.policy.pipDenied': 'Attēls attēlā šajā kontekstā nav atļauts.',
  'core.policy.fullscreenDenied': 'Pilnekrāns šajā kontekstā nav atļauts.',
  'core.policy.wakeLockDenied': 'Ekrāns var kļūt tumšs atskaņošanas laikā.',

  // Media
  'core.media.unsupported': 'Šī ierīce neatbalsta šo formātu.',

  'core.player.problem': 'Atskaņotājam ir problēma.',
  'core.subtitles.unavailable': 'Subtitri nav pieejami.',
  'core.cast.stopped': 'Pārraide ir apturēta.',
  'core.cast.unavailable': 'Pārraide uz citu ierīci nav pieejama.',
  'core.cast.requestFailed': 'Saņēmējierīce nevar izpildīt šo pieprasījumu.',
  'core.lyrics.unavailable': 'Dziesmas vārdi nav pieejami.',
  'core.policy.outputPickUnavailable': 'Šajā ierīcē skaņas izvadi nevar mainīt.',
  'core.policy.audioOutputBlocked': 'Skaņas izvades maiņa tika bloķēta.',
  'core.policy.audioOutputPermissionDenied': 'Atļauja izmantot šo skaņas izvadi tika liegta.',
  'core.policy.audioOutputGone': 'Šī skaņas izvade vairs nav pieejama.',
  'core.policy.audioOutputFailed': 'Neizdevās mainīt skaņas izvadi.',
  'core.policy.audioOutputTimeout': 'Skaņas izvade laikus neatbildēja.',
  'core.media.video': 'Šī ierīce neatskaņo šo video.',
  'core.media.screen': 'Šis ekrāns nevar rādīt šo video.',
  'core.media.sound': 'Šī ierīce neatskaņo šo skaņu.',
  'core.media.output': 'Jūsu skaņas izvade nepieņem šo skaņu.',
  'core.media.decodeFailed': 'Atskaņošana neizdevās — pārslēdzams uz nākamo pieejamo avotu.',
  'core.media.allDecodeFailed': 'Šeit to nevar atskaņot.',

  // DRM
  'core.drm.outputProtection': 'Jūsu displejs neatbilst šī satura aizsardzības prasībām.',
  'core.drm.licenseFailed': 'Nevarēja iegūt licenci šim saturam.',
  'core.drm.keySystemUnsupported': 'Šī ierīce neatskaņo aizsargātus failus.',

  // State / dev
  'core.state.queueEmpty': 'Rindā nav nekā.',
  'core.state.notReady': 'Atskaņotājs vēl nav gatavs.',

  // A11y announcements
  'core.a11y.playing': '{title} atskaņošana',
  'core.a11y.paused': 'Pauzēts',
  'core.a11y.stopped': 'Apturēts',
  'core.a11y.seeking': 'Meklējot {time}',
  'core.a11y.trackChange': 'Tagad atskaņo {title}',
  'core.a11y.error': 'Atskaņošanas laikā radās kļūda',
  'core.a11y.muted': 'Klusināts',
  'core.a11y.unmuted': 'Skaņa ieslēgta',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Atskaņošana pauzēta — cits cilne tagad atskaņo.',
  'plugin.media-session.unsupported': 'OS medijas vadības nav pieejamas šajā pārlūkā.',

  'core.reason.video_codec_missing': 'Šī ierīce nevar atskaņot {codec} video.',
  'core.reason.sound_codec_missing': 'Šī ierīce nevar atskaņot {codec} skaņu.',
  'core.reason.container_unsupported': 'Šis atskaņotājs neatver {source} failus.',
  'core.reason.video_profile_unsupported': 'Šī ierīce neatskaņo šāda veida {codec}.',
  'core.reason.video_chroma_unsupported': 'Šī ierīce nerāda {source} krāsu detaļas.',
  'core.reason.video_bit_depth_unsupported': 'Video ir {source}-bitu. Šī ierīce atskaņo līdz {device}-bitiem.',
  'core.reason.video_hdr_format_unsupported': 'Šī ierīce neatskaņo HDR versiju {source}.',
  'core.reason.video_size_unsupported': 'Attēls šai ierīcei ir pārāk liels.',
  'core.reason.video_frame_rate_unsupported': 'Video ir {source} kadri sekundē. Šī ierīce atskaņo līdz {device}.',
  'core.reason.video_level_unsupported': 'Video šai ierīcei ir pārāk smags.',
  'core.reason.video_bitrate_unsupported': 'Video satur vairāk datu, nekā šī ierīce var nolasīt.',
  'core.reason.video_interlaced_unsupported': 'Šī ierīce neatskaņo interlaced video.',
  'core.reason.screen_no_hdr': 'Šis ekrāns nerāda HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Šis ekrāns nerāda {source}.',
  'core.reason.sound_version_unsupported': 'Šī ierīce neatskaņo šo {codec} skaņas versiju.',
  'core.reason.sound_channels_unsupported': 'Skaņai ir {source} kanāli. Šī ierīce atskaņo līdz {device} kanāliem.',
  'core.reason.sound_sample_rate_unsupported': 'Šī ierīce neatskaņo {source} Hz skaņu.',
  'core.reason.sound_bit_depth_unsupported': 'Šī ierīce neatskaņo {source}-bitu skaņu.',
  'core.reason.output_passthrough_unsupported': 'Jūsu skaļrunis vai uztvērējs nepieņem {source} skaņu.',
  'core.reason.output_channels_unsupported': 'Jūsu skaņas izvade pieņem līdz {device} kanāliem.',
  'core.reason.output_sample_rate_unsupported': 'Jūsu skaņas izvade nepieņem {source} Hz.',
  'core.reason.video_property_unsupported': 'Šī ierīce neatskaņo šo video ({property}).',
  'core.reason.screen_property_unsupported': 'Šis ekrāns nevar rādīt šo video ({property}).',
  'core.reason.sound_property_unsupported': 'Šī ierīce neatskaņo šo skaņu ({property}).',
  'core.reason.output_property_unsupported': 'Jūsu skaņas izvade nepieņem šo skaņu ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Šis atskaņotājs neatskaņo {codec} šāda veida failā.',
  'core.reason.video_combination_unsupported': 'Šis izmērs un kadru ātrums kopā ir par daudz šai ierīcei.',
  'core.reason.sound_combination_unsupported': 'Šī ierīce neatskaņo šo skaņu šādā formā.',
  'core.reason.measured_decode_error': 'Šī versija šajā ierīcē apstājās.',
  'core.reason.measured_black_picture': 'Šī versija šajā ierīcē nerādīja attēlu.',
  'core.reason.measured_no_sound': 'Šī versija šajā ierīcē nedeva skaņu.',
  'core.reason.device_hot': 'Ierīce šai kvalitātei ir pārāk karsta.',
  'core.reason.device_busy': 'Ierīce šai kvalitātei ir pārāk aizņemta.',
  'core.reason.power_saving': 'Enerģijas taupīšana ir ieslēgta.',
  'core.reason.low_memory': 'Ierīcei ir maz atmiņas.',
  'core.reason.decoders_in_use': 'Cita lietotne atskaņo video.',
  'core.reason.screen_hdcp_missing': 'Kabelis vai ekrāns neatļauj aizsargātu video.',
  'core.reason.turned_off_by_user': 'Šī opcija iestatījumos ir izslēgta.',
  'core.reason.output_in_use': 'Cita lietotne izmanto skaņas izvadi.',
  'core.reason.line_too_slow': 'Jūsu savienojums šai versijai ir pārāk lēns.',
  'core.reason.system_says_smooth': 'Atskaņo labi.',
  'core.reason.system_says_yes': 'Var atvērt.',
  'core.reason.system_says_rough': 'Atskaņo, bet var rasties pārtraukumi.',
  'core.reason.no_decoder_chip': 'Atskaņo bez video mikroshēmas, tāpēc var rasties pārtraukumi.',
  'core.reason.measured_smooth': 'Agrāk šajā ierīcē atskaņojās labi.',
  'core.reason.measured_dropped_frames': 'Agrāk šajā ierīcē bija pārtraukumi.',
  'core.reason.screen_shows_range': 'Ekrāns rāda, kāds tas ir.',
  'core.reason.screen_shows_base_range': 'Ekrāns rāda šo HDR video bez papildu datiem.',
  'core.reason.screen_range_mapped': 'HDR tiek rādīts kā parastas krāsas.',
  'core.reason.output_plays': 'Skaņa atskaņojas.',
  'core.reason.output_passthrough': 'Skaņa bez izmaiņām nonāk jūsu uztvērējā.',
  'core.reason.output_bit_perfect': 'Skaņa vispār netiek mainīta.',
  'core.reason.output_resampled': 'Skaņa tiek pārveidota uz citu paraugu frekvenci.',
  'core.reason.output_downmixed': 'Surround tiek atskaņots ar mazāk kanāliem.',
  'core.reason.line_fits': 'Jūsu savienojums ir pietiekami ātrs.',
  'core.reason.system_no_answer': 'Ierīce neatbildēja. Mēs mēģinām vēlreiz.',
  'core.reason.system_unreliable': 'Ierīces atbildei nevar uzticēties. Mēs mēģinām vēlreiz.',
  'core.reason.source_value_missing': 'Trūkst kāda informācija par šo failu. Mēs mēģinām vēlreiz.',
  'core.reason.line_not_measured': 'Savienojums vēl nav izmērīts.',
  'core.reason.network_unreachable': 'Serveris nav sasniedzams.',
  'core.reason.source_missing': 'Šī faila šobrīd serverī nav.',
  'core.reason.source_corrupt': 'Šis fails ir bojāts.',
  'core.reason.source_protected': 'Šis fails ir aizsargāts pret kopēšanu.',
  'core.reason.access_denied': 'Jums nav piekļuves šim.',
  'core.reason.server_error': 'Serverim ir problēma.',
  'core.reason.server_busy': 'Serveris ir aizņemts ar citiem skatītājiem.',
  'core.reason.server_cannot_make': 'Šis serveris nevar izveidot citu versiju.',
  'core.reason.offer_stale': 'Fails ir mainījies.',
  'core.reason.stopped_by_user': 'Apturēts.',
  'core.reason.engine_failed': 'Atskaņotāju nevar palaist.',
  'core.reason.unexplained_error': 'Šeit to nevar atskaņot.',
  'core.reason.nothing_left': 'Nevienu šī satura versiju šeit nevar atskaņot: {reason}.',
};

export default lvTranslations;
