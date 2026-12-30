// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Hungarian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'hu',
 *   translations: {
 *     ...defaultTranslations,
 *     hu: huTranslations,
 *   },
 * });
 */
export const huTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Nincs internetkapcsolat.',
  'core.network.timeout': 'A kiszolgáló túl lassan válaszol.',
  'core.network.serverError': 'A szerver hibákat talál. Próbálkozzon később.',
  'core.network.notFound': 'Ez a tartalom nem található.',
  'core.network.rateLimited': 'Túl sok kérés. Kérjük, lassítsa.',

  // Auth
  'core.auth.unauthenticated': 'Jelentkezzen be újra.',
  'core.auth.forbidden': 'Az Ön fiókjának nincs hozzáférése ehhez a tartalomhoz.',
  'core.auth.refreshFailed': 'A munkamenetet nem sikerült frissíteni. Jelentkezzen be újra.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Érintsen meg vagy kattintson bárhol a lejátszás megkezdéséhez.',
  'core.policy.userGestureRequired': 'Érintse meg a hang engedélyezéséhez.',
  'core.policy.pipDenied': 'A kép a képben nem engedélyezett ebben a kontextusban.',
  'core.policy.fullscreenDenied': 'A teljes képernyő nem engedélyezett ebben a kontextusban.',
  'core.policy.wakeLockDenied': 'A képernyő a lejátszás során elsötétedhet.',

  // Media
  'core.media.unsupported': 'Ez az eszköz nem támogatja ezt a formátumot.',

  'core.player.problem': 'Gond van a lejátszóval.',
  'core.subtitles.unavailable': 'A feliratok nem érhetők el.',
  'core.cast.stopped': 'Az átküldés leállt.',
  'core.cast.unavailable': 'Az átküldés nem érhető el.',
  'core.cast.requestFailed': 'A fogadó eszköz nem tudja teljesíteni ezt a kérést.',
  'core.lyrics.unavailable': 'A dalszöveg nem érhető el.',
  'core.policy.outputPickUnavailable': 'Ezen az eszközön nem módosítható a hangkimenet.',
  'core.policy.audioOutputBlocked': 'A hangkimenet váltása le lett tiltva.',
  'core.policy.audioOutputPermissionDenied': 'A hangkimenet használatára nem kapott engedélyt.',
  'core.policy.audioOutputGone': 'Ez a hangkimenet már nem érhető el.',
  'core.policy.audioOutputFailed': 'Nem sikerült hangkimenetet váltani.',
  'core.policy.audioOutputTimeout': 'A hangkimenet nem válaszolt időben.',
  'core.media.video': 'Ez az eszköz nem játssza le ezt a videót.',
  'core.media.screen': 'Ez a képernyő nem tudja megjeleníteni ezt a videót.',
  'core.media.sound': 'Ez az eszköz nem játssza le ezt a hangot.',
  'core.media.output': 'A hangkimenete nem fogadja el ezt a hangot.',
  'core.media.decodeFailed': 'A lejátszás sikertelen — váltás a következő elérhető forrásra.',
  'core.media.allDecodeFailed': 'Ez itt nem játszható le.',

  // DRM
  'core.drm.outputProtection': 'A kijelzője nem felel meg a tartalom védelmi követelményeinek.',
  'core.drm.licenseFailed': 'Nem sikerült licencet szerezni ehhez a tartalomhoz.',
  'core.drm.keySystemUnsupported': 'Ez az eszköz nem játszik le védett fájlokat.',

  // State / dev
  'core.state.queueEmpty': 'Semmi sincs a sorban.',
  'core.state.notReady': 'A lejátszó még nem áll készen.',

  // A11y announcements
  'core.a11y.playing': '{title} lejátszása',
  'core.a11y.paused': 'Szüneteltetve',
  'core.a11y.stopped': 'Leállítva',
  'core.a11y.seeking': 'Keresés a(z) {time} időponton',
  'core.a11y.trackChange': 'Most {title} lejátszása',
  'core.a11y.error': 'Hiba történt a lejátszás során',
  'core.a11y.muted': 'Néma',
  'core.a11y.unmuted': 'Hang bekapcsolva',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Lejátszás szüneteltetve — egy másik lap most játszik.',
  'plugin.media-session.unsupported': 'Az operációs rendszer médiaellenőrzése nem érhető el ebben a böngészőben.',

  // Okok: eszköz és képernyő
  'core.reason.video_codec_missing': 'Ez az eszköz nem tudja lejátszani a(z) {codec} videót.',
  'core.reason.sound_codec_missing': 'Ez az eszköz nem tudja lejátszani a(z) {codec} hangot.',
  'core.reason.container_unsupported': 'Ez a lejátszó nem nyitja meg a(z) {source} fájlokat.',
  'core.reason.video_profile_unsupported': 'Ez az eszköz nem játssza le ezt a fajta {codec} videót.',
  'core.reason.video_chroma_unsupported': 'Ez az eszköz nem jeleníti meg a(z) {source} színrészleteket.',
  'core.reason.video_bit_depth_unsupported': 'A videó {source} bites. Ez az eszköz legfeljebb {device} bites videót játszik le.',
  'core.reason.video_hdr_format_unsupported': 'Ez az eszköz nem játssza le a(z) {source} HDR-verziót.',
  'core.reason.video_size_unsupported': 'A kép túl nagy ehhez az eszközhöz.',
  'core.reason.video_frame_rate_unsupported': 'A videó másodpercenként {source} képkockát tartalmaz. Ez az eszköz legfeljebb {device} képkockát játszik le.',
  'core.reason.video_level_unsupported': 'A videó túl igényes ehhez az eszközhöz.',
  'core.reason.video_bitrate_unsupported': 'A videó több adatot tartalmaz, mint amennyit ez az eszköz be tud olvasni.',
  'core.reason.video_interlaced_unsupported': 'Ez az eszköz nem játssza le a soros pásztázású videót.',
  'core.reason.screen_no_hdr': 'Ez a képernyő nem jeleníti meg a HDR-t.',
  'core.reason.screen_hdr_format_unsupported': 'Ez a képernyő nem jeleníti meg a(z) {source} formátumot.',
  'core.reason.sound_version_unsupported': 'Ez az eszköz nem játssza le a(z) {codec} hang ezen verzióját.',
  'core.reason.sound_channels_unsupported': 'A hangban {source} csatorna van. Ez az eszköz legfeljebb {device} csatornát játszik le.',
  'core.reason.sound_sample_rate_unsupported': 'Ez az eszköz nem játssza le a {source} Hz-es hangot.',
  'core.reason.sound_bit_depth_unsupported': 'Ez az eszköz nem játssza le a {source} bites hangot.',
  'core.reason.output_passthrough_unsupported': 'A hangszórója vagy erősítője nem fogadja el a(z) {source} hangot.',
  'core.reason.output_channels_unsupported': 'A hangkimenete legfeljebb {device} csatornát fogad el.',
  'core.reason.output_sample_rate_unsupported': 'A hangkimenete nem fogadja el a {source} Hz-et.',
  'core.reason.video_property_unsupported': 'Ez az eszköz nem játssza le ezt a videót ({property}).',
  'core.reason.screen_property_unsupported': 'Ez a képernyő nem tudja megjeleníteni ezt a videót ({property}).',
  'core.reason.sound_property_unsupported': 'Ez az eszköz nem játssza le ezt a hangot ({property}).',
  'core.reason.output_property_unsupported': 'A hangkimenete nem fogadja el ezt a hangot ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Ez a lejátszó nem játssza le a(z) {codec} formátumot ebben a fájltípusban.',
  'core.reason.video_combination_unsupported': 'Ez a méret és képkockasebesség együtt túl sok ehhez az eszközhöz.',
  'core.reason.sound_combination_unsupported': 'Ez az eszköz nem játssza le ezt a hangot ebben a formában.',

  // Okok: ezen az eszközön mérve
  'core.reason.measured_decode_error': 'Ez a verzió leállt ezen az eszközön.',
  'core.reason.measured_black_picture': 'Ez a verzió nem jelenített meg képet ezen az eszközön.',
  'core.reason.measured_no_sound': 'Ez a verzió nem adott hangot ezen az eszközön.',

  // Okok: most
  'core.reason.device_hot': 'Az eszköz túl meleg ehhez a minőséghez.',
  'core.reason.device_busy': 'Az eszköz túl foglalt ehhez a minőséghez.',
  'core.reason.power_saving': 'Az energiatakarékos mód be van kapcsolva.',
  'core.reason.low_memory': 'Az eszközön kevés a memória.',
  'core.reason.decoders_in_use': 'Egy másik alkalmazás videót játszik le.',
  'core.reason.screen_hdcp_missing': 'A kábel vagy a képernyő nem engedélyezi a védett videót.',
  'core.reason.turned_off_by_user': 'Ez a beállításokban ki van kapcsolva.',
  'core.reason.output_in_use': 'Egy másik alkalmazás használja a hangkimenetet.',
  'core.reason.line_too_slow': 'A kapcsolata túl lassú ehhez a verzióhoz.',

  // Okok: ami működhet
  'core.reason.system_says_smooth': 'Jól lejátszható.',
  'core.reason.system_says_yes': 'Megnyitható.',
  'core.reason.system_says_rough': 'Lejátszható, de akadozhat.',
  'core.reason.no_decoder_chip': 'Videóchip nélkül játssza le, ezért akadozhat.',
  'core.reason.measured_smooth': 'Korábban jól lejátszódott ezen az eszközön.',
  'core.reason.measured_dropped_frames': 'Korábban akadozott ezen az eszközön.',
  'core.reason.screen_shows_range': 'A képernyő úgy jeleníti meg, ahogy van.',
  'core.reason.screen_shows_base_range': 'A képernyő a többletadatok nélkül jeleníti meg ezt a HDR-videót.',
  'core.reason.screen_range_mapped': 'A HDR normál színként jelenik meg.',
  'core.reason.output_plays': 'A hang lejátszódik.',
  'core.reason.output_passthrough': 'A hang változatlanul jut el az erősítőhöz.',
  'core.reason.output_bit_perfect': 'A hang egyáltalán nem változik.',
  'core.reason.output_resampled': 'A hang másik mintavételi frekvenciára lesz átalakítva.',
  'core.reason.output_downmixed': 'A térhatású hang kevesebb csatornával szól.',
  'core.reason.line_fits': 'A kapcsolata elég gyors.',

  // Okok: ismeretlen
  'core.reason.system_no_answer': 'Az eszköz nem válaszolt. Újra próbáljuk.',
  'core.reason.system_unreliable': 'Az eszköz válaszában nem lehet megbízni. Újra próbáljuk.',
  'core.reason.source_value_missing': 'Hiányzik egy adat erről a fájlról. Újra próbáljuk.',
  'core.reason.line_not_measured': 'A kapcsolat még nincs megmérve.',

  // Okok: szerver és fájl
  'core.reason.network_unreachable': 'A szerver nem érhető el.',
  'core.reason.source_missing': 'Ez a fájl most nincs a szerveren.',
  'core.reason.source_corrupt': 'Ez a fájl sérült.',
  'core.reason.source_protected': 'Ez a fájl másolás ellen védett.',
  'core.reason.access_denied': 'Nincs hozzáférése ehhez.',
  'core.reason.server_error': 'Gond van a kiszolgálóval.',
  'core.reason.server_busy': 'A szerver más nézőkkel van elfoglalva.',
  'core.reason.server_cannot_make': 'Ez a szerver nem tud újabb verziót készíteni.',
  'core.reason.offer_stale': 'A fájl megváltozott.',
  'core.reason.stopped_by_user': 'Leállítva.',
  'core.reason.engine_failed': 'A lejátszó nem indul el.',
  'core.reason.unexplained_error': 'Ez itt nem játszható le.',
  'core.reason.nothing_left': 'Ennek egyik verziója sem játszható itt: {reason}.',
};

export default huTranslations;
