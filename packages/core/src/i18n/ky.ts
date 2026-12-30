// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Kyrgyz core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ky',
 *   translations: {
 *     ...defaultTranslations,
 *     ky: kyTranslations,
 *   },
 * });
 */
export const kyTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Интернет туташуусу жок.',
  'core.network.timeout': 'Сервер өтө жай жооп берүүдө.',
  'core.network.serverError': 'Серверде проблемалар бар. Азырынча кайра аракет кылыңыз.',
  'core.network.notFound': 'Ал мазмун табылган жок.',
  'core.network.rateLimited': 'Өтө көп өтүнүч. Жайдатыңыз, ааруу.',

  // Auth
  'core.auth.unauthenticated': 'Кайра кириңиз.',
  'core.auth.forbidden': 'Сиздин эсебиңиз бул мазмунга уруксат берген жок.',
  'core.auth.refreshFailed': 'Сеансыңызды жаңырта алган жок. Кайра кирүүңүз.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Ойнотууну баштоо үчүн каалаган жерге сүртүңүз же басыңыз.',
  'core.policy.userGestureRequired': 'Дыбысты иштетүү үчүн сүртүңүз.',
  'core.policy.pipDenied': 'Сүрөттүн ичинде сүрөт бул контекстте уруксат берилген жок.',
  'core.policy.fullscreenDenied': 'Толук экран бул контекстте уруксат берилген жок.',
  'core.policy.wakeLockDenied': 'Ойнотуу учурунда экран күңүү болушу мүмкүн.',

  // Media
  'core.media.unsupported': 'Бул түзмөк бул форматты ойното албайт.',

  'core.player.problem': 'Ойноткучта көйгөй бар.',
  'core.subtitles.unavailable': 'Субтитрлер жеткиликсиз.',
  'core.cast.stopped': 'Түзмөккө берүү токтоду.',
  'core.cast.unavailable': 'Башка түзмөккө берүү жеткиликсиз.',
  'core.cast.requestFailed': 'Кабыл алуучу түзмөк бул сурамды аткара албайт.',
  'core.lyrics.unavailable': 'Ырдын сөздөрү жеткиликсиз.',
  'core.policy.outputPickUnavailable': 'Бул түзмөктө үн чыгышын өзгөртүү мүмкүн эмес.',
  'core.policy.audioOutputBlocked': 'Үн чыгаргычты алмаштырууга бөгөт коюлду.',
  'core.policy.audioOutputPermissionDenied': 'Бул үн чыгаргычты колдонууга уруксат берилген жок.',
  'core.policy.audioOutputGone': 'Бул үн чыгаргыч эми жеткиликсиз.',
  'core.policy.audioOutputFailed': 'Үн чыгаргычты алмаштыруу мүмкүн болгон жок.',
  'core.policy.audioOutputTimeout': 'Үн чыгаргыч өз убагында жооп берген жок.',
  'core.media.video': 'Бул түзмөк бул видеону ойнотпойт.',
  'core.media.screen': 'Бул экран бул видеону көрсөтө албайт.',
  'core.media.sound': 'Бул түзмөк бул үндү ойнотпойт.',
  'core.media.output': 'Сиздин үн чыгаруу бул үндү кабыл албайт.',
  'core.media.decodeFailed': 'Ойнотуу ийгиликсиз болду — кийинки жеткиликтүү булакка которуу.',
  'core.media.allDecodeFailed': 'Муну бул жерде ойнотуу мүмкүн эмес.',

  // DRM
  'core.drm.outputProtection': 'Сиздин дисплейиңиз бул мазмун үчүн коргоо талаптарын канааттандырбайт.',
  'core.drm.licenseFailed': 'Бул мазмун үчүн лицензия ала албадык.',
  'core.drm.keySystemUnsupported': 'Бул түзмөк корголгон файлдарды ойното албайт.',

  // State / dev
  'core.state.queueEmpty': 'Очереде эч нерсе жок.',
  'core.state.notReady': 'Ойноткуч әлі даяр эмес.',

  // A11y announcements
  'core.a11y.playing': '{title} ойнотулуп жатат',
  'core.a11y.paused': 'Паузалангыч',
  'core.a11y.stopped': 'Токтотулду',
  'core.a11y.seeking': '{time} که издөөдө',
  'core.a11y.trackChange': 'Азыр {title} ойнотулуп жатат',
  'core.a11y.error': 'Ойнотуу учурунда ката пайда болду',
  'core.a11y.muted': 'Үнсүз',
  'core.a11y.unmuted': 'Үн ачык',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Ойнотуу паузалангыч — башка ветка азыр ойнотулуп жатат.',
  'plugin.media-session.unsupported': 'ОС медиа элементтери бул браузерде жеткиликтүү эмес.',

  'core.reason.video_codec_missing': 'Бул түзмөк {codec} видеону ойнотушу мүмкүн эмес.',
  'core.reason.sound_codec_missing': 'Бул түзмөк {codec} үнүн ойнотушу мүмкүн эмес.',
  'core.reason.container_unsupported': 'Бул ойнотуучу {source} файлдарын ача албайт.',
  'core.reason.video_profile_unsupported': 'Бул түзмөк {codec} бул түрүн ойнотпойт.',
  'core.reason.video_chroma_unsupported': 'Бул түзмөк {source} түс деталдарын көрсөтпөйт.',
  'core.reason.video_bit_depth_unsupported': 'Видео {source}-биттүү. Бул түзмөк {device}-биттүүгө чейин ойнотот.',
  'core.reason.video_hdr_format_unsupported': 'Бул түзмөк HDR {source} версиясын ойнотпойт.',
  'core.reason.video_size_unsupported': 'Сүрөт бул түзмөк үчүн өтө чоң.',
  'core.reason.video_frame_rate_unsupported': 'Видеодо секундасына {source} кадр бар. Бул түзмөк {device} чейин ойнотот.',
  'core.reason.video_level_unsupported': 'Видео бул түзмөк үчүн өтө оор.',
  'core.reason.video_bitrate_unsupported': 'Видеодо бул түзмөк окуй алгандан көп маалымат бар.',
  'core.reason.video_interlaced_unsupported': 'Бул түзмөк interlaced видеону ойнотпойт.',
  'core.reason.screen_no_hdr': 'Бул экран HDR көрсөтпөйт.',
  'core.reason.screen_hdr_format_unsupported': 'Бул экран {source} көрсөтпөйт.',
  'core.reason.sound_version_unsupported': 'Бул түзмөк {codec} үнүнүн бул версиясын ойнотпойт.',
  'core.reason.sound_channels_unsupported': 'Үндө {source} канал бар. Бул түзмөк {device} каналга чейин ойнотот.',
  'core.reason.sound_sample_rate_unsupported': 'Бул түзмөк {source} Hz үндү ойнотпойт.',
  'core.reason.sound_bit_depth_unsupported': 'Бул түзмөк {source}-биттүү үндү ойнотпойт.',
  'core.reason.output_passthrough_unsupported': 'Сиздин динамик же ресивер {source} үндү кабыл албайт.',
  'core.reason.output_channels_unsupported': 'Сиздин үн чыгаруу {device} каналга чейин кабыл алат.',
  'core.reason.output_sample_rate_unsupported': 'Сиздин үн чыгаруу {source} Hz кабыл албайт.',
  'core.reason.video_property_unsupported': 'Бул түзмөк бул видеону ойнотпойт ({property}).',
  'core.reason.screen_property_unsupported': 'Бул экран бул видеону көрсөтө албайт ({property}).',
  'core.reason.sound_property_unsupported': 'Бул түзмөк бул үндү ойнотпойт ({property}).',
  'core.reason.output_property_unsupported': 'Сиздин үн чыгаруу бул үндү кабыл албайт ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Бул ойнотуучу бул файл түрүндө {codec} ойнотпойт.',
  'core.reason.video_combination_unsupported': 'Бул өлчөм менен кадр ылдамдыгы бирге бул түзмөк үчүн өтө көп.',
  'core.reason.sound_combination_unsupported': 'Бул түзмөк бул үндү бул формада ойнотпойт.',
  'core.reason.measured_decode_error': 'Бул версия бул түзмөктө токтоп калды.',
  'core.reason.measured_black_picture': 'Бул версия бул түзмөктө сүрөт көрсөткөн жок.',
  'core.reason.measured_no_sound': 'Бул версия бул түзмөктө үн берген жок.',
  'core.reason.device_hot': 'Бул сапат үчүн түзмөк өтө ысык.',
  'core.reason.device_busy': 'Бул сапат үчүн түзмөк өтө бош эмес.',
  'core.reason.power_saving': 'Энергияны үнөмдөө иштеп жатат.',
  'core.reason.low_memory': 'Түзмөктө эс тутум аз.',
  'core.reason.decoders_in_use': 'Башка колдонмо видео ойнотуп жатат.',
  'core.reason.screen_hdcp_missing': 'Кабель же экран корголгон видеого уруксат бербейт.',
  'core.reason.turned_off_by_user': 'Бул жөндөөлөрдө өчүк.',
  'core.reason.output_in_use': 'Башка колдонмо үн чыгарууну колдонуп жатат.',
  'core.reason.line_too_slow': 'Сиздин байланыш бул версия үчүн өтө жай.',
  'core.reason.system_says_smooth': 'Жакшы ойнотот.',
  'core.reason.system_says_yes': 'Ачса болот.',
  'core.reason.system_says_rough': 'Ойнотот, бирок акырындашып калышы мүмкүн.',
  'core.reason.no_decoder_chip': 'Видео чипсиз ойнотот, андыктан акырындашып калышы мүмкүн.',
  'core.reason.measured_smooth': 'Мурун бул түзмөктө жакшы ойноткон.',
  'core.reason.measured_dropped_frames': 'Мурун бул түзмөктө акырындашып калган.',
  'core.reason.screen_shows_range': 'Экран аны бар абалында көрсөтөт.',
  'core.reason.screen_shows_base_range': 'Экран бул HDR видеону кошумча маалыматсыз көрсөтөт.',
  'core.reason.screen_range_mapped': 'HDR кадимки түстөй көрсөтүлөт.',
  'core.reason.output_plays': 'Үн ойнотулат.',
  'core.reason.output_passthrough': 'Үн өзгөртүлбөй сиздин ресиверге жетет.',
  'core.reason.output_bit_perfect': 'Үн такыр өзгөртүлбөйт.',
  'core.reason.output_resampled': 'Үн башка үлгү ылдамдыгына айландырылат.',
  'core.reason.output_downmixed': 'Сюраунд азыраак каналда ойнотулат.',
  'core.reason.line_fits': 'Сиздин байланыш жетиштүү ылдам.',
  'core.reason.system_no_answer': 'Түзмөк жооп берген жок. Кайра аракет кылабыз.',
  'core.reason.system_unreliable': 'Түзмөктүн жообуна ишенүүгө болбойт. Кайра аракет кылабыз.',
  'core.reason.source_value_missing': 'Бул файл жөнүндө бир маалымат жок. Кайра аракет кылабыз.',
  'core.reason.line_not_measured': 'Байланыш али өлчөнгөн жок.',
  'core.reason.network_unreachable': 'Серверге жетүү мүмкүн эмес.',
  'core.reason.source_missing': 'Бул файл азыр серверде жок.',
  'core.reason.source_corrupt': 'Бул файл бузулган.',
  'core.reason.source_protected': 'Бул файл көчүрүүдөн корголгон.',
  'core.reason.access_denied': 'Сизде муга кирүү укугу жок.',
  'core.reason.server_error': 'Серверде көйгөй бар.',
  'core.reason.server_busy': 'Сервер башка көрүүчүлөр менен бош эмес.',
  'core.reason.server_cannot_make': 'Бул сервер башка версия жасай албайт.',
  'core.reason.offer_stale': 'Файл өзгөрдү.',
  'core.reason.stopped_by_user': 'Токтотулду.',
  'core.reason.engine_failed': 'Ойноткуч иштебей жатат.',
  'core.reason.unexplained_error': 'Муну бул жерде ойнотуу мүмкүн эмес.',
  'core.reason.nothing_left': 'Бул мазмундун эч бир версиясы бул жерде ойнобойт: {reason}.',
};

export default kyTranslations;
