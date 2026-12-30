// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Ukrainian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'uk',
 *   translations: {
 *     ...defaultTranslations,
 *     uk: ukTranslations,
 *   },
 * });
 */
export const ukTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Немає підключення до Інтернету.',
  'core.network.timeout': 'Сервер надто довго не відповідає.',
  'core.network.serverError': 'Сервер має проблеми. Повторіть спробу за момент.',
  'core.network.notFound': 'Цей вміст не знайдено.',
  'core.network.rateLimited': 'Надто багато запитів. Будь ласка, повільніше.',

  // Auth
  'core.auth.unauthenticated': 'Увійдіть знову.',
  'core.auth.forbidden': 'Ваш обліковий запис не має доступу до цього вмісту.',
  'core.auth.refreshFailed': 'Не вдалося оновити сеанс. Увійдіть ще раз.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Торкніться або клацніть будь-де, щоб почати відтворення.',
  'core.policy.userGestureRequired': 'Торкніться, щоб увімкнути звук.',
  'core.policy.pipDenied': 'Картинка в картинці не дозволена в цьому контексті.',
  'core.policy.fullscreenDenied': 'На весь екран не дозволено в цьому контексті.',
  'core.policy.wakeLockDenied': 'Екран може потемніти під час відтворення.',

  // Media
  'core.media.unsupported': 'Цей пристрій не підтримує цей формат.',

  'core.player.problem': 'У програвачі виникла проблема.',
  'core.subtitles.unavailable': 'Субтитри недоступні.',
  'core.cast.stopped': 'Трансляція зупинилася.',
  'core.cast.unavailable': 'Трансляція на інший пристрій недоступна.',
  'core.cast.requestFailed': 'Пристрій-отримувач не може виконати цей запит.',
  'core.lyrics.unavailable': 'Текст пісні недоступний.',
  'core.policy.outputPickUnavailable': 'На цьому пристрої не можна змінити вихід звуку.',
  'core.policy.audioOutputBlocked': 'Зміну виходу звуку заблоковано.',
  'core.policy.audioOutputPermissionDenied': 'У доступі до цього виходу звуку відмовлено.',
  'core.policy.audioOutputGone': 'Цей вихід звуку більше недоступний.',
  'core.policy.audioOutputFailed': 'Не вдалося змінити вихід звуку.',
  'core.policy.audioOutputTimeout': 'Вихід звуку не відповів вчасно.',
  'core.media.video': 'Цей пристрій не відтворює це відео.',
  'core.media.screen': 'Цей екран не може показати це відео.',
  'core.media.sound': 'Цей пристрій не відтворює цей звук.',
  'core.media.output': 'Ваш вихід звуку не приймає цей звук.',
  'core.media.decodeFailed': 'Відтворення не вдалося — перехід до наступного доступного джерела.',
  'core.media.allDecodeFailed': 'Тут це неможливо відтворити.',

  // DRM
  'core.drm.outputProtection': 'Ваш дисплей не відповідає вимогам захисту для цього вмісту.',
  'core.drm.licenseFailed': 'Не вдалося отримати ліцензію на цей вміст.',
  'core.drm.keySystemUnsupported': 'Цей пристрій не відтворює захищені файли.',

  // State / dev
  'core.state.queueEmpty': 'У черзі нічого нема.',
  'core.state.notReady': 'Плеєр поки не готовий.',

  // A11y announcements
  'core.a11y.playing': '{title} відтворюється',
  'core.a11y.paused': 'Зупинено',
  'core.a11y.stopped': 'Зупинено',
  'core.a11y.seeking': 'Пошук до {time}',
  'core.a11y.trackChange': 'Зараз відтворюється {title}',
  'core.a11y.error': 'Під час відтворення сталася помилка',
  'core.a11y.muted': 'Без звуку',
  'core.a11y.unmuted': 'Звук увімкнений',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Відтворення призупинено — інша вкладка зараз відтворюється.',
  'plugin.media-session.unsupported': 'Елементи керування медіа ОС недоступні в цьому браузері.',
  // Причини: пристрій і екран
  'core.reason.video_codec_missing': 'Цей пристрій не може відтворити відео {codec}.',
  'core.reason.sound_codec_missing': 'Цей пристрій не може відтворити звук {codec}.',
  'core.reason.container_unsupported': 'Цей програвач не відкриває файли {source}.',
  'core.reason.video_profile_unsupported': 'Цей пристрій не відтворює такий тип {codec}.',
  'core.reason.video_chroma_unsupported': 'Цей пристрій не показує деталі кольору {source}.',
  'core.reason.video_bit_depth_unsupported': 'Відео має {source}-біт. Цей пристрій відтворює до {device}-біт.',
  'core.reason.video_hdr_format_unsupported': 'Цей пристрій не відтворює HDR-версію {source}.',
  'core.reason.video_size_unsupported': 'Зображення завелике для цього пристрою.',
  'core.reason.video_frame_rate_unsupported': 'Відео має {source} кадрів на секунду. Цей пристрій відтворює до {device}.',
  'core.reason.video_level_unsupported': 'Відео занадто важке для цього пристрою.',
  'core.reason.video_bitrate_unsupported': 'Відео містить більше даних, ніж цей пристрій може прочитати.',
  'core.reason.video_interlaced_unsupported': 'Цей пристрій не відтворює відео з черезрядковою розгорткою.',
  'core.reason.screen_no_hdr': 'Цей екран не показує HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Цей екран не показує {source}.',
  'core.reason.sound_version_unsupported': 'Цей пристрій не відтворює цю версію звуку {codec}.',
  'core.reason.sound_channels_unsupported': 'Звук має {source} каналів. Цей пристрій відтворює до {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Цей пристрій не відтворює звук {source} Гц.',
  'core.reason.sound_bit_depth_unsupported': 'Цей пристрій не відтворює звук {source}-біт.',
  'core.reason.output_passthrough_unsupported': 'Ваша колонка або ресивер не приймає звук {source}.',
  'core.reason.output_channels_unsupported': 'Ваш вихід звуку приймає до {device} каналів.',
  'core.reason.output_sample_rate_unsupported': 'Ваш вихід звуку не приймає {source} Гц.',
  'core.reason.video_property_unsupported': 'Цей пристрій не відтворює це відео ({property}).',
  'core.reason.screen_property_unsupported': 'Цей екран не може показати це відео ({property}).',
  'core.reason.sound_property_unsupported': 'Цей пристрій не відтворює цей звук ({property}).',
  'core.reason.output_property_unsupported': 'Ваш вихід звуку не приймає цей звук ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Цей програвач не відтворює {codec} у такому типі файлу.',
  'core.reason.video_combination_unsupported': 'Ця роздільна здатність і частота кадрів разом занадто великі для цього пристрою.',
  'core.reason.sound_combination_unsupported': 'Цей пристрій не відтворює цей звук у такому вигляді.',

  // Причини: виміряно на цьому пристрої
  'core.reason.measured_decode_error': 'Ця версія зупинилася на цьому пристрої.',
  'core.reason.measured_black_picture': 'Ця версія на цьому пристрої не показала зображення.',
  'core.reason.measured_no_sound': 'Ця версія на цьому пристрої не відтворила звуку.',

  // Причини: зараз
  'core.reason.device_hot': 'Пристрій занадто нагрітий для цієї якості.',
  'core.reason.device_busy': 'Пристрій занадто зайнятий для цієї якості.',
  'core.reason.power_saving': 'Увімкнено режим економії енергії.',
  'core.reason.low_memory': 'На пристрої мало пам\'яті.',
  'core.reason.decoders_in_use': 'Інший застосунок відтворює відео.',
  'core.reason.screen_hdcp_missing': 'Кабель або екран не дозволяють захищене відео.',
  'core.reason.turned_off_by_user': 'Цю функцію вимкнено в налаштуваннях.',
  'core.reason.output_in_use': 'Інший застосунок використовує вихід звуку.',
  'core.reason.line_too_slow': 'Ваше з\'єднання занадто повільне для цієї версії.',

  // Причини: що вже можна
  'core.reason.system_says_smooth': 'Відтворюється добре.',
  'core.reason.system_says_yes': 'Можна відкрити.',
  'core.reason.system_says_rough': 'Відтворюється, але може смикатися.',
  'core.reason.no_decoder_chip': 'Відтворюється без відеочипа, тому може смикатися.',
  'core.reason.measured_smooth': 'Раніше на цьому пристрої відтворювалося добре.',
  'core.reason.measured_dropped_frames': 'Раніше на цьому пристрої смикалося.',
  'core.reason.screen_shows_range': 'Екран показує як є.',
  'core.reason.screen_shows_base_range': 'Екран показує це HDR-відео без додаткових даних.',
  'core.reason.screen_range_mapped': 'HDR показується як звичайний колір.',
  'core.reason.output_plays': 'Звук відтворюється.',
  'core.reason.output_passthrough': 'Звук іде на ваш ресивер без змін.',
  'core.reason.output_bit_perfect': 'Звук взагалі не змінюється.',
  'core.reason.output_resampled': 'Звук перетворюється на іншу частоту дискретизації.',
  'core.reason.output_downmixed': 'Об\'ємний звук відтворюється меншою кількістю каналів.',
  'core.reason.line_fits': 'Ваше з\'єднання достатньо швидке.',

  // Причини: невідомо
  'core.reason.system_no_answer': 'Пристрій не відповів. Ми спробуємо.',
  'core.reason.system_unreliable': 'Відповіді пристрою не можна довіряти. Ми спробуємо.',
  'core.reason.source_value_missing': 'Деяких даних про цей файл бракує. Ми спробуємо.',
  'core.reason.line_not_measured': 'З\'єднання ще не виміряно.',

  // Причини: сервер і файл
  'core.reason.network_unreachable': 'Сервер недоступний.',
  'core.reason.source_missing': 'Цього файлу зараз немає на сервері.',
  'core.reason.source_corrupt': 'Цей файл пошкоджено.',
  'core.reason.source_protected': 'Цей файл захищено від копіювання.',
  'core.reason.access_denied': 'У вас немає доступу до цього.',
  'core.reason.server_error': 'На сервері виникла проблема.',
  'core.reason.server_busy': 'Сервер зайнятий іншими глядачами.',
  'core.reason.server_cannot_make': 'Цей сервер не може створити іншу версію.',
  'core.reason.offer_stale': 'Файл змінився.',
  'core.reason.stopped_by_user': 'Зупинено.',
  'core.reason.engine_failed': 'Програвач не запускається.',
  'core.reason.unexplained_error': 'Тут це неможливо відтворити.',
  'core.reason.nothing_left': 'Жодна версія цього тут не відтворюється: {reason}.',
};

export default ukTranslations;
