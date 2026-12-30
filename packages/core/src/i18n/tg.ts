// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Tajik core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'tg',
 *   translations: {
 *     ...defaultTranslations,
 *     tg: tgTranslations,
 *   },
 * });
 */
export const tgTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Ҳеч гуна алоқаи интернетӣ нест.',
  'core.network.timeout': 'Сервер хеле дер ҷавоб медиҳад.',
  'core.network.serverError': 'Сервер дорои мушкилот аст. Баъд аз вақте аз нав кӯшиш кунед.',
  'core.network.notFound': 'Ин мундариҷа ёфт нашуда.',
  'core.network.rateLimited': 'Бисёр сўратҳо. Лутфан суст кунед.',

  // Auth
  'core.auth.unauthenticated': 'Дубора ворид шавед.',
  'core.auth.forbidden': 'Ҳисоби шумо ба ин мундариҷа дастрасӣ надорад.',
  'core.auth.refreshFailed': 'Наметавон сеанси худро аз нав кард. Дубора ворид шавед.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Барои шурӯъ кардани пахш ҳама ҷо пунҷа кунед ё рӯ кунед.',
  'core.policy.userGestureRequired': 'Барои фаъол кардани аудио пунҷа кунед.',
  'core.policy.pipDenied': 'Акс дар акс дар ин матн иҷозада нашуда.',
  'core.policy.fullscreenDenied': 'Экрани пур дар ин матн иҷозада нашуда.',
  'core.policy.wakeLockDenied': 'Экран метавонад ҳангоми пахш торик шавад.',

  // Media
  'core.media.unsupported': 'Ин дастгоҳ ин форматро дастгирӣ намекунад.',

  'core.player.problem': 'Плеер мушкил дорад.',
  'core.subtitles.unavailable': 'Зернависҳо дастрас нестанд.',
  'core.cast.stopped': 'Интиқол қатъ шуд.',
  'core.cast.unavailable': 'Интиқол ба дастгоҳи дигар дастрас нест.',
  'core.cast.requestFailed': 'Дастгоҳи қабулкунанда ин дархостро иҷро карда наметавонад.',
  'core.lyrics.unavailable': 'Матни суруд дастрас нест.',
  'core.policy.outputPickUnavailable': 'Дар ин дастгоҳ баромади садоро тағйир додан мумкин нест.',
  'core.policy.audioOutputBlocked': 'Иваз кардани баромади садо баста шуд.',
  'core.policy.audioOutputPermissionDenied': 'Барои истифодаи ин баромади садо иҷозат дода нашуд.',
  'core.policy.audioOutputGone': 'Ин баромади садо дигар дастрас нест.',
  'core.policy.audioOutputFailed': 'Иваз кардани баромади садо муяссар нашуд.',
  'core.policy.audioOutputTimeout': 'Баромади садо сари вақт ҷавоб надод.',
  'core.media.video': 'Ин дастгоҳ ин видеоро пахш намекунад.',
  'core.media.screen': 'Ин экран ин видеоро нишон дода наметавонад.',
  'core.media.sound': 'Ин дастгоҳ ин аудиоро пахш намекунад.',
  'core.media.output': 'Баровардани аудиои шумо ин аудиоро қабул намекунад.',
  'core.media.decodeFailed': 'Пахш ноком буд — гузарифт ба сарчашмаи оқибаи дастрас.',
  'core.media.allDecodeFailed': 'Инро дар ин ҷо пахш кардан мумкин нест.',

  // DRM
  'core.drm.outputProtection': 'Намойишгари шумо талабҳои ҳимояи ин мундариҷаро қонеъ намекунад.',
  'core.drm.licenseFailed': 'Наметавон иҷозатномаи ин мундариҷаро гирифт.',
  'core.drm.keySystemUnsupported': 'Ин дастгоҳ файлҳои ҳифзшударо пахш намекунад.',

  // State / dev
  'core.state.queueEmpty': 'Дар пайдабуни ҳеч чизе нест.',
  'core.state.notReady': 'Плеер ҳанӯз омода нест.',

  // A11y announcements
  'core.a11y.playing': '{title} пахши дорад',
  'core.a11y.paused': 'Таваққуф шуда',
  'core.a11y.stopped': 'Ғаор кард',
  'core.a11y.seeking': 'Ҷустуҷӯ ба {time}',
  'core.a11y.trackChange': 'Ҳоло {title} пахши дорад',
  'core.a11y.error': 'Сатҳи ҳома ҳангоми пахш рух дод',
  'core.a11y.muted': 'Бис овоз',
  'core.a11y.unmuted': 'Овоз фаъол',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Пахш таваққуф шуд — таб-и дигаре ҳоло пахши дорад.',
  'plugin.media-session.unsupported': 'Назоратҳои расона OS дар ин браузер дастрас нестанд.',

  // Сабабҳо: дастгоҳ ва экран
  'core.reason.video_codec_missing': 'Ин дастгоҳ видеои {codec}-ро пахш карда наметавонад.',
  'core.reason.sound_codec_missing': 'Ин дастгоҳ аудиои {codec}-ро пахш карда наметавонад.',
  'core.reason.container_unsupported': 'Ин плеер файлҳои {source}-ро кушода наметавонад.',
  'core.reason.video_profile_unsupported': 'Ин дастгоҳ ин намуди {codec}-ро пахш намекунад.',
  'core.reason.video_chroma_unsupported': 'Ин дастгоҳ тафсилоти ранги {source}-ро нишон намедиҳад.',
  'core.reason.video_bit_depth_unsupported': 'Видео {source}-бит аст. Ин дастгоҳ то {device}-бит пахш мекунад.',
  'core.reason.video_hdr_format_unsupported': 'Ин дастгоҳ версияи HDR-и {source}-ро пахш намекунад.',
  'core.reason.video_size_unsupported': 'Тасвир барои ин дастгоҳ хеле калон аст.',
  'core.reason.video_frame_rate_unsupported': 'Видео дар як сония {source} кадр дорад. Ин дастгоҳ то {device} пахш мекунад.',
  'core.reason.video_level_unsupported': 'Видео барои ин дастгоҳ хеле вазнин аст.',
  'core.reason.video_bitrate_unsupported': 'Видео маълумоти аз он зиёдтар дорад, ки ин дастгоҳ хонда тавонад.',
  'core.reason.video_interlaced_unsupported': 'Ин дастгоҳ видеои interlaced-ро пахш намекунад.',
  'core.reason.screen_no_hdr': 'Ин экран HDR-ро нишон намедиҳад.',
  'core.reason.screen_hdr_format_unsupported': 'Ин экран {source}-ро нишон намедиҳад.',
  'core.reason.sound_version_unsupported': 'Ин дастгоҳ ин версияи аудиои {codec}-ро пахш намекунад.',
  'core.reason.sound_channels_unsupported': 'Аудио {source} канал дорад. Ин дастгоҳ то {device} пахш мекунад.',
  'core.reason.sound_sample_rate_unsupported': 'Ин дастгоҳ аудиои {source} Hz-ро пахш намекунад.',
  'core.reason.sound_bit_depth_unsupported': 'Ин дастгоҳ аудиои {source}-битро пахш намекунад.',
  'core.reason.output_passthrough_unsupported': 'Баландгӯянда ё ресивери шумо аудиои {source}-ро қабул намекунад.',
  'core.reason.output_channels_unsupported': 'Баровардани аудиои шумо то {device} канал қабул мекунад.',
  'core.reason.output_sample_rate_unsupported': 'Баровардани аудиои шумо {source} Hz-ро қабул намекунад.',
  'core.reason.video_property_unsupported': 'Ин дастгоҳ ин видеоро пахш намекунад ({property}).',
  'core.reason.screen_property_unsupported': 'Ин экран ин видеоро нишон дода наметавонад ({property}).',
  'core.reason.sound_property_unsupported': 'Ин дастгоҳ ин аудиоро пахш намекунад ({property}).',
  'core.reason.output_property_unsupported': 'Баровардани аудиои шумо ин аудиоро қабул намекунад ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Ин плеер {codec}-ро дар ин намуди файл пахш намекунад.',
  'core.reason.video_combination_unsupported': 'Ин андоза ва ин суръати кадр якҷоя барои ин дастгоҳ зиёданд.',
  'core.reason.sound_combination_unsupported': 'Ин дастгоҳ ин аудиоро дар ин шакл пахш намекунад.',

  // Сабабҳо: дар ин дастгоҳ ченшуда
  'core.reason.measured_decode_error': 'Ин версия дар ин дастгоҳ истод.',
  'core.reason.measured_black_picture': 'Ин версия дар ин дастгоҳ тасвир нишон надод.',
  'core.reason.measured_no_sound': 'Ин версия дар ин дастгоҳ аудио надод.',

  // Сабабҳо: ҳозир
  'core.reason.device_hot': 'Барои ин сифат дастгоҳ хеле гарм аст.',
  'core.reason.device_busy': 'Барои ин сифат дастгоҳ хеле банд аст.',
  'core.reason.power_saving': 'Сарфаи энергия фаъол аст.',
  'core.reason.low_memory': 'Дар дастгоҳ хотира кам аст.',
  'core.reason.decoders_in_use': 'Барномаи дигар видео пахш мекунад.',
  'core.reason.screen_hdcp_missing': 'Кабел ё экран видеои муҳофизатшударо иҷозат намедиҳад.',
  'core.reason.turned_off_by_user': 'Ин имконот дар танзимот хомӯш аст.',
  'core.reason.output_in_use': 'Барномаи дигар баровардани аудиоро истифода мебарад.',
  'core.reason.line_too_slow': 'Пайвастшавии шумо барои ин версия хеле суст аст.',

  // Сабабҳо: аллакай кор мекунад
  'core.reason.system_says_smooth': 'Хуб пахш мешавад.',
  'core.reason.system_says_yes': 'Кушода шуда метавонад.',
  'core.reason.system_says_rough': 'Пахш мешавад, аммо метавонад бурида-бурида шавад.',
  'core.reason.no_decoder_chip': 'Бе чипи видео пахш мешавад, бинобар ин метавонад бурида-бурида шавад.',
  'core.reason.measured_smooth': 'Пештар дар ин дастгоҳ хуб пахш шуда буд.',
  'core.reason.measured_dropped_frames': 'Пештар дар ин дастгоҳ бурида-бурида шуда буд.',
  'core.reason.screen_shows_range': 'Экран онро чунон нишон медиҳад, ки ҳаст.',
  'core.reason.screen_shows_base_range': 'Экран ин видеои HDR-ро бе маълумоти иловагӣ нишон медиҳад.',
  'core.reason.screen_range_mapped': 'HDR ҳамчун ранги одди нишон дода мешавад.',
  'core.reason.output_plays': 'Аудио пахш мешавад.',
  'core.reason.output_passthrough': 'Аудио бе тағйир ба ресивери шумо меравад.',
  'core.reason.output_bit_perfect': 'Аудио аслан тағйир дода намешавад.',
  'core.reason.output_resampled': 'Аудио ба суръати дигари дискретизатсия табдил дода мешавад.',
  'core.reason.output_downmixed': 'Сараунд бо каналҳои камтар пахш мешавад.',
  'core.reason.line_fits': 'Пайвастшавии шумо кофӣ тез аст.',

  // Сабабҳо: номаълум
  'core.reason.system_no_answer': 'Дастгоҳ ҷавоб надод. Мекӯшем.',
  'core.reason.system_unreliable': 'Ҷавоби дастгоҳ боэътимод нест. Мекӯшем.',
  'core.reason.source_value_missing': 'Маълумот дар бораи ин файл нест. Мекӯшем.',
  'core.reason.line_not_measured': 'Пайвастшавӣ ҳанӯз чен нашудааст.',

  // Сабабҳо: сервер ва файл
  'core.reason.network_unreachable': 'Ба сервер пайвастан имконнопазир аст.',
  'core.reason.source_missing': 'Ин файл ҳоло дар сервер нест.',
  'core.reason.source_corrupt': 'Ин файл вайрон шудааст.',
  'core.reason.source_protected': 'Ин файл аз нусхабардорӣ муҳофизат шудааст.',
  'core.reason.access_denied': 'Шумо ба ин дастрасӣ надоред.',
  'core.reason.server_error': 'Сервер мушкил дорад.',
  'core.reason.server_busy': 'Сервер бо бинандагони дигар банд аст.',
  'core.reason.server_cannot_make': 'Ин сервер версияи дигарро тайёр карда наметавонад.',
  'core.reason.offer_stale': 'Файл тағйир ёфт.',
  'core.reason.stopped_by_user': 'Бозистода шуд.',
  'core.reason.engine_failed': 'Плеер оғоз намешавад.',
  'core.reason.unexplained_error': 'Инро дар ин ҷо пахш кардан мумкин нест.',
  'core.reason.nothing_left': 'Ҳеҷ версияи ин дар ин ҷо пахш намешавад: {reason}.',
};

export default tgTranslations;
