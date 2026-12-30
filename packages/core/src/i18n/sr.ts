// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Serbian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'sr',
 *   translations: {
 *     ...defaultTranslations,
 *     sr: srTranslations,
 *   },
 * });
 */
export const srTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Нема интернет повезаности.',
  'core.network.timeout': 'Сервер преспоро одговара.',
  'core.network.serverError': 'Сервер има проблеме. Покушајте поново за тренутак.',
  'core.network.notFound': 'Тај садржај се не може пронаћи.',
  'core.network.rateLimited': 'Превише захтева. Молим вас, успорите.',

  // Auth
  'core.auth.unauthenticated': 'Пријавите се поново.',
  'core.auth.forbidden': 'Ваш налог нема приступа овом садржају.',
  'core.auth.refreshFailed': 'Није могуће освежити вашу сесију. Пријавите се поново.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Додирните или кликните било где да бисте почели пуштање.',
  'core.policy.userGestureRequired': 'Додирните да омогућите звук.',
  'core.policy.pipDenied': 'Слика у слици није дозвољена у овом контексту.',
  'core.policy.fullscreenDenied': 'Напун екран није дозвољен у овом контексту.',
  'core.policy.wakeLockDenied': 'Екран може постати тамнији током пуштања.',

  // Media
  'core.media.unsupported': 'Овај уређај не подржава овај формат.',

  'core.player.problem': 'Плејер има проблем.',
  'core.subtitles.unavailable': 'Титлови нису доступни.',
  'core.cast.stopped': 'Пренос је заустављен.',
  'core.cast.unavailable': 'Пренос на други уређај није доступан.',
  'core.cast.requestFailed': 'Пријемни уређај не може да изврши овај захтев.',
  'core.lyrics.unavailable': 'Текст песме није доступан.',
  'core.policy.outputPickUnavailable': 'На овом уређају није могуће променити излаз звука.',
  'core.policy.audioOutputBlocked': 'Промена излаза звука је блокирана.',
  'core.policy.audioOutputPermissionDenied': 'Одбијена је дозвола за коришћење овог излаза звука.',
  'core.policy.audioOutputGone': 'Овај излаз звука више није доступан.',
  'core.policy.audioOutputFailed': 'Није могуће променити излаз звука.',
  'core.policy.audioOutputTimeout': 'Излаз звука није одговорио на време.',
  'core.media.video': 'Овај уређај не пушта овај видео.',
  'core.media.screen': 'Овај екран не може да прикаже овај видео.',
  'core.media.sound': 'Овај уређај не пушта овај звук.',
  'core.media.output': 'Ваш звучни излаз не прима овај звук.',
  'core.media.decodeFailed': 'Пуштање је неуспешно — пребацивање на следећи доступни извор.',
  'core.media.allDecodeFailed': 'Ово не може да се пусти овде.',

  // DRM
  'core.drm.outputProtection': 'Ваш приказ не испуњава захтеве заштите за овај садржај.',
  'core.drm.licenseFailed': 'Није могуће добити лиценцу за овај садржај.',
  'core.drm.keySystemUnsupported': 'Овај уређај не може да пушта заштићене датотеке.',

  // State / dev
  'core.state.queueEmpty': 'Ничега нема у реду.',
  'core.state.notReady': 'Плејер још није спреман.',

  // A11y announcements
  'core.a11y.playing': 'Пустићемо {title}',
  'core.a11y.paused': 'Паузирано',
  'core.a11y.stopped': 'Заустављено',
  'core.a11y.seeking': 'Тражим {time}',
  'core.a11y.trackChange': 'Сада се пуста {title}',
  'core.a11y.error': 'Дошло је до грешке tijekom пуштања',
  'core.a11y.muted': 'Утишан',
  'core.a11y.unmuted': 'Звук укључен',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Пуштање је паузирано — друга картица сада пуста.',
  'plugin.media-session.unsupported': 'Контроле за медије ОС нису доступне у овом прегледачу.',

  // Разлози: уређај и екран
  'core.reason.video_codec_missing': 'Овај уређај не може да пусти {codec} видео.',
  'core.reason.sound_codec_missing': 'Овај уређај не може да пусти {codec} звук.',
  'core.reason.container_unsupported': 'Овај плејер не отвара {source} фајлове.',
  'core.reason.video_profile_unsupported': 'Овај уређај не пушта ову врсту {codec}.',
  'core.reason.video_chroma_unsupported': 'Овај уређај не приказује {source} детаље боје.',
  'core.reason.video_bit_depth_unsupported': 'Видео је {source}-битан. Овај уређај пушта до {device}-битног.',
  'core.reason.video_hdr_format_unsupported': 'Овај уређај не пушта HDR верзију {source}.',
  'core.reason.video_size_unsupported': 'Слика је превелика за овај уређај.',
  'core.reason.video_frame_rate_unsupported': 'Видео има {source} кадрова у секунди. Овај уређај пушта до {device}.',
  'core.reason.video_level_unsupported': 'Видео је превише захтеван за овај уређај.',
  'core.reason.video_bitrate_unsupported': 'Видео садржи више података него што овај уређај може да чита.',
  'core.reason.video_interlaced_unsupported': 'Овај уређај не пушта преплетени видео.',
  'core.reason.screen_no_hdr': 'Овај екран не приказује HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Овај екран не приказује {source}.',
  'core.reason.sound_version_unsupported': 'Овај уређај не пушта ову верзију звука {codec}.',
  'core.reason.sound_channels_unsupported': 'Звук има {source} канала. Овај уређај пушта до {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Овај уређај не пушта звук од {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Овај уређај не пушта {source}-битни звук.',
  'core.reason.output_passthrough_unsupported': 'Ваш звучник или ресивер не прима {source} звук.',
  'core.reason.output_channels_unsupported': 'Ваш звучни излаз прима до {device} канала.',
  'core.reason.output_sample_rate_unsupported': 'Ваш звучни излаз не прима {source} Hz.',
  'core.reason.video_property_unsupported': 'Овај уређај не пушта овај видео ({property}).',
  'core.reason.screen_property_unsupported': 'Овај екран не може да прикаже овај видео ({property}).',
  'core.reason.sound_property_unsupported': 'Овај уређај не пушта овај звук ({property}).',
  'core.reason.output_property_unsupported': 'Ваш звучни излаз не прима овај звук ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Овај плејер не пушта {codec} у овој врсти фајла.',
  'core.reason.video_combination_unsupported': 'Ова величина и ова брзина кадрова заједно су превише за овај уређај.',
  'core.reason.sound_combination_unsupported': 'Овај уређај не пушта овај звук у овом облику.',

  // Разлози: измерено на овом уређају
  'core.reason.measured_decode_error': 'Ова верзија се зауставила на овом уређају.',
  'core.reason.measured_black_picture': 'Ова верзија није приказала слику на овом уређају.',
  'core.reason.measured_no_sound': 'Ова верзија није дала звук на овом уређају.',

  // Разлози: сада
  'core.reason.device_hot': 'Уређај је прегрејан за овај квалитет.',
  'core.reason.device_busy': 'Уређај је превише заузет за овај квалитет.',
  'core.reason.power_saving': 'Уштеда енергије је укључена.',
  'core.reason.low_memory': 'Уређају понестаје меморије.',
  'core.reason.decoders_in_use': 'Друга апликација пушта видео.',
  'core.reason.screen_hdcp_missing': 'Кабл или екран не дозвољавају заштићени видео.',
  'core.reason.turned_off_by_user': 'Ово је искључено у подешавањима.',
  'core.reason.output_in_use': 'Друга апликација користи звучни излаз.',
  'core.reason.line_too_slow': 'Ваша веза је преспора за ову верзију.',

  // Разлози: што већ ради
  'core.reason.system_says_smooth': 'Пушта се добро.',
  'core.reason.system_says_yes': 'Може да се отвори.',
  'core.reason.system_says_rough': 'Пушта се, али може да штуца.',
  'core.reason.no_decoder_chip': 'Пушта се без видео чипа, па може да штуца.',
  'core.reason.measured_smooth': 'Раније се добро пуштало на овом уређају.',
  'core.reason.measured_dropped_frames': 'Раније је штуцало на овом уређају.',
  'core.reason.screen_shows_range': 'Екран га приказује онаквог какав јесте.',
  'core.reason.screen_shows_base_range': 'Екран приказује овај HDR видео без додатних података.',
  'core.reason.screen_range_mapped': 'HDR се приказује као обична боја.',
  'core.reason.output_plays': 'Звук свира.',
  'core.reason.output_passthrough': 'Звук иде до вашег ресивера непромењен.',
  'core.reason.output_bit_perfect': 'Звук се уопште не мења.',
  'core.reason.output_resampled': 'Звук се претвара у другу фреквенцију узорковања.',
  'core.reason.output_downmixed': 'Суроунд се пушта са мање канала.',
  'core.reason.line_fits': 'Ваша веза је довољно брза.',

  // Разлози: непознато
  'core.reason.system_no_answer': 'Уређај није одговорио. Пробаћемо.',
  'core.reason.system_unreliable': 'Одговору уређаја не може се веровати. Пробаћемо.',
  'core.reason.source_value_missing': 'Недостаје податак о овом фајлу. Пробаћемо.',
  'core.reason.line_not_measured': 'Веза још није измерена.',

  // Разлози: сервер и фајл
  'core.reason.network_unreachable': 'Сервер није доступан.',
  'core.reason.source_missing': 'Овог фајла сада нема на серверу.',
  'core.reason.source_corrupt': 'Овај фајл је оштећен.',
  'core.reason.source_protected': 'Овај фајл је заштићен од копирања.',
  'core.reason.access_denied': 'Немате приступ томе.',
  'core.reason.server_error': 'Сервер има проблем.',
  'core.reason.server_busy': 'Сервер је заузет другим гледаоцима.',
  'core.reason.server_cannot_make': 'Овај сервер не може да направи другу верзију.',
  'core.reason.offer_stale': 'Фајл се променио.',
  'core.reason.stopped_by_user': 'Заустављено.',
  'core.reason.engine_failed': 'Плејер не може да се покрене.',
  'core.reason.unexplained_error': 'Ово не може да се пусти овде.',
  'core.reason.nothing_left': 'Ниједна верзија овога овде не пушта се: {reason}.',
};

export default srTranslations;
