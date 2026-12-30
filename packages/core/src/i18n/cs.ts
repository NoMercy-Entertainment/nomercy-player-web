// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Czech core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'cs',
 *   translations: {
 *     ...defaultTranslations,
 *     cs: csTranslations,
 *   },
 * });
 */
export const csTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Žádné připojení k internetu.',
  'core.network.timeout': 'Server odpovídá příliš pomalu.',
  'core.network.serverError': 'Server má problémy. Zkuste to za chvíli.',
  'core.network.notFound': 'Obsah se nepodařilo najít.',
  'core.network.rateLimited': 'Příliš mnoho žádostí. Zpomalte prosím.',

  // Auth
  'core.auth.unauthenticated': 'Přihlaste se znovu.',
  'core.auth.forbidden': 'Váš účet nemá přístup k tomuto obsahu.',
  'core.auth.refreshFailed': 'Vaši relaci se nepodařilo obnovit. Přihlaste se znovu.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Klepnutím nebo kliknutím kamkoli začněte přehrávání.',
  'core.policy.userGestureRequired': 'Klepnutím povolte zvuk.',
  'core.policy.pipDenied': 'Obraz v obraze není v tomto kontextu povolena.',
  'core.policy.fullscreenDenied': 'Celá obrazovka není v tomto kontextu povolena.',
  'core.policy.wakeLockDenied': 'Obrazovka se během přehrávání může ztmavit.',

  // Media
  'core.media.unsupported': 'Toto zařízení nepřehraje tento formát.',

  'core.player.problem': 'Přehrávač má problém.',
  'core.subtitles.unavailable': 'Titulky nejsou dostupné.',
  'core.cast.stopped': 'Přenos se zastavil.',
  'core.cast.unavailable': 'Odesílání do jiného zařízení není dostupné.',
  'core.cast.requestFailed': 'Přijímací zařízení nemůže dokončit tento požadavek.',
  'core.lyrics.unavailable': 'Text písně není dostupný.',
  'core.policy.outputPickUnavailable': 'Na tomto zařízení nelze změnit zvukový výstup.',
  'core.policy.audioOutputBlocked': 'Změna zvukového výstupu byla zablokována.',
  'core.policy.audioOutputPermissionDenied': 'Přístup k tomuto zvukovému výstupu byl odepřen.',
  'core.policy.audioOutputGone': 'Tento zvukový výstup už není dostupný.',
  'core.policy.audioOutputFailed': 'Zvukový výstup se nepodařilo změnit.',
  'core.policy.audioOutputTimeout': 'Zvukový výstup neodpověděl včas.',
  'core.media.video': 'Toto zařízení nepřehraje toto video.',
  'core.media.screen': 'Tato obrazovka nemůže zobrazit toto video.',
  'core.media.sound': 'Toto zařízení nepřehraje tento zvuk.',
  'core.media.output': 'Váš zvukový výstup nepřijímá tento zvuk.',
  'core.media.decodeFailed': 'Přehrávání se nezdařilo — přechod na další dostupný zdroj.',
  'core.media.allDecodeFailed': 'Toto zde nelze přehrát.',

  // DRM
  'core.drm.outputProtection': 'Váš displej nesplňuje požadavky na ochranu tohoto obsahu.',
  'core.drm.licenseFailed': 'Pro tento obsah se nepodařilo získat licenci.',
  'core.drm.keySystemUnsupported': 'Toto zařízení nepřehraje chráněné soubory.',

  // State / dev
  'core.state.queueEmpty': 'Ve frontě není nic.',
  'core.state.notReady': 'Přehrávač není zatím připraven.',

  // A11y announcements
  'core.a11y.playing': 'Přehrávání {title}',
  'core.a11y.paused': 'Pozastaveno',
  'core.a11y.stopped': 'Zastaveno',
  'core.a11y.seeking': 'Hledání na {time}',
  'core.a11y.trackChange': 'Nyní se přehrává {title}',
  'core.a11y.error': 'Během přehrávání došlo k chybě',
  'core.a11y.muted': 'Vypnuto',
  'core.a11y.unmuted': 'Zapnuto',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Přehrávání pozastaveno — nyní se přehrává jiná karta.',
  'plugin.media-session.unsupported': 'Ovládací prvky médií operačního systému nejsou v tomto prohlížeči dostupné.',

  // Důvody: zařízení a obrazovka
  'core.reason.video_codec_missing': 'Toto zařízení nedokáže přehrát video {codec}.',
  'core.reason.sound_codec_missing': 'Toto zařízení nedokáže přehrát zvuk {codec}.',
  'core.reason.container_unsupported': 'Tento přehrávač neotevře soubory {source}.',
  'core.reason.video_profile_unsupported': 'Toto zařízení nepřehraje tento druh {codec}.',
  'core.reason.video_chroma_unsupported': 'Toto zařízení nezobrazí barevné detaily {source}.',
  'core.reason.video_bit_depth_unsupported': 'Video má {source} bitů. Zařízení přehraje až {device} bitů.',
  'core.reason.video_hdr_format_unsupported': 'Toto zařízení nepřehraje verzi HDR {source}.',
  'core.reason.video_size_unsupported': 'Obraz je pro toto zařízení příliš velký.',
  'core.reason.video_frame_rate_unsupported': 'Video má {source} snímků za sekundu. Zařízení přehraje až {device}.',
  'core.reason.video_level_unsupported': 'Video je pro toto zařízení příliš náročné.',
  'core.reason.video_bitrate_unsupported': 'Video obsahuje více dat, než toto zařízení dokáže číst.',
  'core.reason.video_interlaced_unsupported': 'Toto zařízení nepřehrává prokládané video.',
  'core.reason.screen_no_hdr': 'Tato obrazovka HDR nezobrazuje.',
  'core.reason.screen_hdr_format_unsupported': 'Tato obrazovka nezobrazuje {source}.',
  'core.reason.sound_version_unsupported': 'Toto zařízení nepřehraje tuto verzi zvuku {codec}.',
  'core.reason.sound_channels_unsupported': 'Zvuk má {source} kanálů. Zařízení přehraje až {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Toto zařízení nepřehraje zvuk s {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Toto zařízení nepřehraje zvuk s {source} bity.',
  'core.reason.output_passthrough_unsupported': 'Váš reproduktor nebo přijímač nepřijímá zvuk {source}.',
  'core.reason.output_channels_unsupported': 'Váš zvukový výstup přijímá až {device} kanálů.',
  'core.reason.output_sample_rate_unsupported': 'Váš zvukový výstup nepřijímá {source} Hz.',
  'core.reason.video_property_unsupported': 'Toto zařízení nepřehraje toto video ({property}).',
  'core.reason.screen_property_unsupported': 'Tato obrazovka nemůže zobrazit toto video ({property}).',
  'core.reason.sound_property_unsupported': 'Toto zařízení nepřehraje tento zvuk ({property}).',
  'core.reason.output_property_unsupported': 'Váš zvukový výstup nepřijímá tento zvuk ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Tento přehrávač nepřehrává {codec} v tomto typu souboru.',
  'core.reason.video_combination_unsupported': 'Tato velikost a snímková frekvence dohromady jsou pro toto zařízení příliš velké.',
  'core.reason.sound_combination_unsupported': 'Toto zařízení nepřehraje tento zvuk v této podobě.',

  // Důvody: změřeno na tomto zařízení
  'core.reason.measured_decode_error': 'Tato verze se na tomto zařízení zastavila.',
  'core.reason.measured_black_picture': 'Tato verze na tomto zařízení nezobrazila obraz.',
  'core.reason.measured_no_sound': 'Tato verze na tomto zařízení nedala žádný zvuk.',

  // Důvody: právě teď
  'core.reason.device_hot': 'Zařízení je pro tuto kvalitu příliš horké.',
  'core.reason.device_busy': 'Zařízení je pro tuto kvalitu příliš zaneprázdněné.',
  'core.reason.power_saving': 'Úsporný režim je zapnutý.',
  'core.reason.low_memory': 'Zařízení má málo paměti.',
  'core.reason.decoders_in_use': 'Jiná aplikace přehrává video.',
  'core.reason.screen_hdcp_missing': 'Kabel nebo obrazovka nepovolují chráněné video.',
  'core.reason.turned_off_by_user': 'Tato možnost je v nastavení vypnutá.',
  'core.reason.output_in_use': 'Zvukový výstup používá jiná aplikace.',
  'core.reason.line_too_slow': 'Vaše připojení je pro tuto verzi příliš pomalé.',

  // Důvody: co přesto jde
  'core.reason.system_says_smooth': 'Přehrává se dobře.',
  'core.reason.system_says_yes': 'Lze otevřít.',
  'core.reason.system_says_rough': 'Přehrává se, ale může zadrhávat.',
  'core.reason.no_decoder_chip': 'Přehrává se bez video čipu, takže může zadrhávat.',
  'core.reason.measured_smooth': 'Dříve se na tomto zařízení přehrávalo dobře.',
  'core.reason.measured_dropped_frames': 'Dříve na tomto zařízení zadrhávalo.',
  'core.reason.screen_shows_range': 'Obrazovka to zobrazuje tak, jak je.',
  'core.reason.screen_shows_base_range': 'Obrazovka zobrazuje toto HDR video bez dodatečných dat.',
  'core.reason.screen_range_mapped': 'HDR se zobrazuje jako běžná barva.',
  'core.reason.output_plays': 'Zvuk se přehrává.',
  'core.reason.output_passthrough': 'Zvuk jde k přijímači beze změny.',
  'core.reason.output_bit_perfect': 'Zvuk se vůbec nemění.',
  'core.reason.output_resampled': 'Zvuk se převádí na jinou vzorkovací frekvenci.',
  'core.reason.output_downmixed': 'Surround se přehrává s menším počtem kanálů.',
  'core.reason.line_fits': 'Vaše připojení je dostatečně rychlé.',

  // Důvody: neznámé
  'core.reason.system_no_answer': 'Zařízení neodpovědělo. Zkusíme to.',
  'core.reason.system_unreliable': 'Odpovědi zařízení nelze věřit. Zkusíme to.',
  'core.reason.source_value_missing': 'Chybí údaj o tomto souboru. Zkusíme to.',
  'core.reason.line_not_measured': 'Připojení zatím nebylo změřeno.',

  // Důvody: server a soubor
  'core.reason.network_unreachable': 'Server není dostupný.',
  'core.reason.source_missing': 'Tento soubor teď na serveru není.',
  'core.reason.source_corrupt': 'Tento soubor je poškozený.',
  'core.reason.source_protected': 'Tento soubor je chráněn proti kopírování.',
  'core.reason.access_denied': 'Nemáte k tomu přístup.',
  'core.reason.server_error': 'Server má problém.',
  'core.reason.server_busy': 'Server je zaneprázdněn dalšími diváky.',
  'core.reason.server_cannot_make': 'Tento server nedokáže vytvořit další verzi.',
  'core.reason.offer_stale': 'Soubor se změnil.',
  'core.reason.stopped_by_user': 'Zastaveno.',
  'core.reason.engine_failed': 'Přehrávač nelze spustit.',
  'core.reason.unexplained_error': 'Toto zde nelze přehrát.',
  'core.reason.nothing_left': 'Žádná verze tohoto se tu nepřehraje: {reason}.',
};

export default csTranslations;
