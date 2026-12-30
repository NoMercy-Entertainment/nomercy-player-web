// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Estonian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'et',
 *   translations: {
 *     ...defaultTranslations,
 *     et: etTranslations,
 *   },
 * });
 */
export const etTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Internetiühendus puudub.',
  'core.network.timeout': 'Serveri vastus võtab liiga kaua aega.',
  'core.network.serverError': 'Serveril on probleemid. Proovige hetke pärast uuesti.',
  'core.network.notFound': 'Seda sisu ei leitud.',
  'core.network.rateLimited': 'Liiga palju taotlusi. Palun vähendage kiirust.',

  // Auth
  'core.auth.unauthenticated': 'Logi uuesti sisse.',
  'core.auth.forbidden': 'Teie kontol pole juurdepääsu sellele sisule.',
  'core.auth.refreshFailed': 'Teie seanssi ei saanud värskendada. Logige uuesti sisse.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Puudutage või klõpsake kuskil esitamise alustamiseks.',
  'core.policy.userGestureRequired': 'Heli lubamiseks puudutage.',
  'core.policy.pipDenied': 'Pilt pildis ei ole selles kontekstis lubatud.',
  'core.policy.fullscreenDenied': 'Täisekraan pole selles kontekstis lubatud.',
  'core.policy.wakeLockDenied': 'Ekraan võib esitamise ajal tuhmuda.',

  // Media
  'core.media.unsupported': 'See seade ei esita seda vormingut.',

  'core.player.problem': 'Pleieril on probleem.',
  'core.subtitles.unavailable': 'Subtiitrid pole saadaval.',
  'core.cast.stopped': 'Edastamine on peatunud.',
  'core.cast.unavailable': 'Edastamine teise seadmesse pole saadaval.',
  'core.cast.requestFailed': 'Vastuvõttev seade ei saa seda päringut täita.',
  'core.lyrics.unavailable': 'Laulusõnad pole saadaval.',
  'core.policy.outputPickUnavailable': 'Selles seadmes ei saa heliväljundit muuta.',
  'core.policy.audioOutputBlocked': 'Heliväljundi muutmine blokeeriti.',
  'core.policy.audioOutputPermissionDenied': 'Selle heliväljundi kasutamiseks ei antud luba.',
  'core.policy.audioOutputGone': 'See heliväljund pole enam saadaval.',
  'core.policy.audioOutputFailed': 'Heliväljundit ei saanud muuta.',
  'core.policy.audioOutputTimeout': 'Heliväljund ei vastanud õigel ajal.',
  'core.media.video': 'See seade ei esita seda videot.',
  'core.media.screen': 'See ekraan ei saa seda videot näidata.',
  'core.media.sound': 'See seade ei esita seda heli.',
  'core.media.output': 'Teie heliväljund ei võta seda heli vastu.',
  'core.media.decodeFailed': 'Esitamine ebaõnnestus — lülitus järgmisele saadaolevale allikale.',
  'core.media.allDecodeFailed': 'Seda ei saa siin esitada.',

  // DRM
  'core.drm.outputProtection': 'Teie kuvar ei vasta selle sisu kaitsevajadusele.',
  'core.drm.licenseFailed': 'Selle sisu litsentsi ei õnnestunud saada.',
  'core.drm.keySystemUnsupported': 'See seade ei esita kaitstud faile.',

  // State / dev
  'core.state.queueEmpty': 'Järjekorras pole midagi.',
  'core.state.notReady': 'Pleier pole veel valmis.',

  // A11y announcements
  'core.a11y.playing': '{title} esitamine',
  'core.a11y.paused': 'Peatatud',
  'core.a11y.stopped': 'Peatatud',
  'core.a11y.seeking': 'Otsing aadressile {time}',
  'core.a11y.trackChange': 'Nüüd esitatakse {title}',
  'core.a11y.error': 'Esitamise ajal tekkis tõrge',
  'core.a11y.muted': 'Helivaikne',
  'core.a11y.unmuted': 'Heli sisse',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Esitamine on peatatud — teine vahekaart esitatakse nüüd.',
  'plugin.media-session.unsupported': 'OS-i meediakontrollid pole selles brauseris saadaval.',

  // Põhjused: seade ja ekraan
  'core.reason.video_codec_missing': 'See seade ei suuda esitada {codec}-videot.',
  'core.reason.sound_codec_missing': 'See seade ei suuda esitada {codec}-heli.',
  'core.reason.container_unsupported': 'See esitaja ei ava {source}-faile.',
  'core.reason.video_profile_unsupported': 'See seade ei esita seda tüüpi {codec}.',
  'core.reason.video_chroma_unsupported': 'See seade ei näita {source} värvidetaile.',
  'core.reason.video_bit_depth_unsupported': 'Video on {source}-bitine. See seade esitab kuni {device}-bitist.',
  'core.reason.video_hdr_format_unsupported': 'See seade ei esita HDR-versiooni {source}.',
  'core.reason.video_size_unsupported': 'Pilt on sellele seadmele liiga suur.',
  'core.reason.video_frame_rate_unsupported': 'Videol on {source} kaadrit sekundis. See seade esitab kuni {device}.',
  'core.reason.video_level_unsupported': 'Video on sellele seadmele liiga koormav.',
  'core.reason.video_bitrate_unsupported': 'Videos on rohkem andmeid, kui see seade suudab lugeda.',
  'core.reason.video_interlaced_unsupported': 'See seade ei esita läbiva skanneeringuga videot.',
  'core.reason.screen_no_hdr': 'See ekraan ei näita HDR-i.',
  'core.reason.screen_hdr_format_unsupported': 'See ekraan ei näita {source}.',
  'core.reason.sound_version_unsupported': 'See seade ei esita seda {codec}-heli versiooni.',
  'core.reason.sound_channels_unsupported': 'Helil on {source} kanalit. See seade esitab kuni {device}.',
  'core.reason.sound_sample_rate_unsupported': 'See seade ei esita {source} Hz heli.',
  'core.reason.sound_bit_depth_unsupported': 'See seade ei esita {source}-bitist heli.',
  'core.reason.output_passthrough_unsupported': 'Teie kõlar või vastuvõtja ei võta vastu {source}-heli.',
  'core.reason.output_channels_unsupported': 'Teie heliväljund võtab vastu kuni {device} kanalit.',
  'core.reason.output_sample_rate_unsupported': 'Teie heliväljund ei võta vastu {source} Hz.',
  'core.reason.video_property_unsupported': 'See seade ei esita seda videot ({property}).',
  'core.reason.screen_property_unsupported': 'See ekraan ei saa seda videot näidata ({property}).',
  'core.reason.sound_property_unsupported': 'See seade ei esita seda heli ({property}).',
  'core.reason.output_property_unsupported': 'Teie heliväljund ei võta seda heli vastu ({property}).',
  'core.reason.container_codec_pair_unsupported': 'See esitaja ei esita sellist tüüpi failis {codec}.',
  'core.reason.video_combination_unsupported': 'See suurus ja kaadrisagedus koos on sellele seadmele liiga palju.',
  'core.reason.sound_combination_unsupported': 'See seade ei esita seda heli selles vormis.',

  // Põhjused: mõõdetud sellel seadmel
  'core.reason.measured_decode_error': 'See versioon peatus sellel seadmel.',
  'core.reason.measured_black_picture': 'See versioon ei näidanud sellel seadmel pilti.',
  'core.reason.measured_no_sound': 'See versioon ei andnud sellel seadmel heli.',

  // Põhjused: praegu
  'core.reason.device_hot': 'Seade on selle kvaliteedi jaoks liiga kuum.',
  'core.reason.device_busy': 'Seade on selle kvaliteedi jaoks liiga hõivatud.',
  'core.reason.power_saving': 'Energiasäästurežiim on sees.',
  'core.reason.low_memory': 'Seadmel on vähe mälu.',
  'core.reason.decoders_in_use': 'Teine rakendus esitab videot.',
  'core.reason.screen_hdcp_missing': 'Kaabel või ekraan ei luba kaitstud videot.',
  'core.reason.turned_off_by_user': 'See on seadetes välja lülitatud.',
  'core.reason.output_in_use': 'Heliväljundit kasutab mõni teine rakendus.',
  'core.reason.line_too_slow': 'Teie ühendus on selle versiooni jaoks liiga aeglane.',

  // Põhjused: mis siiski töötab
  'core.reason.system_says_smooth': 'Esitub hästi.',
  'core.reason.system_says_yes': 'Saab avada.',
  'core.reason.system_says_rough': 'Esitub, kuid võib katkeda.',
  'core.reason.no_decoder_chip': 'Esitub ilma videokiibita, seetõttu võib katkeda.',
  'core.reason.measured_smooth': 'Varem esitus sellel seadmel hästi.',
  'core.reason.measured_dropped_frames': 'Varem katkes sellel seadmel.',
  'core.reason.screen_shows_range': 'Ekraan näitab seda just sellisena, nagu see on.',
  'core.reason.screen_shows_base_range': 'Ekraan näitab seda HDR-videot ilma lisaandmeteta.',
  'core.reason.screen_range_mapped': 'HDR kuvatakse tavalise värvina.',
  'core.reason.output_plays': 'Heli esitub.',
  'core.reason.output_passthrough': 'Heli läheb muutmata teie vastuvõtjasse.',
  'core.reason.output_bit_perfect': 'Heli ei muudeta üldse.',
  'core.reason.output_resampled': 'Heli teisendatakse teisele diskreetimissagedusele.',
  'core.reason.output_downmixed': 'Ümbritsev heli esitatakse vähemate kanalitega.',
  'core.reason.line_fits': 'Teie ühendus on piisavalt kiire.',

  // Põhjused: teadmata
  'core.reason.system_no_answer': 'Seade ei vastanud. Proovime uuesti.',
  'core.reason.system_unreliable': 'Seadme vastust ei saa usaldada. Proovime uuesti.',
  'core.reason.source_value_missing': 'Selle faili kohta puudub andmeid. Proovime uuesti.',
  'core.reason.line_not_measured': 'Ühendust pole veel mõõdetud.',

  // Põhjused: server ja fail
  'core.reason.network_unreachable': 'Serverini ei ole võimalik jõuda.',
  'core.reason.source_missing': 'See fail ei ole praegu serveris.',
  'core.reason.source_corrupt': 'See fail on vigane.',
  'core.reason.source_protected': 'See fail on kopeerimise eest kaitstud.',
  'core.reason.access_denied': 'Teil ei ole sellele juurdepääsu.',
  'core.reason.server_error': 'Serveril on probleem.',
  'core.reason.server_busy': 'Server on hõivatud teiste vaatajatega.',
  'core.reason.server_cannot_make': 'See server ei saa teha veel ühte versiooni.',
  'core.reason.offer_stale': 'Fail on muutunud.',
  'core.reason.stopped_by_user': 'Peatatud.',
  'core.reason.engine_failed': 'Pleier ei käivitu.',
  'core.reason.unexplained_error': 'Seda ei saa siin esitada.',
  'core.reason.nothing_left': 'Siin ei esitata ühtegi selle versiooni: {reason}.',
};

export default etTranslations;
