// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Icelandic core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'is',
 *   translations: {
 *     ...defaultTranslations,
 *     is: isTranslations,
 *   },
 * });
 */
export const isTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Engin internettenging.',
  'core.network.timeout': 'Þjónninn er of lengi að svara.',
  'core.network.serverError': 'Þjónninn á í vandræðum. Reyndu aftur eftir stund.',
  'core.network.notFound': 'Ekki var hægt að finna þennan efni.',
  'core.network.rateLimited': 'Of margar beiðnir. Bíddu þér.',

  // Auth
  'core.auth.unauthenticated': 'Skráðu þig inn aftur.',
  'core.auth.forbidden': 'Aðgangur reikningsins þíns nær ekki til þessa efnis.',
  'core.auth.refreshFailed': 'Ekki var hægt að endurnýja setuna þína. Skráðu þig aftur inn.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Snerttu eða smelltu hvers staðar til að hefja afspilun.',
  'core.policy.userGestureRequired': 'Snerttu til að virkja hljóð.',
  'core.policy.pipDenied': 'Mynd-í-mynd er ekki leyfð í þessu samhengi.',
  'core.policy.fullscreenDenied': 'Fullan skjá er ekki leyfð í þessu samhengi.',
  'core.policy.wakeLockDenied': 'Skjárinn gæti orðið dimmari meðan á afspilun stendur.',

  // Media
  'core.media.unsupported': 'Þetta tæki spilar ekki þetta snið.',

  'core.player.problem': 'Vandamál er í spilaranum.',
  'core.subtitles.unavailable': 'Skjátexti er ekki tiltækur.',
  'core.cast.stopped': 'Útsendingin hefur stöðvast.',
  'core.cast.unavailable': 'Útsending í annað tæki er ekki tiltæk.',
  'core.cast.requestFailed': 'Móttökutækið getur ekki lokið þessari beiðni.',
  'core.lyrics.unavailable': 'Söngtextinn er ekki tiltækur.',
  'core.policy.outputPickUnavailable': 'Ekki er hægt að breyta hljóðúttakinu á þessu tæki.',
  'core.policy.audioOutputBlocked': 'Lokað var fyrir breytingu á hljóðúttaki.',
  'core.policy.audioOutputPermissionDenied': 'Leyfi til að nota þetta hljóðúttak var synjað.',
  'core.policy.audioOutputGone': 'Þetta hljóðúttak er ekki lengur tiltækt.',
  'core.policy.audioOutputFailed': 'Ekki tókst að breyta hljóðúttaki.',
  'core.policy.audioOutputTimeout': 'Hljóðúttakið svaraði ekki í tæka tíð.',
  'core.media.video': 'Þetta tæki spilar ekki þetta myndband.',
  'core.media.screen': 'Þessi skjár getur ekki sýnt þetta myndband.',
  'core.media.sound': 'Þetta tæki spilar ekki þetta hljóð.',
  'core.media.output': 'Hljóðúttakið þitt tekur ekki við þessu hljóði.',
  'core.media.decodeFailed': 'Afspilun mistókst — skiptum yfir á næsta fáanlega uppsprettu.',
  'core.media.allDecodeFailed': 'Ekki er hægt að spila þetta hér.',

  // DRM
  'core.drm.outputProtection': 'Skjárinn þinn stenst ekki verndarkröfur fyrir þennan efni.',
  'core.drm.licenseFailed': 'Ekki var hægt að fá leyfi fyrir þennan efni.',
  'core.drm.keySystemUnsupported': 'Þetta tæki spilar ekki varðar skrár.',

  // State / dev
  'core.state.queueEmpty': 'Ekkert er í biðröðinni.',
  'core.state.notReady': 'Spilari er ekki tilbúinn ennþá.',

  // A11y announcements
  'core.a11y.playing': 'Spilar {title}',
  'core.a11y.paused': 'Í bið',
  'core.a11y.stopped': 'Stöðvað',
  'core.a11y.seeking': 'Leita að {time}',
  'core.a11y.trackChange': 'Spilar nú {title}',
  'core.a11y.error': 'Villa kom upp meðan á afspilun stóð',
  'core.a11y.muted': 'Þaggað',
  'core.a11y.unmuted': 'Hljóð kveikt',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Afspilun sett í bið — annar flipi spilar nú.',
  'plugin.media-session.unsupported': 'Stjórnun miðla stýrikerfis er ekki tiltæk í þessum vafra.',

  'core.reason.video_codec_missing': 'Þetta tæki getur ekki spilað {codec}-myndband.',
  'core.reason.sound_codec_missing': 'Þetta tæki getur ekki spilað {codec}-hljóð.',
  'core.reason.container_unsupported': 'Þessi spilari opnar ekki {source}-skrár.',
  'core.reason.video_profile_unsupported': 'Þetta tæki spilar ekki þessa gerð af {codec}.',
  'core.reason.video_chroma_unsupported': 'Þetta tæki sýnir ekki {source} litaupplausn.',
  'core.reason.video_bit_depth_unsupported': 'Myndbandið er {source}-bita. Þetta tæki spilar allt að {device}-bita.',
  'core.reason.video_hdr_format_unsupported': 'Þetta tæki spilar ekki HDR-útgáfu {source}.',
  'core.reason.video_size_unsupported': 'Myndin er of stór fyrir þetta tæki.',
  'core.reason.video_frame_rate_unsupported': 'Myndbandið hefur {source} ramma á sekúndu. Þetta tæki spilar allt að {device}.',
  'core.reason.video_level_unsupported': 'Myndbandið er of þungt fyrir þetta tæki.',
  'core.reason.video_bitrate_unsupported': 'Myndbandið geymir meiri gögn en þetta tæki getur lesið.',
  'core.reason.video_interlaced_unsupported': 'Þetta tæki spilar ekki línuskipt myndband.',
  'core.reason.screen_no_hdr': 'Þessi skjár sýnir ekki HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Þessi skjár sýnir ekki {source}.',
  'core.reason.sound_version_unsupported': 'Þetta tæki spilar ekki þessa útgáfu af {codec}-hljóði.',
  'core.reason.sound_channels_unsupported': 'Hljóðið hefur {source} rásir. Þetta tæki spilar allt að {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Þetta tæki spilar ekki hljóð á {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Þetta tæki spilar ekki {source}-bita hljóð.',
  'core.reason.output_passthrough_unsupported': 'Hátalarinn þinn eða móttakarinn tekur ekki við {source}-hljóði.',
  'core.reason.output_channels_unsupported': 'Hljóðúttakið þitt tekur allt að {device} rásir.',
  'core.reason.output_sample_rate_unsupported': 'Hljóðúttakið þitt tekur ekki við {source} Hz.',
  'core.reason.video_property_unsupported': 'Þetta tæki spilar ekki þetta myndband ({property}).',
  'core.reason.screen_property_unsupported': 'Þessi skjár getur ekki sýnt þetta myndband ({property}).',
  'core.reason.sound_property_unsupported': 'Þetta tæki spilar ekki þetta hljóð ({property}).',
  'core.reason.output_property_unsupported': 'Hljóðúttakið þitt tekur ekki við þessu hljóði ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Þessi spilari spilar ekki {codec} í þessari gerð skráa.',
  'core.reason.video_combination_unsupported': 'Þessi stærð og rammatíðni saman eru of mikið fyrir þetta tæki.',
  'core.reason.sound_combination_unsupported': 'Þetta tæki spilar ekki þetta hljóð í þessu formi.',
  'core.reason.measured_decode_error': 'Þessi útgáfa stöðvaðist á þessu tæki.',
  'core.reason.measured_black_picture': 'Þessi útgáfa sýndi enga mynd á þessu tæki.',
  'core.reason.measured_no_sound': 'Þessi útgáfa gaf ekkert hljóð á þessu tæki.',
  'core.reason.device_hot': 'Tækið er of heitt fyrir þessi gæði.',
  'core.reason.device_busy': 'Tækið er of upptekið fyrir þessi gæði.',
  'core.reason.power_saving': 'Orkusparnaður er á.',
  'core.reason.low_memory': 'Tækið hefur of lítið minni.',
  'core.reason.decoders_in_use': 'Annað forrit spilar myndband.',
  'core.reason.screen_hdcp_missing': 'Snúran eða skjárinn leyfir ekki varið myndband.',
  'core.reason.turned_off_by_user': 'Slökkt er á þessu í stillingum.',
  'core.reason.output_in_use': 'Annað forrit notar hljóðúttakið.',
  'core.reason.line_too_slow': 'Tengingin þín er of hæg fyrir þessa útgáfu.',
  'core.reason.system_says_smooth': 'Spilast vel.',
  'core.reason.system_says_yes': 'Hægt er að opna þetta.',
  'core.reason.system_says_rough': 'Spilast, en getur hökt.',
  'core.reason.no_decoder_chip': 'Spilast án myndflögu, svo það getur hökt.',
  'core.reason.measured_smooth': 'Spilaðist vel áður á þessu tæki.',
  'core.reason.measured_dropped_frames': 'Hökti áður á þessu tæki.',
  'core.reason.screen_shows_range': 'Skjárinn sýnir það eins og það er.',
  'core.reason.screen_shows_base_range': 'Skjárinn sýnir þetta HDR-myndband án aukagagnanna.',
  'core.reason.screen_range_mapped': 'HDR er sýnt sem venjulegir litir.',
  'core.reason.output_plays': 'Hljóðið spilast.',
  'core.reason.output_passthrough': 'Hljóðið fer óbreytt til móttakarans.',
  'core.reason.output_bit_perfect': 'Hljóðið er alls ekki breytt.',
  'core.reason.output_resampled': 'Hljóðið er umreiknað í aðra samplatíðni.',
  'core.reason.output_downmixed': 'Surround er spilað með færri rásum.',
  'core.reason.line_fits': 'Tengingin þín er nógu hröð.',
  'core.reason.system_no_answer': 'Tækið svaraði ekki. Við reynum samt.',
  'core.reason.system_unreliable': 'Ekki er hægt að treysta svari tækisins. Við reynum samt.',
  'core.reason.source_value_missing': 'Upplýsingu um þessa skrá vantar. Við reynum samt.',
  'core.reason.line_not_measured': 'Tengingin hefur ekki verið mæld enn.',
  'core.reason.network_unreachable': 'Ekki næst samband við þjóninn.',
  'core.reason.source_missing': 'Þessi skrá er ekki á þjóninum núna.',
  'core.reason.source_corrupt': 'Þessi skrá er skemmd.',
  'core.reason.source_protected': 'Þessi skrá er vernduð gegn afritun.',
  'core.reason.access_denied': 'Þú hefur ekki aðgang að þessu.',
  'core.reason.server_error': 'Vandamál er á þjóninum.',
  'core.reason.server_busy': 'Þjónninn er upptekinn við aðra áhorfendur.',
  'core.reason.server_cannot_make': 'Þessi þjónn getur ekki búið til aðra útgáfu.',
  'core.reason.offer_stale': 'Skráin breyttist.',
  'core.reason.stopped_by_user': 'Stöðvað.',
  'core.reason.engine_failed': 'Spilarinn fer ekki í gang.',
  'core.reason.unexplained_error': 'Ekki er hægt að spila þetta hér.',
  'core.reason.nothing_left': 'Engin útgáfa af þessu spilast hér: {reason}.',
};

export default isTranslations;
