// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Croatian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'hr',
 *   translations: {
 *     ...defaultTranslations,
 *     hr: hrTranslations,
 *   },
 * });
 */
export const hrTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Nema internet konekcije.',
  'core.network.timeout': 'Poslužitelju treba predugo da odgovori.',
  'core.network.serverError': 'Server ima problema. Pokušajte ponovno za trenutak.',
  'core.network.notFound': 'Taj sadržaj se ne može pronaći.',
  'core.network.rateLimited': 'Previše zahtjeva. Molimo usporrite.',

  // Auth
  'core.auth.unauthenticated': 'Ponovno se prijavite.',
  'core.auth.forbidden': 'Vaš račun nema pristupa ovom sadržaju.',
  'core.auth.refreshFailed': 'Sesija se ne može osvježiti. Ponovno se prijavite.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Dodirnite ili kliknite bilo gdje za početak reprodukcije.',
  'core.policy.userGestureRequired': 'Dodirnite da omogućite zvuk.',
  'core.policy.pipDenied': 'Slika u slici nije dopuštena u ovom kontekstu.',
  'core.policy.fullscreenDenied': 'Puni zaslon nije dopušten u ovom kontekstu.',
  'core.policy.wakeLockDenied': 'Zaslon se može potamniti tijekom reprodukcije.',

  // Media
  'core.media.unsupported': 'Ovaj uređaj ne podržava ovaj format.',

  'core.player.problem': 'Reproduktor ima problem.',
  'core.subtitles.unavailable': 'Titlovi nisu dostupni.',
  'core.cast.stopped': 'Prijenos je zaustavljen.',
  'core.cast.unavailable': 'Emitiranje na drugi uređaj nije dostupno.',
  'core.cast.requestFailed': 'Prijamni uređaj ne može izvršiti ovaj zahtjev.',
  'core.lyrics.unavailable': 'Tekst pjesme nije dostupan.',
  'core.policy.outputPickUnavailable': 'Izlaz zvuka ne može se promijeniti na ovom uređaju.',
  'core.policy.audioOutputBlocked': 'Promjena zvučnog izlaza je blokirana.',
  'core.policy.audioOutputPermissionDenied': 'Odbijena je dozvola za uporabu ovog zvučnog izlaza.',
  'core.policy.audioOutputGone': 'Ovaj zvučni izlaz više nije dostupan.',
  'core.policy.audioOutputFailed': 'Nije moguće promijeniti zvučni izlaz.',
  'core.policy.audioOutputTimeout': 'Zvučni izlaz nije odgovorio na vrijeme.',
  'core.media.video': 'Ovaj uređaj ne reproducira ovaj video.',
  'core.media.screen': 'Ovaj zaslon ne može prikazati ovaj video.',
  'core.media.sound': 'Ovaj uređaj ne reproducira ovaj zvuk.',
  'core.media.output': 'Vaš izlaz zvuka ne prima ovaj zvuk.',
  'core.media.decodeFailed': 'Reprodukcija nije uspjela — prebacivanje na sljedeći dostupan izvor.',
  'core.media.allDecodeFailed': 'Ovo se ovdje ne može reproducirati.',

  // DRM
  'core.drm.outputProtection': 'Vaš zaslon ne ispunjava zahtjeve zaštite za ovaj sadržaj.',
  'core.drm.licenseFailed': 'Nije moguće dobiti licencu za ovaj sadržaj.',
  'core.drm.keySystemUnsupported': 'Ovaj uređaj ne može reproducirati zaštićene datoteke.',

  // State / dev
  'core.state.queueEmpty': 'Nema ničega u redu.',
  'core.state.notReady': 'Igrač nije još spreman.',

  // A11y announcements
  'core.a11y.playing': 'Reprodukcija {title}',
  'core.a11y.paused': 'Pauziran',
  'core.a11y.stopped': 'Zaustavljen',
  'core.a11y.seeking': 'Tražim {time}',
  'core.a11y.trackChange': 'Sada se reproducira {title}',
  'core.a11y.error': 'Greška se dogodila tijekom reprodukcije',
  'core.a11y.muted': 'Bez zvuka',
  'core.a11y.unmuted': 'Zvuk uključen',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Reprodukcija pauzirana — druga kartica se sada reproducira.',
  'plugin.media-session.unsupported': 'OS medijske kontrole nisu dostupne u ovom pregledniku.',

  // Razlozi: uređaj i zaslon
  'core.reason.video_codec_missing': 'Ovaj uređaj ne može reproducirati {codec} video.',
  'core.reason.sound_codec_missing': 'Ovaj uređaj ne može reproducirati {codec} zvuk.',
  'core.reason.container_unsupported': 'Ovaj player ne otvara datoteke {source}.',
  'core.reason.video_profile_unsupported': 'Ovaj uređaj ne reproducira ovu vrstu {codec}.',
  'core.reason.video_chroma_unsupported': 'Ovaj uređaj ne prikazuje detalje boje {source}.',
  'core.reason.video_bit_depth_unsupported': 'Video je {source}-bitni. Ovaj uređaj reproducira do {device}-bitnog.',
  'core.reason.video_hdr_format_unsupported': 'Ovaj uređaj ne reproducira HDR verziju {source}.',
  'core.reason.video_size_unsupported': 'Slika je prevelika za ovaj uređaj.',
  'core.reason.video_frame_rate_unsupported': 'Video ima {source} sličica u sekundi. Ovaj uređaj reproducira do {device}.',
  'core.reason.video_level_unsupported': 'Video je prezahtjevan za ovaj uređaj.',
  'core.reason.video_bitrate_unsupported': 'Video sadrži više podataka nego što ovaj uređaj može pročitati.',
  'core.reason.video_interlaced_unsupported': 'Ovaj uređaj ne reproducira isprepleteni video.',
  'core.reason.screen_no_hdr': 'Ovaj zaslon ne prikazuje HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Ovaj zaslon ne prikazuje {source}.',
  'core.reason.sound_version_unsupported': 'Ovaj uređaj ne reproducira ovu verziju {codec} zvuka.',
  'core.reason.sound_channels_unsupported': 'Zvuk ima {source} kanala. Ovaj uređaj reproducira do {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Ovaj uređaj ne reproducira zvuk na {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Ovaj uređaj ne reproducira {source}-bitni zvuk.',
  'core.reason.output_passthrough_unsupported': 'Vaš zvučnik ili pojačalo ne prima {source} zvuk.',
  'core.reason.output_channels_unsupported': 'Vaš izlaz zvuka prima do {device} kanala.',
  'core.reason.output_sample_rate_unsupported': 'Vaš izlaz zvuka ne prima {source} Hz.',
  'core.reason.video_property_unsupported': 'Ovaj uređaj ne reproducira ovaj video ({property}).',
  'core.reason.screen_property_unsupported': 'Ovaj zaslon ne može prikazati ovaj video ({property}).',
  'core.reason.sound_property_unsupported': 'Ovaj uređaj ne reproducira ovaj zvuk ({property}).',
  'core.reason.output_property_unsupported': 'Vaš izlaz zvuka ne prima ovaj zvuk ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Ovaj player ne reproducira {codec} u ovoj vrsti datoteke.',
  'core.reason.video_combination_unsupported': 'Ova veličina i brzina sličica zajedno su previše za ovaj uređaj.',
  'core.reason.sound_combination_unsupported': 'Ovaj uređaj ne reproducira ovaj zvuk u ovom obliku.',

  // Razlozi: izmjereno na ovom uređaju
  'core.reason.measured_decode_error': 'Ova verzija se zaustavila na ovom uređaju.',
  'core.reason.measured_black_picture': 'Ova verzija nije prikazala sliku na ovom uređaju.',
  'core.reason.measured_no_sound': 'Ova verzija nije dala zvuk na ovom uređaju.',

  // Razlozi: upravo sada
  'core.reason.device_hot': 'Uređaj je prevruć za ovu kvalitetu.',
  'core.reason.device_busy': 'Uređaj je prezauzet za ovu kvalitetu.',
  'core.reason.power_saving': 'Štednja energije je uključena.',
  'core.reason.low_memory': 'Uređaju je ponestalo memorije.',
  'core.reason.decoders_in_use': 'Druga aplikacija reproducira video.',
  'core.reason.screen_hdcp_missing': 'Kabel ili zaslon ne dopuštaju zaštićeni video.',
  'core.reason.turned_off_by_user': 'Ova je mogućnost isključena u postavkama.',
  'core.reason.output_in_use': 'Druga aplikacija koristi izlaz zvuka.',
  'core.reason.line_too_slow': 'Vaša veza je prespora za ovu verziju.',

  // Razlozi: što ipak može
  'core.reason.system_says_smooth': 'Reproducira se dobro.',
  'core.reason.system_says_yes': 'Može se otvoriti.',
  'core.reason.system_says_rough': 'Reproducira se, ali može zapinjati.',
  'core.reason.no_decoder_chip': 'Reproducira se bez video čipa, pa može zapinjati.',
  'core.reason.measured_smooth': 'Ranije se dobro reproduciralo na ovom uređaju.',
  'core.reason.measured_dropped_frames': 'Ranije je zapinjalo na ovom uređaju.',
  'core.reason.screen_shows_range': 'Zaslon ga prikazuje onakvim kakav jest.',
  'core.reason.screen_shows_base_range': 'Zaslon prikazuje ovaj HDR video bez dodatnih podataka.',
  'core.reason.screen_range_mapped': 'HDR se prikazuje kao obična boja.',
  'core.reason.output_plays': 'Zvuk se reproducira.',
  'core.reason.output_passthrough': 'Zvuk ide do vašeg pojačala nepromijenjen.',
  'core.reason.output_bit_perfect': 'Zvuk se uopće ne mijenja.',
  'core.reason.output_resampled': 'Zvuk se pretvara u drugu frekvenciju uzorkovanja.',
  'core.reason.output_downmixed': 'Surround se reproducira s manje kanala.',
  'core.reason.line_fits': 'Vaša veza je dovoljno brza.',

  // Razlozi: nepoznato
  'core.reason.system_no_answer': 'Uređaj nije odgovorio. Pokušavamo ponovno.',
  'core.reason.system_unreliable': 'Odgovoru uređaja ne može se vjerovati. Pokušavamo ponovno.',
  'core.reason.source_value_missing': 'Nedostaje podatak o ovoj datoteci. Pokušavamo ponovno.',
  'core.reason.line_not_measured': 'Veza još nije izmjerena.',

  // Razlozi: server i datoteka
  'core.reason.network_unreachable': 'Server nije dostupan.',
  'core.reason.source_missing': 'Ova datoteka sada nije na serveru.',
  'core.reason.source_corrupt': 'Ova datoteka je oštećena.',
  'core.reason.source_protected': 'Ova datoteka je zaštićena od kopiranja.',
  'core.reason.access_denied': 'Nemate pristup ovome.',
  'core.reason.server_error': 'Poslužitelj ima problem.',
  'core.reason.server_busy': 'Server je zauzet drugim gledateljima.',
  'core.reason.server_cannot_make': 'Ovaj server ne može napraviti još jednu verziju.',
  'core.reason.offer_stale': 'Datoteka se promijenila.',
  'core.reason.stopped_by_user': 'Zaustavljeno.',
  'core.reason.engine_failed': 'Reproduktor se ne može pokrenuti.',
  'core.reason.unexplained_error': 'Ovo se ovdje ne može reproducirati.',
  'core.reason.nothing_left': 'Nijedna verzija ovoga se ovdje ne reproducira: {reason}.',
};

export default hrTranslations;
