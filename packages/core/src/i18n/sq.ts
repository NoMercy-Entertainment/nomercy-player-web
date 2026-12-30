// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Albanian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'sq',
 *   translations: {
 *     ...defaultTranslations,
 *     sq: sqTranslations,
 *   },
 * });
 */
export const sqTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Nuk ka lidhje interneti.',
  'core.network.timeout': 'Serveri vonon shumë të përgjigjet.',
  'core.network.serverError': 'Serveri ka probleme. Provoni përsëri në një moment.',
  'core.network.notFound': 'Ai përmbajtje nuk mund të gjendet.',
  'core.network.rateLimited': 'Shumë kërkesa. Ju lutemi, ngadalësoni.',

  // Auth
  'core.auth.unauthenticated': 'Hyni përsëri.',
  'core.auth.forbidden': 'Llogaria juaj nuk ka qasje në këtë përmbajtje.',
  'core.auth.refreshFailed': 'Nuk mund të rifreskohej seanca juaj. Hyni përsëri.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Prekni ose klikoni diku për të filluar luajtjen.',
  'core.policy.userGestureRequired': 'Prekni për të aktivizuar audion.',
  'core.policy.pipDenied': 'Fotografia në fotografi nuk lejohet në këtë kontekst.',
  'core.policy.fullscreenDenied': 'Ekrani i plotë nuk lejohet në këtë kontekst.',
  'core.policy.wakeLockDenied': 'Ekrani mund të zbehet gjatë luajtjes.',

  // Media
  'core.media.unsupported': 'Kjo pajisje nuk e mbështet këtë format.',

  'core.player.problem': 'Luajtësi ka një problem.',
  'core.subtitles.unavailable': 'Titrat nuk janë të disponueshëm.',
  'core.cast.stopped': 'Transmetimi ka ndaluar.',
  'core.cast.unavailable': 'Transmetimi në pajisje tjetër nuk është i disponueshëm.',
  'core.cast.requestFailed': 'Pajisja marrëse nuk mund ta përfundojë këtë kërkesë.',
  'core.lyrics.unavailable': 'Teksti i këngës nuk është i disponueshëm.',
  'core.policy.outputPickUnavailable': 'Dalja e zërit nuk mund të ndryshohet në këtë pajisje.',
  'core.policy.audioOutputBlocked': 'Ndryshimi i daljes së zërit u bllokua.',
  'core.policy.audioOutputPermissionDenied': 'Leja për të përdorur këtë dalje zëri u refuzua.',
  'core.policy.audioOutputGone': 'Kjo dalje zëri nuk është më e disponueshme.',
  'core.policy.audioOutputFailed': 'Dalja e zërit nuk mund të ndryshohej.',
  'core.policy.audioOutputTimeout': 'Dalja e zërit nuk u përgjigj në kohë.',
  'core.media.video': 'Kjo pajisje nuk e luan këtë video.',
  'core.media.screen': 'Ky ekran nuk mund ta shfaqë këtë video.',
  'core.media.sound': 'Kjo pajisje nuk e luan këtë audio.',
  'core.media.output': 'Dalja juaj audio nuk e pranon këtë audio.',
  'core.media.decodeFailed': 'Luajtja dështoi — kalim në burimin tjetër të disponueshëm.',
  'core.media.allDecodeFailed': 'Kjo nuk mund të luhet këtu.',

  // DRM
  'core.drm.outputProtection': 'Ekrani juaj nuk plotëson kërkesat e mbrojtjes për këtë përmbajtje.',
  'core.drm.licenseFailed': 'Nuk mund të merret një licencë për këtë përmbajtje.',
  'core.drm.keySystemUnsupported': 'Kjo pajisje nuk mund të luajë skedarë të mbrojtur.',

  // State / dev
  'core.state.queueEmpty': 'Nuk ka asgjë në radhë.',
  'core.state.notReady': 'Plejerit nuk është i gatshëm ende.',

  // A11y announcements
  'core.a11y.playing': 'Luajtja {title}',
  'core.a11y.paused': 'E ndalur',
  'core.a11y.stopped': 'I ndaluar',
  'core.a11y.seeking': 'Kërkimi për {time}',
  'core.a11y.trackChange': 'Tani duke luajtur {title}',
  'core.a11y.error': 'Ndodhi një gabim gjatë luajtjes',
  'core.a11y.muted': 'E heshtuar',
  'core.a11y.unmuted': 'Audio aktivizuar',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Luajtja u ndalua — një skela tjetër tani po luaj.',
  'plugin.media-session.unsupported': 'Kontrollet e medies OS nuk janë në dispozicion në këtë shfletues.',

  // Arsyet: pajisja dhe ekrani
  'core.reason.video_codec_missing': 'Kjo pajisje nuk mund të luajë video {codec}.',
  'core.reason.sound_codec_missing': 'Kjo pajisje nuk mund të luajë audio {codec}.',
  'core.reason.container_unsupported': 'Ky luajtës nuk hap skedarë {source}.',
  'core.reason.video_profile_unsupported': 'Kjo pajisje nuk luan këtë lloj {codec}.',
  'core.reason.video_chroma_unsupported': 'Kjo pajisje nuk shfaq detajet e ngjyrave {source}.',
  'core.reason.video_bit_depth_unsupported': 'Videoja ka {source} bit. Kjo pajisje luan deri në {device} bit.',
  'core.reason.video_hdr_format_unsupported': 'Kjo pajisje nuk luan versionin HDR {source}.',
  'core.reason.video_size_unsupported': 'Imazhi është shumë i madh për këtë pajisje.',
  'core.reason.video_frame_rate_unsupported': 'Videoja ka {source} kornize në sekondë. Kjo pajisje luan deri në {device}.',
  'core.reason.video_level_unsupported': 'Videoja është shumë e rëndë për këtë pajisje.',
  'core.reason.video_bitrate_unsupported': 'Videoja ka më shumë të dhëna se sa mund të lexojë kjo pajisje.',
  'core.reason.video_interlaced_unsupported': 'Kjo pajisje nuk luan video të ndërlidhur.',
  'core.reason.screen_no_hdr': 'Ky ekran nuk shfaq HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Ky ekran nuk shfaq {source}.',
  'core.reason.sound_version_unsupported': 'Kjo pajisje nuk luan këtë version të audios {codec}.',
  'core.reason.sound_channels_unsupported': 'Audio ka {source} kanale. Kjo pajisje luan deri në {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Kjo pajisje nuk luan audio me {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Kjo pajisje nuk luan audio me {source} bit.',
  'core.reason.output_passthrough_unsupported': 'Altoparlanti ose marrësi juaj nuk pranon audio {source}.',
  'core.reason.output_channels_unsupported': 'Dalja juaj audio pranon deri në {device} kanale.',
  'core.reason.output_sample_rate_unsupported': 'Dalja juaj audio nuk pranon {source} Hz.',
  'core.reason.video_property_unsupported': 'Kjo pajisje nuk e luan këtë video ({property}).',
  'core.reason.screen_property_unsupported': 'Ky ekran nuk mund ta shfaqë këtë video ({property}).',
  'core.reason.sound_property_unsupported': 'Kjo pajisje nuk e luan këtë audio ({property}).',
  'core.reason.output_property_unsupported': 'Dalja juaj audio nuk e pranon këtë audio ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Ky luajtës nuk luan {codec} në këtë lloj skedari.',
  'core.reason.video_combination_unsupported': 'Kjo madhësi dhe kjo shpejtësi kornizash së bashku janë shumë për këtë pajisje.',
  'core.reason.sound_combination_unsupported': 'Kjo pajisje nuk e luan këtë audio në këtë formë.',

  // Arsyet: e matur në këtë pajisje
  'core.reason.measured_decode_error': 'Kjo version u ndal në këtë pajisje.',
  'core.reason.measured_black_picture': 'Kjo version nuk shfaqi imazh në këtë pajisje.',
  'core.reason.measured_no_sound': 'Kjo version nuk dha audio në këtë pajisje.',

  // Arsyet: tani
  'core.reason.device_hot': 'Pajisja është shumë e nxehtë për këtë cilësi.',
  'core.reason.device_busy': 'Pajisja është shumë e zënë për këtë cilësi.',
  'core.reason.power_saving': 'Kursimi i energjisë është i ndezur.',
  'core.reason.low_memory': 'Pajisja ka pak memorie.',
  'core.reason.decoders_in_use': 'Një aplikacion tjetër po luan video.',
  'core.reason.screen_hdcp_missing': 'Kablloja ose ekrani nuk lejon video të mbrojtur.',
  'core.reason.turned_off_by_user': 'Ky opsion është i çaktivizuar te cilësimet.',
  'core.reason.output_in_use': 'Një aplikacion tjetër përdor daljen audio.',
  'core.reason.line_too_slow': 'Lidhja juaj është shumë e ngadaltë për këtë version.',

  // Arsyet: ajo që funksionon tashmë
  'core.reason.system_says_smooth': 'Luhet mirë.',
  'core.reason.system_says_yes': 'Mund të hapet.',
  'core.reason.system_says_rough': 'Luhet, por mund të ngecë.',
  'core.reason.no_decoder_chip': 'Luhet pa çipin e videos, prandaj mund të ngecë.',
  'core.reason.measured_smooth': 'Më parë luhej mirë në këtë pajisje.',
  'core.reason.measured_dropped_frames': 'Më parë ngecte në këtë pajisje.',
  'core.reason.screen_shows_range': 'Ekrani e shfaq ashtu siç është.',
  'core.reason.screen_shows_base_range': 'Ekrani shfaq këtë video HDR pa të dhënat shtesë.',
  'core.reason.screen_range_mapped': 'HDR shfaqet si ngjyrë normale.',
  'core.reason.output_plays': 'Audioja luhet.',
  'core.reason.output_passthrough': 'Audioja shkon te marrësi juaj pa u ndryshuar.',
  'core.reason.output_bit_perfect': 'Audioja nuk ndryshohet fare.',
  'core.reason.output_resampled': 'Audioja kthehet në një shpejtësi tjetër mostrimi.',
  'core.reason.output_downmixed': 'Surround luhet me më pak kanale.',
  'core.reason.line_fits': 'Lidhja juaj është mjaft e shpejtë.',

  // Arsyet: e panjohur
  'core.reason.system_no_answer': 'Pajisja nuk u përgjigj. Po provojmë.',
  'core.reason.system_unreliable': 'Përgjigja e pajisjes nuk është e besueshme. Po provojmë.',
  'core.reason.source_value_missing': 'Mungon një e dhënë për këtë skedar. Po provojmë.',
  'core.reason.line_not_measured': 'Lidhja nuk është matur ende.',

  // Arsyet: serveri dhe skedari
  'core.reason.network_unreachable': 'Serveri nuk mund të arrihet.',
  'core.reason.source_missing': 'Ky skedar nuk gjendet tani në server.',
  'core.reason.source_corrupt': 'Ky skedar është i dëmtuar.',
  'core.reason.source_protected': 'Ky skedar është i mbrojtur nga kopjimi.',
  'core.reason.access_denied': 'Ju nuk keni qasje në këtë.',
  'core.reason.server_error': 'Serveri ka një problem.',
  'core.reason.server_busy': 'Serveri është i zënë me shikues të tjerë.',
  'core.reason.server_cannot_make': 'Ky server nuk mund të bëjë një version tjetër.',
  'core.reason.offer_stale': 'Skedari ndryshoi.',
  'core.reason.stopped_by_user': 'U ndal.',
  'core.reason.engine_failed': 'Luajtësi nuk mund të nisë.',
  'core.reason.unexplained_error': 'Kjo nuk mund të luhet këtu.',
  'core.reason.nothing_left': 'Asnjë version i kësaj nuk luhet këtu: {reason}.',
};

export default sqTranslations;
