// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Macedonian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'mk',
 *   translations: {
 *     ...defaultTranslations,
 *     mk: mkTranslations,
 *   },
 * });
 */
export const mkTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Нема интернет врска.',
  'core.network.timeout': 'Серверот одговара премногу бавно.',
  'core.network.serverError': 'Серверот има проблеми. Обидете се пак за момент.',
  'core.network.notFound': 'Тој содржи не можа да се најде.',
  'core.network.rateLimited': 'Премногу барања. Ве молам, забавете.',

  // Auth
  'core.auth.unauthenticated': 'Најавете се повторно.',
  'core.auth.forbidden': 'Вашата сметка нема пристап до овој садржај.',
  'core.auth.refreshFailed': 'Не можев да го освежам вашата сесија. Пријавете се повторно.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Допрете или кликнете каде било за да ја започнете репродукцијата.',
  'core.policy.userGestureRequired': 'Допрете за да го овозможите звукот.',
  'core.policy.pipDenied': 'Слика во слика не е дозволена во овој контекст.',
  'core.policy.fullscreenDenied': 'Целиот екран не е дозволен во овој контекст.',
  'core.policy.wakeLockDenied': 'Екранот може да потемнее за време на репродукција.',

  // Media
  'core.media.unsupported': 'Овој уред не го поддржува овој формат.',

  'core.player.problem': 'Плеерот има проблем.',
  'core.subtitles.unavailable': 'Преводот не е достапен.',
  'core.cast.stopped': 'Преносот запре.',
  'core.cast.unavailable': 'Преносот на друг уред не е достапен.',
  'core.cast.requestFailed': 'Уредот што прима не може да го изврши ова барање.',
  'core.lyrics.unavailable': 'Текстот на песната е недостапен.',
  'core.policy.outputPickUnavailable': 'Звучниот излез не може да се смени на овој уред.',
  'core.policy.audioOutputBlocked': 'Промената на звучниот излез е блокирана.',
  'core.policy.audioOutputPermissionDenied': 'Одбиена е дозволата за користење на овој звучен излез.',
  'core.policy.audioOutputGone': 'Овој звучен излез веќе не е достапен.',
  'core.policy.audioOutputFailed': 'Звучниот излез не можеше да се смени.',
  'core.policy.audioOutputTimeout': 'Звучниот излез не одговори навреме.',
  'core.media.video': 'Овој уред не го пушта овој видео.',
  'core.media.screen': 'Овој екран не може да го прикаже овој видео.',
  'core.media.sound': 'Овој уред не го пушта овој звук.',
  'core.media.output': 'Вашиот излез за звук не го прима овој звук.',
  'core.media.decodeFailed': 'Репродукцијата не успеа — преминување на следното достапно извор.',
  'core.media.allDecodeFailed': 'Ова не може да се пушти тука.',

  // DRM
  'core.drm.outputProtection': 'Вашиот екран не ги исполнува требленијата за заштита за овој садржај.',
  'core.drm.licenseFailed': 'Не можев да добијам лиценца за овој садржај.',
  'core.drm.keySystemUnsupported': 'Овој уред не може да пушта заштитени датотеки.',

  // State / dev
  'core.state.queueEmpty': 'Нема ништо во редица.',
  'core.state.notReady': 'Плеерот сеуште не е готов.',

  // A11y announcements
  'core.a11y.playing': 'Репродукција {title}',
  'core.a11y.paused': 'Паузиран',
  'core.a11y.stopped': 'Запрен',
  'core.a11y.seeking': 'Барање за {time}',
  'core.a11y.trackChange': 'Сега се репродуцира {title}',
  'core.a11y.error': 'Дошло до грешка за време на репродукција',
  'core.a11y.muted': 'Утишано',
  'core.a11y.unmuted': 'Звук вклучен',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Репродукцијата е паузирана — други завирткае сега се репродуцира.',
  'plugin.media-session.unsupported': 'Медиумските контроли на ОС не се достапни во овој прелистувач.',

  'core.reason.video_codec_missing': 'Овој уред не може да пушти {codec} видео.',
  'core.reason.sound_codec_missing': 'Овој уред не може да пушти {codec} звук.',
  'core.reason.container_unsupported': 'Овој плеер не отвора {source} датотеки.',
  'core.reason.video_profile_unsupported': 'Овој уред не пушта овој вид {codec}.',
  'core.reason.video_chroma_unsupported': 'Овој уред не ги прикажува деталите на бојата {source}.',
  'core.reason.video_bit_depth_unsupported': 'Видеото е {source}-битно. Овој уред пушта до {device}-битно.',
  'core.reason.video_hdr_format_unsupported': 'Овој уред не пушта HDR верзија {source}.',
  'core.reason.video_size_unsupported': 'Сликата е премногу голема за овој уред.',
  'core.reason.video_frame_rate_unsupported': 'Видеото има {source} кадри во секунда. Овој уред пушта до {device}.',
  'core.reason.video_level_unsupported': 'Видеото е премногу тешко за овој уред.',
  'core.reason.video_bitrate_unsupported': 'Видеото содржи повеќе податоци отколку што овој уред може да ги прочита.',
  'core.reason.video_interlaced_unsupported': 'Овој уред не пушта interlaced видео.',
  'core.reason.screen_no_hdr': 'Овој екран не прикажува HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Овој екран не прикажува {source}.',
  'core.reason.sound_version_unsupported': 'Овој уред не ја пушта оваа верзија на {codec} звук.',
  'core.reason.sound_channels_unsupported': 'Звукот има {source} канали. Овој уред пушта до {device} канали.',
  'core.reason.sound_sample_rate_unsupported': 'Овој уред не пушта звук од {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Овој уред не пушта {source}-битен звук.',
  'core.reason.output_passthrough_unsupported': 'Вашиот звучник или приемник не прима {source} звук.',
  'core.reason.output_channels_unsupported': 'Вашиот излез за звук прима до {device} канали.',
  'core.reason.output_sample_rate_unsupported': 'Вашиот излез за звук не прима {source} Hz.',
  'core.reason.video_property_unsupported': 'Овој уред не го пушта овој видео ({property}).',
  'core.reason.screen_property_unsupported': 'Овој екран не може да го прикаже овој видео ({property}).',
  'core.reason.sound_property_unsupported': 'Овој уред не го пушта овој звук ({property}).',
  'core.reason.output_property_unsupported': 'Вашиот излез за звук не го прима овој звук ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Овој плеер не пушта {codec} во овој вид датотека.',
  'core.reason.video_combination_unsupported': 'Оваа големина и брзина на кадри заедно се премногу за овој уред.',
  'core.reason.sound_combination_unsupported': 'Овој уред не го пушта овој звук во оваа форма.',
  'core.reason.measured_decode_error': 'Оваа верзија запре на овој уред.',
  'core.reason.measured_black_picture': 'Оваа верзија не прикажа слика на овој уред.',
  'core.reason.measured_no_sound': 'Оваа верзија не даде звук на овој уред.',
  'core.reason.device_hot': 'Уредот е премногу топол за овој квалитет.',
  'core.reason.device_busy': 'Уредот е премногу зафатен за овој квалитет.',
  'core.reason.power_saving': 'Штедењето енергија е вклучено.',
  'core.reason.low_memory': 'Уредот има малку меморија.',
  'core.reason.decoders_in_use': 'Друга апликација пушта видео.',
  'core.reason.screen_hdcp_missing': 'Кабелот или екранот не дозволува заштитен видео.',
  'core.reason.turned_off_by_user': 'Ова е исклучено во поставките.',
  'core.reason.output_in_use': 'Друга апликација го користи излезот за звук.',
  'core.reason.line_too_slow': 'Вашата врска е премногу бавна за оваа верзија.',
  'core.reason.system_says_smooth': 'Се пушта добро.',
  'core.reason.system_says_yes': 'Може да се отвори.',
  'core.reason.system_says_rough': 'Се пушта, но може да запне.',
  'core.reason.no_decoder_chip': 'Се пушта без видео чип, па може да запне.',
  'core.reason.measured_smooth': 'Порано се пушташе добро на овој уред.',
  'core.reason.measured_dropped_frames': 'Порано запнуваше на овој уред.',
  'core.reason.screen_shows_range': 'Екранот го прикажува онака како што е.',
  'core.reason.screen_shows_base_range': 'Екранот го прикажува овој HDR видео без дополнителните податоци.',
  'core.reason.screen_range_mapped': 'HDR се прикажува како обични бои.',
  'core.reason.output_plays': 'Звукот се пушта.',
  'core.reason.output_passthrough': 'Звукот оди до вашиот приемник непроменет.',
  'core.reason.output_bit_perfect': 'Звукот воопшто не се менува.',
  'core.reason.output_resampled': 'Звукот се претвора во друга фреквенција на семплирање.',
  'core.reason.output_downmixed': 'Суроунд се пушта со помалку канали.',
  'core.reason.line_fits': 'Вашата врска е доволно брза.',
  'core.reason.system_no_answer': 'Уредот не одговори. Ќе пробаме повторно.',
  'core.reason.system_unreliable': 'Одговорот на уредот не може да се верува. Ќе пробаме повторно.',
  'core.reason.source_value_missing': 'Недостасува податок за оваа датотека. Ќе пробаме повторно.',
  'core.reason.line_not_measured': 'Врската сè уште не е измерена.',
  'core.reason.network_unreachable': 'Серверот не може да се дофати.',
  'core.reason.source_missing': 'Оваа датотека сега не е на серверот.',
  'core.reason.source_corrupt': 'Оваа датотека е оштетена.',
  'core.reason.source_protected': 'Оваа датотека е заштитена од копирање.',
  'core.reason.access_denied': 'Немате пристап до ова.',
  'core.reason.server_error': 'Серверот има проблем.',
  'core.reason.server_busy': 'Серверот е зафатен со други гледачи.',
  'core.reason.server_cannot_make': 'Овој сервер не може да направи друга верзија.',
  'core.reason.offer_stale': 'Датотеката се промени.',
  'core.reason.stopped_by_user': 'Запрено.',
  'core.reason.engine_failed': 'Плеерот не може да се вклучи.',
  'core.reason.unexplained_error': 'Ова не може да се пушти тука.',
  'core.reason.nothing_left': 'Ниедна верзија на ова не се пушта тука: {reason}.',
};

export default mkTranslations;
