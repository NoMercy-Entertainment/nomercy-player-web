// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Bulgarian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'bg',
 *   translations: {
 *     ...defaultTranslations,
 *     bg: bgTranslations,
 *   },
 * });
 */
export const bgTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Няма интернет свързаност.',
  'core.network.timeout': 'Сървърът се бави с отговора.',
  'core.network.serverError': 'Сървърът има проблеми. Опитайте отново за момент.',
  'core.network.notFound': 'Това съдържание не можеше да бъде намерено.',
  'core.network.rateLimited': 'Твърде много заявки. Моля, забавете.',

  // Auth
  'core.auth.unauthenticated': 'Влезте отново.',
  'core.auth.forbidden': 'Вашият акаунт нямаше достъп до това съдържание.',
  'core.auth.refreshFailed': 'Не можеше да опресните сеанса си. Влезте отново.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Докоснете или щракнете където и да е, за да стартирате възпроизвеждането.',
  'core.policy.userGestureRequired': 'Докоснете, за да активирате звука.',
  'core.policy.pipDenied': 'Картина в картина не е разрешена в този контекст.',
  'core.policy.fullscreenDenied': 'Пълният екран не е разрешен в този контекст.',
  'core.policy.wakeLockDenied': 'Екранът може да потъмнее по време на възпроизвеждане.',

  // Media
  'core.media.unsupported': 'Това устройство не поддържа този формат.',

  'core.player.problem': 'Плейърът има проблем.',
  'core.subtitles.unavailable': 'Няма налични субтитри.',
  'core.cast.stopped': 'Предаването спря.',
  'core.cast.unavailable': 'Предаването към друго устройство е недостъпно.',
  'core.cast.requestFailed': 'Приемащото устройство не може да изпълни заявката.',
  'core.lyrics.unavailable': 'Текстът на песента е недостъпен.',
  'core.policy.outputPickUnavailable': 'Звуковият изход не може да се смени на това устройство.',
  'core.policy.audioOutputBlocked': 'Смяната на звуковия изход е блокирана.',
  'core.policy.audioOutputPermissionDenied': 'Отказано е разрешение за този звуков изход.',
  'core.policy.audioOutputGone': 'Този звуков изход вече не е наличен.',
  'core.policy.audioOutputFailed': 'Звуковият изход не можа да се смени.',
  'core.policy.audioOutputTimeout': 'Звуковият изход не отговори навреме.',
  'core.media.video': 'Това устройство не възпроизвежда това видео.',
  'core.media.screen': 'Този екран не може да покаже това видео.',
  'core.media.sound': 'Това устройство не възпроизвежда този звук.',
  'core.media.output': 'Звуковият ви изход не приема този звук.',
  'core.media.decodeFailed': 'Възпроизвеждането неуспешно — превключване към следващия достъпен източник.',
  'core.media.allDecodeFailed': 'Това не може да се пусне тук.',

  // DRM
  'core.drm.outputProtection': 'Вашият дисплей не отговаря на изискванията за защита на това съдържание.',
  'core.drm.licenseFailed': 'Не можеше да се получи лицензия за това съдържание.',
  'core.drm.keySystemUnsupported': 'Това устройство не възпроизвежда защитени файлове.',

  // State / dev
  'core.state.queueEmpty': 'Няма нищо в опашката.',
  'core.state.notReady': 'Плейърът все още не е готов.',

  // A11y announcements
  'core.a11y.playing': 'Възпроизвеждане {title}',
  'core.a11y.paused': 'На пауза',
  'core.a11y.stopped': 'Спранен',
  'core.a11y.seeking': 'Търсене на {time}',
  'core.a11y.trackChange': 'Сега се възпроизвежда {title}',
  'core.a11y.error': 'Възникна грешка по време на възпроизвеждане',
  'core.a11y.muted': 'Заглушен',
  'core.a11y.unmuted': 'Разглушен',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Възпроизвеждането е паузирано — друг раздел сега възпроизвежда.',
  'plugin.media-session.unsupported': 'Управлението на медиите на ОС не е налично в този браузър.',

  // Причини: устройство и екран
  'core.reason.video_codec_missing': 'Това устройство не може да възпроизведе видео {codec}.',
  'core.reason.sound_codec_missing': 'Това устройство не може да възпроизведе звук {codec}.',
  'core.reason.container_unsupported': 'Този плейър не отваря файлове {source}.',
  'core.reason.video_profile_unsupported': 'Това устройство не възпроизвежда този вид {codec}.',
  'core.reason.video_chroma_unsupported': 'Това устройство не показва цветовите детайли {source}.',
  'core.reason.video_bit_depth_unsupported': 'Видеото е {source}-битово. Устройството възпроизвежда до {device}-битово.',
  'core.reason.video_hdr_format_unsupported': 'Това устройство не възпроизвежда HDR версия {source}.',
  'core.reason.video_size_unsupported': 'Картината е твърде голяма за това устройство.',
  'core.reason.video_frame_rate_unsupported': 'Видеото има {source} кадъра в секунда. Устройството възпроизвежда до {device}.',
  'core.reason.video_level_unsupported': 'Видеото е твърде тежко за това устройство.',
  'core.reason.video_bitrate_unsupported': 'Видеото съдържа повече данни, отколкото това устройство може да прочете.',
  'core.reason.video_interlaced_unsupported': 'Това устройство не възпроизвежда преплетено видео.',
  'core.reason.screen_no_hdr': 'Този екран не показва HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Този екран не показва {source}.',
  'core.reason.sound_version_unsupported': 'Това устройство не възпроизвежда тази версия на звук {codec}.',
  'core.reason.sound_channels_unsupported': 'Звукът има {source} канала. Устройството възпроизвежда до {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Това устройство не възпроизвежда звук с {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Това устройство не възпроизвежда звук с {source} бита.',
  'core.reason.output_passthrough_unsupported': 'Вашият високоговорител или ресийвър не приема звук {source}.',
  'core.reason.output_channels_unsupported': 'Звуковият ви изход приема до {device} канала.',
  'core.reason.output_sample_rate_unsupported': 'Звуковият ви изход не приема {source} Hz.',
  'core.reason.video_property_unsupported': 'Това устройство не възпроизвежда това видео ({property}).',
  'core.reason.screen_property_unsupported': 'Този екран не може да покаже това видео ({property}).',
  'core.reason.sound_property_unsupported': 'Това устройство не възпроизвежда този звук ({property}).',
  'core.reason.output_property_unsupported': 'Звуковият ви изход не приема този звук ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Този плейър не възпроизвежда {codec} в този вид файл.',
  'core.reason.video_combination_unsupported': 'Този размер и тази честота на кадрите заедно са твърде много за това устройство.',
  'core.reason.sound_combination_unsupported': 'Това устройство не възпроизвежда този звук в тази форма.',

  // Причини: измерено на това устройство
  'core.reason.measured_decode_error': 'Тази версия спря на това устройство.',
  'core.reason.measured_black_picture': 'Тази версия не показа картина на това устройство.',
  'core.reason.measured_no_sound': 'Тази версия не даде звук на това устройство.',

  // Причини: точно сега
  'core.reason.device_hot': 'Устройството е твърде топло за това качество.',
  'core.reason.device_busy': 'Устройството е твърде заето за това качество.',
  'core.reason.power_saving': 'Режимът за пестене на енергия е включен.',
  'core.reason.low_memory': 'На устройството му свършва паметта.',
  'core.reason.decoders_in_use': 'Друго приложение възпроизвежда видео.',
  'core.reason.screen_hdcp_missing': 'Кабелът или екранът не допускат защитено видео.',
  'core.reason.turned_off_by_user': 'Това е изключено в настройките.',
  'core.reason.output_in_use': 'Друго приложение използва звуковия изход.',
  'core.reason.line_too_slow': 'Връзката ви е твърде бавна за тази версия.',

  // Причини: какво все пак може
  'core.reason.system_says_smooth': 'Възпроизвежда се добре.',
  'core.reason.system_says_yes': 'Може да се отвори.',
  'core.reason.system_says_rough': 'Възпроизвежда се, но може да прекъсва.',
  'core.reason.no_decoder_chip': 'Възпроизвежда се без видео чип, затова може да прекъсва.',
  'core.reason.measured_smooth': 'Преди това се е възпроизвеждало добре на това устройство.',
  'core.reason.measured_dropped_frames': 'Преди това е прекъсвало на това устройство.',
  'core.reason.screen_shows_range': 'Екранът го показва такова, каквото е.',
  'core.reason.screen_shows_base_range': 'Екранът показва това HDR видео без допълнителните данни.',
  'core.reason.screen_range_mapped': 'HDR се показва като обикновен цвят.',
  'core.reason.output_plays': 'Звукът се възпроизвежда.',
  'core.reason.output_passthrough': 'Звукът отива към ресийвъра непроменен.',
  'core.reason.output_bit_perfect': 'Звукът изобщо не се променя.',
  'core.reason.output_resampled': 'Звукът се преобразува към друга честота на семплиране.',
  'core.reason.output_downmixed': 'Съраунд звукът се възпроизвежда с по-малко канали.',
  'core.reason.line_fits': 'Връзката ви е достатъчно бърза.',

  // Причини: неизвестно
  'core.reason.system_no_answer': 'Устройството не отговори. Ще опитаме.',
  'core.reason.system_unreliable': 'Отговорът на устройството не може да се вярва. Ще опитаме.',
  'core.reason.source_value_missing': 'Липсва данни за този файл. Ще опитаме.',
  'core.reason.line_not_measured': 'Връзката още не е измерена.',

  // Причини: сървър и файл
  'core.reason.network_unreachable': 'Сървърът не може да бъде достигнат.',
  'core.reason.source_missing': 'Този файл сега не е на сървъра.',
  'core.reason.source_corrupt': 'Този файл е повреден.',
  'core.reason.source_protected': 'Този файл е защитен от копиране.',
  'core.reason.access_denied': 'Нямате достъп до това.',
  'core.reason.server_error': 'Сървърът има проблем.',
  'core.reason.server_busy': 'Сървърът е зает с други зрители.',
  'core.reason.server_cannot_make': 'Този сървър не може да направи още една версия.',
  'core.reason.offer_stale': 'Файлът се промени.',
  'core.reason.stopped_by_user': 'Спряно.',
  'core.reason.engine_failed': 'Плейърът не може да стартира.',
  'core.reason.unexplained_error': 'Това не може да се пусне тук.',
  'core.reason.nothing_left': 'Нито една версия на това не се възпроизвежда тук: {reason}.',
};

export default bgTranslations;
