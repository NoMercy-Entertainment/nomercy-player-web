// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Finnish core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'fi',
 *   translations: {
 *     ...defaultTranslations,
 *     fi: fiTranslations,
 *   },
 * });
 */
export const fiTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Ei internet-yhteyttä.',
  'core.network.timeout': 'Palvelin vastaa liian hitaasti.',
  'core.network.serverError': 'Palvelimella on ongelmia. Yritä hetken kuluttua.',
  'core.network.notFound': 'Tätä sisältöä ei löytynyt.',
  'core.network.rateLimited': 'Liian monta pyyntöä. Ole hyvä ja hidasta.',

  // Auth
  'core.auth.unauthenticated': 'Kirjaudu uudelleen sisään.',
  'core.auth.forbidden': 'Tililläsi ei ole pääsyä tähän sisältöön.',
  'core.auth.refreshFailed': 'Istuntosi päivittäminen epäonnistui. Kirjaudu uudelleen sisään.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Napauta tai napsauta missä tahansa aloittaaksesi toiston.',
  'core.policy.userGestureRequired': 'Napauta ottaaksesi äänen käyttöön.',
  'core.policy.pipDenied': 'Kuva kuvassa ei ole sallittu tässä yhteydessä.',
  'core.policy.fullscreenDenied': 'Koko näyttö ei ole sallittu tässä yhteydessä.',
  'core.policy.wakeLockDenied': 'Näyttö voi himmentyä toiston aikana.',

  // Media
  'core.media.unsupported': 'Tämä laite ei toista tätä muotoa.',

  'core.player.problem': 'Soittimessa on ongelma.',
  'core.subtitles.unavailable': 'Tekstityksiä ei ole saatavilla.',
  'core.cast.stopped': 'Suoratoisto toiseen laitteeseen on päättynyt.',
  'core.cast.unavailable': 'Suoratoisto toiseen laitteeseen ei ole käytettävissä.',
  'core.cast.requestFailed': 'Vastaanottava laite ei voi toteuttaa tätä pyyntöä.',
  'core.lyrics.unavailable': 'Sanoitukset eivät ole saatavilla.',
  'core.policy.outputPickUnavailable': 'Äänilähtöä ei voi vaihtaa tässä laitteessa.',
  'core.policy.audioOutputBlocked': 'Äänilähdön vaihto estettiin.',
  'core.policy.audioOutputPermissionDenied': 'Tämän äänilähdön käyttöoikeus evättiin.',
  'core.policy.audioOutputGone': 'Tämä äänilähtö ei ole enää käytettävissä.',
  'core.policy.audioOutputFailed': 'Äänilähdön vaihto epäonnistui.',
  'core.policy.audioOutputTimeout': 'Äänilähtö ei vastannut ajoissa.',
  'core.media.video': 'Tämä laite ei toista tätä videota.',
  'core.media.screen': 'Tämä näyttö ei voi näyttää tätä videota.',
  'core.media.sound': 'Tämä laite ei toista tätä ääntä.',
  'core.media.output': 'Äänilähtösi ei hyväksy tätä ääntä.',
  'core.media.decodeFailed': 'Toiston epäonnistuminen — vaihdetaan seuraavaan käytettävissä olevaan lähteeseen.',
  'core.media.allDecodeFailed': 'Tätä ei voi toistaa täällä.',

  // DRM
  'core.drm.outputProtection': 'Näyttösi ei täytä tämän sisällön suojausvaatimuksia.',
  'core.drm.licenseFailed': 'Tämän sisällön lisenssiä ei voitu saada.',
  'core.drm.keySystemUnsupported': 'Tämä laite ei toista suojattuja tiedostoja.',

  // State / dev
  'core.state.queueEmpty': 'Jonossa ei ole mitään.',
  'core.state.notReady': 'Soitin ei ole vielä valmis.',

  // A11y announcements
  'core.a11y.playing': 'Toistetaan {title}',
  'core.a11y.paused': 'Pysäytetty',
  'core.a11y.stopped': 'Pysäytetty',
  'core.a11y.seeking': 'Etsitään {time}',
  'core.a11y.trackChange': 'Toistetaan nyt {title}',
  'core.a11y.error': 'Toiston aikana tapahtui virhe',
  'core.a11y.muted': 'Ääni pois',
  'core.a11y.unmuted': 'Ääni päällä',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Toisto pysäytettiin — toinen välilehti on nyt toistossa.',
  'plugin.media-session.unsupported': 'Käyttöjärjestelmän mediaohjainta ei ole saatavilla tässä selaimessa.',

  // Syyt: laite ja näyttö
  'core.reason.video_codec_missing': 'Tämä laite ei pysty toistamaan {codec}-videota.',
  'core.reason.sound_codec_missing': 'Tämä laite ei pysty toistamaan {codec}-ääntä.',
  'core.reason.container_unsupported': 'Tämä soitin ei avaa {source}-tiedostoja.',
  'core.reason.video_profile_unsupported': 'Tämä laite ei toista tämäntyyppistä {codec}-videota.',
  'core.reason.video_chroma_unsupported': 'Tämä laite ei näytä {source}-väritietoja.',
  'core.reason.video_bit_depth_unsupported': 'Video on {source}-bittinen. Tämä laite toistaa enintään {device}-bittisen.',
  'core.reason.video_hdr_format_unsupported': 'Tämä laite ei toista HDR-versiota {source}.',
  'core.reason.video_size_unsupported': 'Kuva on liian suuri tälle laitteelle.',
  'core.reason.video_frame_rate_unsupported': 'Videossa on {source} kuvaa sekunnissa. Tämä laite toistaa enintään {device}.',
  'core.reason.video_level_unsupported': 'Video on tälle laitteelle liian raskas.',
  'core.reason.video_bitrate_unsupported': 'Videossa on enemmän dataa kuin tämä laite pystyy lukemaan.',
  'core.reason.video_interlaced_unsupported': 'Tämä laite ei toista lomitettua videota.',
  'core.reason.screen_no_hdr': 'Tämä näyttö ei näytä HDR:ää.',
  'core.reason.screen_hdr_format_unsupported': 'Tämä näyttö ei näytä {source}-muotoa.',
  'core.reason.sound_version_unsupported': 'Tämä laite ei toista tätä {codec}-äänen versiota.',
  'core.reason.sound_channels_unsupported': 'Äänessä on {source} kanavaa. Tämä laite toistaa enintään {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Tämä laite ei toista {source} Hz:n ääntä.',
  'core.reason.sound_bit_depth_unsupported': 'Tämä laite ei toista {source}-bittistä ääntä.',
  'core.reason.output_passthrough_unsupported': 'Kaiuttimesi tai vahvistimesi ei hyväksy {source}-ääntä.',
  'core.reason.output_channels_unsupported': 'Äänilähtösi hyväksyy enintään {device} kanavaa.',
  'core.reason.output_sample_rate_unsupported': 'Äänilähtösi ei hyväksy {source} Hz:ä.',
  'core.reason.video_property_unsupported': 'Tämä laite ei toista tätä videota ({property}).',
  'core.reason.screen_property_unsupported': 'Tämä näyttö ei voi näyttää tätä videota ({property}).',
  'core.reason.sound_property_unsupported': 'Tämä laite ei toista tätä ääntä ({property}).',
  'core.reason.output_property_unsupported': 'Äänilähtösi ei hyväksy tätä ääntä ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Tämä soitin ei toista {codec}-koodattua sisältöä tässä tiedostotyypissä.',
  'core.reason.video_combination_unsupported': 'Tämä koko ja kuvataajuus yhdessä ovat tälle laitteelle liikaa.',
  'core.reason.sound_combination_unsupported': 'Tämä laite ei toista tätä ääntä tässä muodossa.',

  // Syyt: mitattu tällä laitteella
  'core.reason.measured_decode_error': 'Tämä versio pysähtyi tällä laitteella.',
  'core.reason.measured_black_picture': 'Tämä versio ei näyttänyt kuvaa tällä laitteella.',
  'core.reason.measured_no_sound': 'Tämä versio ei antanut ääntä tällä laitteella.',

  // Syyt: juuri nyt
  'core.reason.device_hot': 'Laite on liian kuuma tälle laadulle.',
  'core.reason.device_busy': 'Laite on liian kiireinen tälle laadulle.',
  'core.reason.power_saving': 'Virransäästö on päällä.',
  'core.reason.low_memory': 'Laitteen muisti on vähissä.',
  'core.reason.decoders_in_use': 'Toinen sovellus toistaa videota.',
  'core.reason.screen_hdcp_missing': 'Kaapeli tai näyttö ei salli suojattua videota.',
  'core.reason.turned_off_by_user': 'Tämä on pois käytöstä asetuksissa.',
  'core.reason.output_in_use': 'Toinen sovellus käyttää äänilähtöä.',
  'core.reason.line_too_slow': 'Yhteytesi on tälle versiolle liian hidas.',

  // Syyt: mikä silti onnistuu
  'core.reason.system_says_smooth': 'Toistuu hyvin.',
  'core.reason.system_says_yes': 'Voidaan avata.',
  'core.reason.system_says_rough': 'Toistuu, mutta voi takkuilla.',
  'core.reason.no_decoder_chip': 'Toistuu ilman videopiiriä, joten se voi takkuilla.',
  'core.reason.measured_smooth': 'Toistui aiemmin hyvin tällä laitteella.',
  'core.reason.measured_dropped_frames': 'Takkuili aiemmin tällä laitteella.',
  'core.reason.screen_shows_range': 'Näyttö näyttää sen sellaisena kuin se on.',
  'core.reason.screen_shows_base_range': 'Näyttö näyttää tämän HDR-videon ilman lisädataa.',
  'core.reason.screen_range_mapped': 'HDR näytetään tavallisena värinä.',
  'core.reason.output_plays': 'Ääni toistuu.',
  'core.reason.output_passthrough': 'Ääni menee vahvistimeesi muuttamattomana.',
  'core.reason.output_bit_perfect': 'Ääntä ei muuteta lainkaan.',
  'core.reason.output_resampled': 'Ääni muunnetaan toiselle näytteenottotaajuudelle.',
  'core.reason.output_downmixed': 'Surround toistetaan vähemmillä kanavilla.',
  'core.reason.line_fits': 'Yhteytesi on riittävän nopea.',

  // Syyt: tuntematon
  'core.reason.system_no_answer': 'Laite ei vastannut. Yritämme.',
  'core.reason.system_unreliable': 'Laitteen vastaukseen ei voi luottaa. Yritämme.',
  'core.reason.source_value_missing': 'Tästä tiedostosta puuttuu tieto. Yritämme.',
  'core.reason.line_not_measured': 'Yhteyttä ei ole vielä mitattu.',

  // Syyt: palvelin ja tiedosto
  'core.reason.network_unreachable': 'Palvelimeen ei saada yhteyttä.',
  'core.reason.source_missing': 'Tämä tiedosto ei ole nyt palvelimella.',
  'core.reason.source_corrupt': 'Tämä tiedosto on vioittunut.',
  'core.reason.source_protected': 'Tämä tiedosto on suojattu kopioimista vastaan.',
  'core.reason.access_denied': 'Sinulla ei ole pääsyä tähän.',
  'core.reason.server_error': 'Palvelimessa on ongelma.',
  'core.reason.server_busy': 'Palvelin on kiireinen muiden katsojien kanssa.',
  'core.reason.server_cannot_make': 'Tämä palvelin ei pysty tekemään toista versiota.',
  'core.reason.offer_stale': 'Tiedosto on muuttunut.',
  'core.reason.stopped_by_user': 'Pysäytetty.',
  'core.reason.engine_failed': 'Soitin ei käynnisty.',
  'core.reason.unexplained_error': 'Tätä ei voi toistaa täällä.',
  'core.reason.nothing_left': 'Mikään tämän versio ei toistu täällä: {reason}.',
};

export default fiTranslations;
