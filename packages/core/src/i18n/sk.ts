// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Slovak core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'sk',
 *   translations: {
 *     ...defaultTranslations,
 *     sk: skTranslations,
 *   },
 * });
 */
export const skTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Žiadne internetové pripojenie.',
  'core.network.timeout': 'Server odpovedá príliš pomaly.',
  'core.network.serverError': 'Server má problémy. Skúste znova za chvíľu.',
  'core.network.notFound': 'Tento obsah sa nepodarilo nájsť.',
  'core.network.rateLimited': 'Príliš veľa požiadaviek. Prosím, spomalte.',

  // Auth
  'core.auth.unauthenticated': 'Prihláste sa znova.',
  'core.auth.forbidden': 'Váš účet nemá prístup k tomuto obsahu.',
  'core.auth.refreshFailed': 'Nepodarilo sa obnoviť vašu reláciu. Prihláste sa znova.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Dotknite sa alebo kliknite kdekoľvek, aby ste spustili prehrávanie.',
  'core.policy.userGestureRequired': 'Dotknite sa, aby ste povolili zvuk.',
  'core.policy.pipDenied': 'Obrázok v obrázku nie je v tomto kontexte povolený.',
  'core.policy.fullscreenDenied': 'Celá obrazovka nie je v tomto kontexte povolená.',
  'core.policy.wakeLockDenied': 'Obrazovka sa môže počas prehrávania stmavnúť.',

  // Media
  'core.media.unsupported': 'Toto zariadenie nepodporuje tento formát.',

  'core.player.problem': 'Prehrávač má problém.',
  'core.subtitles.unavailable': 'Titulky nie sú dostupné.',
  'core.cast.stopped': 'Prenos sa zastavil.',
  'core.cast.unavailable': 'Prenos do iného zariadenia nie je dostupný.',
  'core.cast.requestFailed': 'Prijímajúce zariadenie nemôže dokončiť túto požiadavku.',
  'core.lyrics.unavailable': 'Text piesne nie je dostupný.',
  'core.policy.outputPickUnavailable': 'Na tomto zariadení nemožno zmeniť zvukový výstup.',
  'core.policy.audioOutputBlocked': 'Zmena zvukového výstupu bola zablokovaná.',
  'core.policy.audioOutputPermissionDenied': 'Prístup k tomuto zvukovému výstupu bol zamietnutý.',
  'core.policy.audioOutputGone': 'Tento zvukový výstup už nie je dostupný.',
  'core.policy.audioOutputFailed': 'Zvukový výstup sa nepodarilo zmeniť.',
  'core.policy.audioOutputTimeout': 'Zvukový výstup neodpovedal včas.',
  'core.media.video': 'Toto zariadenie neprehráva toto video.',
  'core.media.screen': 'Táto obrazovka nedokáže zobraziť toto video.',
  'core.media.sound': 'Toto zariadenie neprehráva tento zvuk.',
  'core.media.output': 'Váš zvukový výstup neprijíma tento zvuk.',
  'core.media.decodeFailed': 'Prehrávanie zlyhalo — prepínanie na ďalší dostupný zdroj.',
  'core.media.allDecodeFailed': 'Toto tu nemožno prehrať.',

  // DRM
  'core.drm.outputProtection': 'Váš displej nespĺňa požiadavky na ochranu pre tento obsah.',
  'core.drm.licenseFailed': 'Nepodarilo sa získať licenciu pre tento obsah.',
  'core.drm.keySystemUnsupported': 'Toto zariadenie neprehrá chránené súbory.',

  // State / dev
  'core.state.queueEmpty': 'Vo fronte nie je nič.',
  'core.state.notReady': 'Prehrávač zatiaľ nie je pripravený.',

  // A11y announcements
  'core.a11y.playing': 'Prehrávanie {title}',
  'core.a11y.paused': 'Pozastavené',
  'core.a11y.stopped': 'Zastavené',
  'core.a11y.seeking': 'Hľadám {time}',
  'core.a11y.trackChange': 'Teraz sa prehrávuje {title}',
  'core.a11y.error': 'Počas prehrávania došlo k chybe',
  'core.a11y.muted': 'Stlmený',
  'core.a11y.unmuted': 'Zvuk zapnutý',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Prehrávanie bolo pozastavené — ďalšia karta sa teraz prehrávaBB.',
  'plugin.media-session.unsupported': 'Ovládacích prvkov médií OS nie sú v tomto prehliadači dostupné.',

  // Dôvody: zariadenie a obrazovka
  'core.reason.video_codec_missing': 'Toto zariadenie nedokáže prehrať video {codec}.',
  'core.reason.sound_codec_missing': 'Toto zariadenie nedokáže prehrať zvuk {codec}.',
  'core.reason.container_unsupported': 'Tento prehrávač neotvára súbory {source}.',
  'core.reason.video_profile_unsupported': 'Toto zariadenie neprehráva tento druh {codec}.',
  'core.reason.video_chroma_unsupported': 'Toto zariadenie nezobrazuje farebné detaily {source}.',
  'core.reason.video_bit_depth_unsupported': 'Video má {source}-bitovú hĺbku. Toto zariadenie prehrá až do {device} bitov.',
  'core.reason.video_hdr_format_unsupported': 'Toto zariadenie neprehráva verziu HDR {source}.',
  'core.reason.video_size_unsupported': 'Obraz je pre toto zariadenie príliš veľký.',
  'core.reason.video_frame_rate_unsupported': 'Video má {source} snímok za sekundu. Toto zariadenie prehrá až do {device}.',
  'core.reason.video_level_unsupported': 'Video je pre toto zariadenie príliš náročné.',
  'core.reason.video_bitrate_unsupported': 'Video obsahuje viac dát, než dokáže toto zariadenie načítať.',
  'core.reason.video_interlaced_unsupported': 'Toto zariadenie neprehráva prekladané video.',
  'core.reason.screen_no_hdr': 'Táto obrazovka nezobrazuje HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Táto obrazovka nezobrazuje {source}.',
  'core.reason.sound_version_unsupported': 'Toto zariadenie neprehráva túto verziu zvuku {codec}.',
  'core.reason.sound_channels_unsupported': 'Zvuk má {source} kanálov. Toto zariadenie prehrá až do {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Toto zariadenie neprehráva zvuk s {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Toto zariadenie neprehráva {source}-bitový zvuk.',
  'core.reason.output_passthrough_unsupported': 'Váš reproduktor alebo receiver neprijíma zvuk {source}.',
  'core.reason.output_channels_unsupported': 'Váš zvukový výstup prijíma až {device} kanálov.',
  'core.reason.output_sample_rate_unsupported': 'Váš zvukový výstup neprijíma {source} Hz.',
  'core.reason.video_property_unsupported': 'Toto zariadenie neprehráva toto video ({property}).',
  'core.reason.screen_property_unsupported': 'Táto obrazovka nedokáže zobraziť toto video ({property}).',
  'core.reason.sound_property_unsupported': 'Toto zariadenie neprehráva tento zvuk ({property}).',
  'core.reason.output_property_unsupported': 'Váš zvukový výstup neprijíma tento zvuk ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Tento prehrávač neprehráva {codec} v tomto druhu súboru.',
  'core.reason.video_combination_unsupported': 'Táto veľkosť a táto snímková frekvencia spolu sú pre toto zariadenie príliš veľa.',
  'core.reason.sound_combination_unsupported': 'Toto zariadenie neprehráva tento zvuk v tejto podobe.',

  // Dôvody: zmerané na tomto zariadení
  'core.reason.measured_decode_error': 'Táto verzia sa na tomto zariadení zastavila.',
  'core.reason.measured_black_picture': 'Táto verzia na tomto zariadení nezobrazila obraz.',
  'core.reason.measured_no_sound': 'Táto verzia na tomto zariadení nedala žiadny zvuk.',

  // Dôvody: teraz
  'core.reason.device_hot': 'Zariadenie je pre túto kvalitu príliš horúce.',
  'core.reason.device_busy': 'Zariadenie je pre túto kvalitu príliš vyťažené.',
  'core.reason.power_saving': 'Úsporný režim je zapnutý.',
  'core.reason.low_memory': 'Zariadeniu dochádza pamäť.',
  'core.reason.decoders_in_use': 'Iná aplikácia prehráva video.',
  'core.reason.screen_hdcp_missing': 'Kábel alebo obrazovka nepovoľujú chránené video.',
  'core.reason.turned_off_by_user': 'Táto možnosť je v nastaveniach vypnutá.',
  'core.reason.output_in_use': 'Iná aplikácia používa zvukový výstup.',
  'core.reason.line_too_slow': 'Vaše pripojenie je pre túto verziu príliš pomalé.',

  // Dôvody: čo už funguje
  'core.reason.system_says_smooth': 'Hrá dobre.',
  'core.reason.system_says_yes': 'Dá sa otvoriť.',
  'core.reason.system_says_rough': 'Hrá, ale môže sekať.',
  'core.reason.no_decoder_chip': 'Hrá bez video čipu, takže môže sekať.',
  'core.reason.measured_smooth': 'Na tomto zariadení predtým hralo dobre.',
  'core.reason.measured_dropped_frames': 'Na tomto zariadení predtým sekalo.',
  'core.reason.screen_shows_range': 'Obrazovka to zobrazuje tak, ako je.',
  'core.reason.screen_shows_base_range': 'Obrazovka zobrazuje toto HDR video bez dodatočných dát.',
  'core.reason.screen_range_mapped': 'HDR sa zobrazuje ako bežná farba.',
  'core.reason.output_plays': 'Zvuk hrá.',
  'core.reason.output_passthrough': 'Zvuk ide k vášmu receiveru nezmenený.',
  'core.reason.output_bit_perfect': 'Zvuk sa vôbec nemení.',
  'core.reason.output_resampled': 'Zvuk sa prevádza na inú vzorkovaciu frekvenciu.',
  'core.reason.output_downmixed': 'Surround sa prehráva s menším počtom kanálov.',
  'core.reason.line_fits': 'Vaše pripojenie je dostatočne rýchle.',

  // Dôvody: neznáme
  'core.reason.system_no_answer': 'Zariadenie neodpovedalo. Skúšame to.',
  'core.reason.system_unreliable': 'Odpoveď zariadenia nie je dôveryhodná. Skúšame to.',
  'core.reason.source_value_missing': 'Chýba údaj o tomto súbore. Skúšame to.',
  'core.reason.line_not_measured': 'Pripojenie ešte nebolo zmerané.',

  // Dôvody: server a súbor
  'core.reason.network_unreachable': 'Server sa nedá dosiahnuť.',
  'core.reason.source_missing': 'Tento súbor teraz na serveri nie je.',
  'core.reason.source_corrupt': 'Tento súbor je poškodený.',
  'core.reason.source_protected': 'Tento súbor je chránený proti kopírovaniu.',
  'core.reason.access_denied': 'Nemáte na to prístup.',
  'core.reason.server_error': 'Server má problém.',
  'core.reason.server_busy': 'Server je zaneprázdnený ďalšími divákmi.',
  'core.reason.server_cannot_make': 'Tento server nedokáže vytvoriť inú verziu.',
  'core.reason.offer_stale': 'Súbor sa zmenil.',
  'core.reason.stopped_by_user': 'Zastavené.',
  'core.reason.engine_failed': 'Prehrávač sa nedá spustiť.',
  'core.reason.unexplained_error': 'Toto tu nemožno prehrať.',
  'core.reason.nothing_left': 'Žiadna verzia tohto tu nehrá: {reason}.',
};

export default skTranslations;
