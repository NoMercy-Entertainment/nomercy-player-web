// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Russian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ru',
 *   translations: {
 *     ...defaultTranslations,
 *     ru: ruTranslations,
 *   },
 * });
 */
export const ruTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Нет подключения к интернету.',
  'core.network.timeout': 'Сервер слишком долго не отвечает.',
  'core.network.serverError': 'На сервере возникли проблемы. Повторите попытку через момент.',
  'core.network.notFound': 'Этот контент не найден.',
  'core.network.rateLimited': 'Слишком много запросов. Пожалуйста, притормозите.',

  // Auth
  'core.auth.unauthenticated': 'Войдите снова.',
  'core.auth.forbidden': 'Ваша учетная запись не имеет доступа к этому контенту.',
  'core.auth.refreshFailed': 'Не удалось обновить сеанс. Войдите снова.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Коснитесь или щелкните где-нибудь, чтобы начать воспроизведение.',
  'core.policy.userGestureRequired': 'Коснитесь, чтобы включить звук.',
  'core.policy.pipDenied': 'Картинка в картинке не разрешена в этом контексте.',
  'core.policy.fullscreenDenied': 'Полноэкранный режим не разрешен в этом контексте.',
  'core.policy.wakeLockDenied': 'Экран может потемнеть во время воспроизведения.',

  // Media
  'core.media.unsupported': 'Это устройство не поддерживает этот формат.',

  'core.player.problem': 'В работе проигрывателя возникла проблема.',
  'core.subtitles.unavailable': 'Субтитры недоступны.',
  'core.cast.stopped': 'Трансляция остановилась.',
  'core.cast.unavailable': 'Трансляция на другое устройство недоступна.',
  'core.cast.requestFailed': 'Принимающее устройство не может выполнить этот запрос.',
  'core.lyrics.unavailable': 'Текст песни недоступен.',
  'core.policy.outputPickUnavailable': 'На этом устройстве нельзя изменить выход звука.',
  'core.policy.audioOutputBlocked': 'Смена выхода звука заблокирована.',
  'core.policy.audioOutputPermissionDenied': 'В доступе к этому выходу звука отказано.',
  'core.policy.audioOutputGone': 'Этот выход звука больше недоступен.',
  'core.policy.audioOutputFailed': 'Не удалось сменить выход звука.',
  'core.policy.audioOutputTimeout': 'Выход звука не ответил вовремя.',
  'core.media.video': 'Это устройство не воспроизводит это видео.',
  'core.media.screen': 'Этот экран не может показать это видео.',
  'core.media.sound': 'Это устройство не воспроизводит этот звук.',
  'core.media.output': 'Ваш аудиовыход не принимает этот звук.',
  'core.media.decodeFailed': 'Воспроизведение не удалось — переключение на следующий доступный источник.',
  'core.media.allDecodeFailed': 'Здесь это воспроизвести нельзя.',

  // DRM
  'core.drm.outputProtection': 'Ваш дисплей не соответствует требованиям защиты для этого контента.',
  'core.drm.licenseFailed': 'Не удалось получить лицензию на этот контент.',
  'core.drm.keySystemUnsupported': 'Это устройство не воспроизводит защищённые файлы.',

  // State / dev
  'core.state.queueEmpty': 'В очереди ничего нет.',
  'core.state.notReady': 'Плеер еще не готов.',

  // A11y announcements
  'core.a11y.playing': 'Воспроизведение {title}',
  'core.a11y.paused': 'Приостановлено',
  'core.a11y.stopped': 'Остановлено',
  'core.a11y.seeking': 'Поиск по {time}',
  'core.a11y.trackChange': 'Сейчас воспроизводится {title}',
  'core.a11y.error': 'Во время воспроизведения произошла ошибка',
  'core.a11y.muted': 'Отключено',
  'core.a11y.unmuted': 'Звук включен',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Воспроизведение приостановлено — другая вкладка воспроизводится.',
  'plugin.media-session.unsupported': 'Элементы управления мультимедиа ОС недоступны в этом браузере.',

  // Причины: устройство и экран
  'core.reason.video_codec_missing': 'Это устройство не может воспроизвести видео {codec}.',
  'core.reason.sound_codec_missing': 'Это устройство не может воспроизвести звук {codec}.',
  'core.reason.container_unsupported': 'Этот проигрыватель не открывает файлы {source}.',
  'core.reason.video_profile_unsupported': 'Это устройство не воспроизводит такой тип {codec}.',
  'core.reason.video_chroma_unsupported': 'Это устройство не показывает цветовые детали {source}.',
  'core.reason.video_bit_depth_unsupported': 'Видео имеет {source}-битную глубину. Это устройство воспроизводит до {device} бит.',
  'core.reason.video_hdr_format_unsupported': 'Это устройство не воспроизводит HDR-версию {source}.',
  'core.reason.video_size_unsupported': 'Изображение слишком большое для этого устройства.',
  'core.reason.video_frame_rate_unsupported': 'В видео {source} кадров в секунду. Это устройство воспроизводит до {device}.',
  'core.reason.video_level_unsupported': 'Видео слишком тяжёлое для этого устройства.',
  'core.reason.video_bitrate_unsupported': 'В видео больше данных, чем может прочитать это устройство.',
  'core.reason.video_interlaced_unsupported': 'Это устройство не воспроизводит чересстрочное видео.',
  'core.reason.screen_no_hdr': 'Этот экран не показывает HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Этот экран не показывает {source}.',
  'core.reason.sound_version_unsupported': 'Это устройство не воспроизводит эту версию звука {codec}.',
  'core.reason.sound_channels_unsupported': 'Звук имеет {source} каналов. Это устройство воспроизводит до {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Это устройство не воспроизводит звук с частотой {source} Гц.',
  'core.reason.sound_bit_depth_unsupported': 'Это устройство не воспроизводит звук {source}-битной глубины.',
  'core.reason.output_passthrough_unsupported': 'Ваша колонка или ресивер не принимает звук {source}.',
  'core.reason.output_channels_unsupported': 'Ваш аудиовыход принимает до {device} каналов.',
  'core.reason.output_sample_rate_unsupported': 'Ваш аудиовыход не принимает частоту {source} Гц.',
  'core.reason.video_property_unsupported': 'Это устройство не воспроизводит это видео ({property}).',
  'core.reason.screen_property_unsupported': 'Этот экран не может показать это видео ({property}).',
  'core.reason.sound_property_unsupported': 'Это устройство не воспроизводит этот звук ({property}).',
  'core.reason.output_property_unsupported': 'Ваш аудиовыход не принимает этот звук ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Этот проигрыватель не воспроизводит {codec} в таком типе файла.',
  'core.reason.video_combination_unsupported': 'Такой размер и такая частота кадров вместе — слишком много для этого устройства.',
  'core.reason.sound_combination_unsupported': 'Это устройство не воспроизводит этот звук в таком виде.',

  // Причины: проверено на этом устройстве
  'core.reason.measured_decode_error': 'Эта версия остановилась на этом устройстве.',
  'core.reason.measured_black_picture': 'Эта версия не показала изображение на этом устройстве.',
  'core.reason.measured_no_sound': 'Эта версия не дала звука на этом устройстве.',

  // Причины: сейчас
  'core.reason.device_hot': 'Устройство слишком горячее для этого качества.',
  'core.reason.device_busy': 'Устройство слишком занято для этого качества.',
  'core.reason.power_saving': 'Включено энергосбережение.',
  'core.reason.low_memory': 'На устройстве мало памяти.',
  'core.reason.decoders_in_use': 'Другое приложение воспроизводит видео.',
  'core.reason.screen_hdcp_missing': 'Кабель или экран не пропускают защищённое видео.',
  'core.reason.turned_off_by_user': 'Эта функция отключена в настройках.',
  'core.reason.output_in_use': 'Другое приложение использует аудиовыход.',
  'core.reason.line_too_slow': 'Ваше подключение слишком медленное для этой версии.',

  // Причины: что уже работает
  'core.reason.system_says_smooth': 'Воспроизводится хорошо.',
  'core.reason.system_says_yes': 'Может быть открыто.',
  'core.reason.system_says_rough': 'Воспроизводится, но может тормозить.',
  'core.reason.no_decoder_chip': 'Воспроизводится без видеочипа, поэтому может тормозить.',
  'core.reason.measured_smooth': 'Раньше на этом устройстве воспроизводилось хорошо.',
  'core.reason.measured_dropped_frames': 'Раньше на этом устройстве тормозило.',
  'core.reason.screen_shows_range': 'Экран показывает как есть.',
  'core.reason.screen_shows_base_range': 'Экран показывает этот HDR-видео без дополнительных данных.',
  'core.reason.screen_range_mapped': 'HDR показывается как обычный цвет.',
  'core.reason.output_plays': 'Звук играет.',
  'core.reason.output_passthrough': 'Звук уходит на ресивер без изменений.',
  'core.reason.output_bit_perfect': 'Звук совсем не меняется.',
  'core.reason.output_resampled': 'Звук переводится на другую частоту дискретизации.',
  'core.reason.output_downmixed': 'Объёмный звук воспроизводится меньшим числом каналов.',
  'core.reason.line_fits': 'Ваше подключение достаточно быстрое.',

  // Причины: неизвестно
  'core.reason.system_no_answer': 'Устройство не ответило. Пробуем.',
  'core.reason.system_unreliable': 'Ответу устройства нельзя доверять. Пробуем.',
  'core.reason.source_value_missing': 'Не хватает сведений о этом файле. Пробуем.',
  'core.reason.line_not_measured': 'Подключение ещё не измерено.',

  // Причины: сервер и файл
  'core.reason.network_unreachable': 'Сервер недоступен.',
  'core.reason.source_missing': 'Этого файла сейчас нет на сервере.',
  'core.reason.source_corrupt': 'Этот файл повреждён.',
  'core.reason.source_protected': 'Этот файл защищён от копирования.',
  'core.reason.access_denied': 'У вас нет доступа к этому.',
  'core.reason.server_error': 'На сервере возникла проблема.',
  'core.reason.server_busy': 'Сервер занят другими зрителями.',
  'core.reason.server_cannot_make': 'Этот сервер не может подготовить другую версию.',
  'core.reason.offer_stale': 'Файл изменился.',
  'core.reason.stopped_by_user': 'Остановлено.',
  'core.reason.engine_failed': 'Проигрыватель не запускается.',
  'core.reason.unexplained_error': 'Здесь это воспроизвести нельзя.',
  'core.reason.nothing_left': 'Ни одна версия этого здесь не воспроизводится: {reason}.',
};

export default ruTranslations;
