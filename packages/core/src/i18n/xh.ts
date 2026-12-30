// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Xhosa core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'xh',
 *   translations: {
 *     ...defaultTranslations,
 *     xh: xhTranslations,
 *   },
 * });
 */
export const xhTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Ayikho ikhonnekshini ye-intanethi.',
  'core.network.timeout': 'Iseva ithatha ixesha elide ukuphendula.',
  'core.network.serverError': 'Isirveyi inemingxaki. Zama kwakhona emomtweni.',
  'core.network.notFound': 'Elo noxulo alizukwazi ukufunyanwa.',
  'core.network.rateLimited': 'Imibuzo emininzi kakhulu. Cela ukuba khula.',

  // Auth
  'core.auth.unauthenticated': 'Ngena kwakhona.',
  'core.auth.forbidden': 'I-akhawunti yakho ayinabvumelwano lokungena kule noxulo.',
  'core.auth.refreshFailed': 'Izalamele ukuvuselela uhlobo lwakho. Buya kuqala ngokuthula.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Thintelana okanye cofa kunaphi na ukuqalela ukulunguleleka.',
  'core.policy.userGestureRequired': 'Thintelela ukuvula umsebenzi wesandi.',
  'core.policy.pipDenied': 'Isithombe kumthombo wesithombe akuvumelekanga kule ngxelo.',
  'core.policy.fullscreenDenied': 'Isikrini esigqithisileyo akuvumelekanga kule ngxelo.',
  'core.policy.wakeLockDenied': 'Isikrini sinokufa ubumnyama ngexesha lokusasaza.',

  // Media
  'core.media.unsupported': 'Esi sixhobo asikwazi ukudlala le fomati.',

  'core.player.problem': 'Isidlali sinengxaki.',
  'core.subtitles.unavailable': 'Imibhalo engezantsi ayifumaneki.',
  'core.cast.stopped': 'Ukusasaza kuyekile.',
  'core.cast.unavailable': 'Ukusasaza kwesinye isixhobo akufumaneki.',
  'core.cast.requestFailed': 'Isixhobo esamkelayo asikwazi ukugqiba esi sicelo.',
  'core.lyrics.unavailable': 'Amagama engoma akafumaneki.',
  'core.policy.outputPickUnavailable': 'Imveliso yesandi ayinakutshintshwa kwesi sixhobo.',
  'core.policy.audioOutputBlocked': 'Ukutshintsha imveliso yesandi kuthintelwe.',
  'core.policy.audioOutputPermissionDenied': 'Imvume yokusebenzisa le mveliso yesandi yaliwe.',
  'core.policy.audioOutputGone': 'Le mveliso yesandi ayisafumaneki.',
  'core.policy.audioOutputFailed': 'Imveliso yesandi ayikwazanga kutshintshwa.',
  'core.policy.audioOutputTimeout': 'Imveliso yesandi ayiphendulanga kwangethuba.',
  'core.media.video': 'Esi sixhobo asivuli le vidiyo.',
  'core.media.screen': 'Esi sikrini asikwazi ukubonisa le vidiyo.',
  'core.media.sound': 'Esi sixhobo asivuli esi sandi.',
  'core.media.output': 'Iphuma yesandi yakho ayamkeli esi sandi.',
  'core.media.decodeFailed': 'Ukulunguleleka kwathandeka - ukutshintshelwa kwi-source elandelayo.',
  'core.media.allDecodeFailed': 'Oku akunakudlalwa apha.',

  // DRM
  'core.drm.outputProtection': 'Iskrini yakho ayingahambi izibango zokhuseleko kale noxulo.',
  'core.drm.licenseFailed': 'Ayikho iselula efumanekayo kale noxulo.',
  'core.drm.keySystemUnsupported': 'Esi sixhobo asikwazi ukudlala iifayile ezikhuselweyo.',

  // State / dev
  'core.state.queueEmpty': 'Ayikho nto kwilayini.',
  'core.state.notReady': 'Umdlali akambi ulungele.',

  // A11y announcements
  'core.a11y.playing': 'Ukulunguleleka {title}',
  'core.a11y.paused': 'Kumile',
  'core.a11y.stopped': 'Imiselwe',
  'core.a11y.seeking': 'Ukuphucula {time}',
  'core.a11y.trackChange': 'Ngoku ukulunguleleka {title}',
  'core.a11y.error': 'Impilo yenzeka ngexesha lokusasaza',
  'core.a11y.muted': 'Ukutula',
  'core.a11y.unmuted': 'Umsebenzi ovulekile',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Ukulunguleleka kumile - enye ithebhu ngoku ilunguleleka.',
  'plugin.media-session.unsupported': 'Izisombululo zesixhobo ze-OS azikhona kule umbuki.',
  // Izizathu: isixhobo nesikrini
  'core.reason.video_codec_missing': 'Esi sixhobo asikwazi ukuvula ividiyo {codec}.',
  'core.reason.sound_codec_missing': 'Esi sixhobo asikwazi ukuvula isandi {codec}.',
  'core.reason.container_unsupported': 'Esi sicimi-mdlalo asivuli iifayile {source}.',
  'core.reason.video_profile_unsupported': 'Esi sixhobo asivuli olu hlobo lwe-{codec}.',
  'core.reason.video_chroma_unsupported': 'Esi sixhobo asibonisi iinkcukacha zombala {source}.',
  'core.reason.video_bit_depth_unsupported': 'Ividiyo ine-{source}-bit. Esi sixhobo sivula ukuya kuthi ga {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Esi sixhobo asivuli uhlobo lwe-HDR {source}.',
  'core.reason.video_size_unsupported': 'Umfanekiso mkhulu kakhulu kwesi sixhobo.',
  'core.reason.video_frame_rate_unsupported': 'Ividiyo inemifanekiso {source} ngomzuzwana. Esi sixhobo sivula ukuya kuthi ga {device}.',
  'core.reason.video_level_unsupported': 'Ividiyo inzima kakhulu kwesi sixhobo.',
  'core.reason.video_bitrate_unsupported': 'Ividiyo inedatha ngaphezu kwesi sixhobo esinokuyifunda.',
  'core.reason.video_interlaced_unsupported': 'Esi sixhobo asivuli ividiyo ye-interlaced.',
  'core.reason.screen_no_hdr': 'Esi sikrini asibonisi i-HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Esi sikrini asibonisi {source}.',
  'core.reason.sound_version_unsupported': 'Esi sixhobo asivuli le nguqulo ye-{codec} yesandi.',
  'core.reason.sound_channels_unsupported': 'Isandi sinemicimbi {source}. Esi sixhobo sivula ukuya kuthi ga {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Esi sixhobo asivuli isandi se-{source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Esi sixhobo asivuli isandi se-{source}-bit.',
  'core.reason.output_passthrough_unsupported': 'Isipikha okanye i-receiver yakho ayamkeli isandi {source}.',
  'core.reason.output_channels_unsupported': 'Iphuma yesandi yakho yamkela ukuya kuthi ga {device} imicimbi.',
  'core.reason.output_sample_rate_unsupported': 'Iphuma yesandi yakho ayamkeli {source} Hz.',
  'core.reason.video_property_unsupported': 'Esi sixhobo asivuli le vidiyo ({property}).',
  'core.reason.screen_property_unsupported': 'Esi sikrini asikwazi ukubonisa le vidiyo ({property}).',
  'core.reason.sound_property_unsupported': 'Esi sixhobo asivuli esi sandi ({property}).',
  'core.reason.output_property_unsupported': 'Iphuma yesandi yakho ayamkeli esi sandi ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Esi sicimi-mdlalo asivuli i-{codec} kolu hlobo lwefayile.',
  'core.reason.video_combination_unsupported': 'Loo bungakanani nezinga lemifanekiso kunye kunzima kakhulu kwesi sixhobo.',
  'core.reason.sound_combination_unsupported': 'Esi sixhobo asivuli esi sandi ngale ndlela.',

  // Izizathu: ilinganiswe kwesi sixhobo
  'core.reason.measured_decode_error': 'Le nguqulo imisile kwesi sixhobo.',
  'core.reason.measured_black_picture': 'Le nguqulo ayibonisanga mfanekiso kwesi sixhobo.',
  'core.reason.measured_no_sound': 'Le nguqulo ayinikanga sandi kwesi sixhobo.',

  // Izizathu: okwangoku
  'core.reason.device_hot': 'Isixhobo sishushu kakhulu kolu mgangatho.',
  'core.reason.device_busy': 'Isixhobo sikhathazekile kakhulu kolu mgangatho.',
  'core.reason.power_saving': 'Ukonga amandla kuvulekile.',
  'core.reason.low_memory': 'Isixhobo sinememori encinci.',
  'core.reason.decoders_in_use': 'Enye i-app idlala ividiyo.',
  'core.reason.screen_hdcp_missing': 'Ikhebhile okanye isikrini azivumeli ividiyo ekhuselweyo.',
  'core.reason.turned_off_by_user': 'Oku kucinyiwe kwiisetingi.',
  'core.reason.output_in_use': 'Esinye isicelo sisebenzisa iphuma yesandi.',
  'core.reason.line_too_slow': 'Ikhonnekshini yakho icothe kakhulu kolu hlobo.',

  // Izizathu: okusele kuyasebenza
  'core.reason.system_says_smooth': 'Iyavula kakuhle.',
  'core.reason.system_says_yes': 'Ingavulwa.',
  'core.reason.system_says_rough': 'Iyavula, kodwa inokuqhaqhazela.',
  'core.reason.no_decoder_chip': 'Iyavula ngaphandle kwechip yevidiyo, ngoko inokuqhaqhazela.',
  'core.reason.measured_smooth': 'Ngaphambili yavula kakuhle kwesi sixhobo.',
  'core.reason.measured_dropped_frames': 'Ngaphambili yaqhaqhazela kwesi sixhobo.',
  'core.reason.screen_shows_range': 'Isikrini sibonisa njengoko kunjalo.',
  'core.reason.screen_shows_base_range': 'Isikrini sibonisa le vidiyo ye-HDR ngaphandle kwedatha eyongezelelweyo.',
  'core.reason.screen_range_mapped': 'I-HDR ibonakala njengombala oqhelekileyo.',
  'core.reason.output_plays': 'Isandi siyadlala.',
  'core.reason.output_passthrough': 'Isandi siya kwi-receiver yakho singatshintshwanga.',
  'core.reason.output_bit_perfect': 'Isandi asitshintshwa nakancinci.',
  'core.reason.output_resampled': 'Isandi sitshintshelwa kwelinye izinga le-sample.',
  'core.reason.output_downmixed': 'I-surround iyadlala ngemicimbi emincinci.',
  'core.reason.line_fits': 'Ikhonnekshini yakho ikhawuleza ngokwaneleyo.',

  // Izizathu: akaziwa
  'core.reason.system_no_answer': 'Isixhobo asiphendulanga. Siza kuzama.',
  'core.reason.system_unreliable': 'Impendulo yesixhobo ayithembeki. Siza kuzama.',
  'core.reason.source_value_missing': 'Olunye ulwazi malunga nale fayile alukho. Siza kuzama.',
  'core.reason.line_not_measured': 'Ikhonnekshini ayikalinganiswa.',

  // Izizathu: isirveyi nefayile
  'core.reason.network_unreachable': 'Isirveyi ayifikeleleki.',
  'core.reason.source_missing': 'Le fayile ayikho kwisirveyi okwangoku.',
  'core.reason.source_corrupt': 'Le fayile yonakele.',
  'core.reason.source_protected': 'Le fayile ikhuselwe ekukopisweni.',
  'core.reason.access_denied': 'Awunalungelo lokufikelela kule nto.',
  'core.reason.server_error': 'Iseva inengxaki.',
  'core.reason.server_busy': 'Isirveyi ikhathazekile ngabanye abalungeleli.',
  'core.reason.server_cannot_make': 'Esi sirveyi asikwazi ukwenza enye nguqulo.',
  'core.reason.offer_stale': 'Ifayile itshintshile.',
  'core.reason.stopped_by_user': 'Imisiwe.',
  'core.reason.engine_failed': 'Isidlali asikwazi ukuqala.',
  'core.reason.unexplained_error': 'Oku akunakudlalwa apha.',
  'core.reason.nothing_left': 'Akukho nguqulo yale nto edlalayo apho: {reason}.',
};

export default xhTranslations;
