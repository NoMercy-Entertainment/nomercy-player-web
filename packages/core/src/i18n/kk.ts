// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Kazakh core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'kk',
 *   translations: {
 *     ...defaultTranslations,
 *     kk: kkTranslations,
 *   },
 * });
 */
export const kkTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Интернет байланысы жоқ.',
  'core.network.timeout': 'Сервердің жауабы тым кешігіп жатыр.',
  'core.network.serverError': 'Сервер ақаулары бар. Бір сәтте қайта талпыныңыз.',
  'core.network.notFound': 'Бұл мазмұнды табу мүмкін болмады.',
  'core.network.rateLimited': 'Тым көп сұраулар. Түсінік болыңыз.',

  // Auth
  'core.auth.unauthenticated': 'Қайта кіріңіз.',
  'core.auth.forbidden': 'Сіздің есептік жазбасы осы мазмұнға қатынауға құқылы емес.',
  'core.auth.refreshFailed': 'Сеансты жаңарту мүмкін болмады. Қайта келіңіз.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Ойнатуды бастау үшін бірде-бір жерге құрт ұрыңыз.',
  'core.policy.userGestureRequired': 'Дыбысты іске қосу үшін құрт ұрыңыз.',
  'core.policy.pipDenied': 'Осы контекстінде суреттің ішіндегі сурет рұқсат етілмеген.',
  'core.policy.fullscreenDenied': 'Осы контекстінде толық экран рұқсат етілмеген.',
  'core.policy.wakeLockDenied': 'Ойнату кезінде экран сөнуі мүмкін.',

  // Media
  'core.media.unsupported': 'Бұл құрылғы осы пішімді ойната алмайды.',

  'core.player.problem': 'Ойнатқышта мәселе бар.',
  'core.subtitles.unavailable': 'Субтитрлер қолжетімсіз.',
  'core.cast.stopped': 'Трансляция тоқтады.',
  'core.cast.unavailable': 'Басқа құрылғыға жіберу қолжетімсіз.',
  'core.cast.requestFailed': 'Қабылдаушы құрылғы бұл сұрауды орындай алмайды.',
  'core.lyrics.unavailable': 'Ән мәтіні қолжетімсіз.',
  'core.policy.outputPickUnavailable': 'Бұл құрылғыда дыбыс шығысын өзгерту мүмкін емес.',
  'core.policy.audioOutputBlocked': 'Дыбыс шығысын өзгерту бұғатталды.',
  'core.policy.audioOutputPermissionDenied': 'Бұл дыбыс шығысын пайдалануға рұқсат берілмеді.',
  'core.policy.audioOutputGone': 'Бұл дыбыс шығысы енді қолжетімсіз.',
  'core.policy.audioOutputFailed': 'Дыбыс шығысын өзгерту мүмкін болмады.',
  'core.policy.audioOutputTimeout': 'Дыбыс шығысы уақытында жауап бермеді.',
  'core.media.video': 'Бұл құрылғы бұл бейнені ойната алмайды.',
  'core.media.screen': 'Бұл экран бұл бейнені көрсете алмайды.',
  'core.media.sound': 'Бұл құрылғы бұл дыбысты ойната алмайды.',
  'core.media.output': 'Сіздің дыбыс шығысыңыз бұл дыбысты қабылдамайды.',
  'core.media.decodeFailed': 'Ойнату сәтсіз болды — келесі қолжетімді көзге ауысу.',
  'core.media.allDecodeFailed': 'Мұны мұнда ойнату мүмкін емес.',

  // DRM
  'core.drm.outputProtection': 'Сіздің дисплейіңіз осы мазмұнның қорғау талаптарын қанағаттандырмайды.',
  'core.drm.licenseFailed': 'Осы мазмұн үшін лицензия алу мүмкін болмады.',
  'core.drm.keySystemUnsupported': 'Бұл құрылғы қорғалған файлдарды ойната алмайды.',

  // State / dev
  'core.state.queueEmpty': 'Ұстағыда ештеңе жоқ.',
  'core.state.notReady': 'Ойнатқышы әлі де дайын емес.',

  // A11y announcements
  'core.a11y.playing': '{title} ойнатылуда',
  'core.a11y.paused': 'Тоқтатылды',
  'core.a11y.stopped': 'Тоқтаталды',
  'core.a11y.seeking': '{time}-ге іздеу',
  'core.a11y.trackChange': 'Қазір {title} ойнатылуда',
  'core.a11y.error': 'Ойнату кезінде қате орын алды',
  'core.a11y.muted': 'Дыбысы өшірілген',
  'core.a11y.unmuted': 'Дыбысы қосылған',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Ойнату тоқтатылды — өзге де қойындақ қазір ойнатылуда.',
  'plugin.media-session.unsupported': 'ОС медиа басқарылымдары осы браузерде қолмайды.',

  'core.reason.video_codec_missing': 'Бұл құрылғы {codec} бейнесін ойната алмайды.',
  'core.reason.sound_codec_missing': 'Бұл құрылғы {codec} дыбысын ойната алмайды.',
  'core.reason.container_unsupported': 'Бұл ойнатқыш {source} файлдарын аша алмайды.',
  'core.reason.video_profile_unsupported': 'Бұл құрылғы {codec} бейнесінің осы түрін ойната алмайды.',
  'core.reason.video_chroma_unsupported': 'Бұл құрылғы {source} түс бөлшектерін көрсете алмайды.',
  'core.reason.video_bit_depth_unsupported': 'Бейне {source}-биттік. Бұл құрылғы {device}-биттікке дейін ойнатады.',
  'core.reason.video_hdr_format_unsupported': 'Бұл құрылғы HDR {source} нұсқасын ойната алмайды.',
  'core.reason.video_size_unsupported': 'Кадр бұл құрылғы үшін тым үлкен.',
  'core.reason.video_frame_rate_unsupported': 'Бейнеде секундына {source} кадр бар. Бұл құрылғы {device}-ке дейін ойнатады.',
  'core.reason.video_level_unsupported': 'Бейне бұл құрылғы үшін тым ауыр.',
  'core.reason.video_bitrate_unsupported': 'Бейнеде бұл құрылғы оқи алатыннан көп дерек бар.',
  'core.reason.video_interlaced_unsupported': 'Бұл құрылғы интерлейсті бейнені ойната алмайды.',
  'core.reason.screen_no_hdr': 'Бұл экран HDR көрсете алмайды.',
  'core.reason.screen_hdr_format_unsupported': 'Бұл экран {source} көрсете алмайды.',
  'core.reason.sound_version_unsupported': 'Бұл құрылғы {codec} дыбысының бұл нұсқасын ойната алмайды.',
  'core.reason.sound_channels_unsupported': 'Дыбыста {source} арна бар. Бұл құрылғы {device} арнаға дейін ойнатады.',
  'core.reason.sound_sample_rate_unsupported': 'Бұл құрылғы {source} Гц дыбысын ойната алмайды.',
  'core.reason.sound_bit_depth_unsupported': 'Бұл құрылғы {source}-биттік дыбысты ойната алмайды.',
  'core.reason.output_passthrough_unsupported': 'Сіздің динамигіңіз немесе ресивэріңіз {source} дыбысын қабылдамайды.',
  'core.reason.output_channels_unsupported': 'Сіздің дыбыс шығысыңыз {device} арнаға дейін қабылдайды.',
  'core.reason.output_sample_rate_unsupported': 'Сіздің дыбыс шығысыңыз {source} Гц қабылдамайды.',
  'core.reason.video_property_unsupported': 'Бұл құрылғы бұл бейнені ойната алмайды ({property}).',
  'core.reason.screen_property_unsupported': 'Бұл экран бұл бейнені көрсете алмайды ({property}).',
  'core.reason.sound_property_unsupported': 'Бұл құрылғы бұл дыбысты ойната алмайды ({property}).',
  'core.reason.output_property_unsupported': 'Сіздің дыбыс шығысыңыз бұл дыбысты қабылдамайды ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Бұл ойнатқыш осы файл түрінде {codec} ойната алмайды.',
  'core.reason.video_combination_unsupported': 'Бұл өлшем мен кадр жиілігі бірге бұл құрылғы үшін тым көп.',
  'core.reason.sound_combination_unsupported': 'Бұл құрылғы бұл дыбысты осы түрде ойната алмайды.',
  'core.reason.measured_decode_error': 'Бұл нұсқа осы құрылғыда тоқтап қалды.',
  'core.reason.measured_black_picture': 'Бұл нұсқа осы құрылғыда кескін көрсетпеді.',
  'core.reason.measured_no_sound': 'Бұл нұсқа осы құрылғыда дыбыс бермеді.',
  'core.reason.device_hot': 'Құрылғы бұл сапа үшін тым ыстық.',
  'core.reason.device_busy': 'Құрылғы бұл сапа үшін тым жүктеулі.',
  'core.reason.power_saving': 'Қуатты үнемдеу қосулы.',
  'core.reason.low_memory': 'Құрылғыда жад аз.',
  'core.reason.decoders_in_use': 'Басқа қолданба бейне ойнатып жатыр.',
  'core.reason.screen_hdcp_missing': 'Кабель немесе экран қорғалған бейнеге рұқсат бермейді.',
  'core.reason.turned_off_by_user': 'Бұл параметрлерде өшірулі.',
  'core.reason.output_in_use': 'Басқа қолданба дыбыс шығысын пайдаланып жатыр.',
  'core.reason.line_too_slow': 'Сіздің байланысыңыз бұл нұсқа үшін тым баяу.',
  'core.reason.system_says_smooth': 'Жақсы ойнатады.',
  'core.reason.system_says_yes': 'Ашуға болады.',
  'core.reason.system_says_rough': 'Ойнатады, бірақ кідіруі мүмкін.',
  'core.reason.no_decoder_chip': 'Бейне чипсіз ойнатады, сондықтан кідіруі мүмкін.',
  'core.reason.measured_smooth': 'Бұрын бұл құрылғыда жақсы ойнатты.',
  'core.reason.measured_dropped_frames': 'Бұрын бұл құрылғыда кідірді.',
  'core.reason.screen_shows_range': 'Экран оны бар күйінде көрсетеді.',
  'core.reason.screen_shows_base_range': 'Экран бұл HDR бейнені қосымша деректерсіз көрсетеді.',
  'core.reason.screen_range_mapped': 'HDR қалыпты түстер ретінде көрсетіледі.',
  'core.reason.output_plays': 'Дыбыс ойнайды.',
  'core.reason.output_passthrough': 'Дыбыс өзгеріссіз сіздің ресивэріңізге барады.',
  'core.reason.output_bit_perfect': 'Дыбыс мүлде өзгермейді.',
  'core.reason.output_resampled': 'Дыбыс басқа үлгілеу жиілігіне түрлендіріледі.',
  'core.reason.output_downmixed': 'Сюраунд азырақ арнамен ойнатылады.',
  'core.reason.line_fits': 'Сіздің байланысыңыз жеткілікті жылдам.',
  'core.reason.system_no_answer': 'Құрылғы жауап бермеді. Қайта көреміз.',
  'core.reason.system_unreliable': 'Құрылғы жауабына сенуге болмайды. Қайта көреміз.',
  'core.reason.source_value_missing': 'Осы файл туралы бір деректер жоқ. Қайта көреміз.',
  'core.reason.line_not_measured': 'Байланыс әлі өлшенген жоқ.',
  'core.reason.network_unreachable': 'Серверге қол жеткізу мүмкін емес.',
  'core.reason.source_missing': 'Бұл файл қазір серверде жоқ.',
  'core.reason.source_corrupt': 'Бұл файл зақымданған.',
  'core.reason.source_protected': 'Бұл файл көшіруден қорғалған.',
  'core.reason.access_denied': 'Сізде бұған қатынау жоқ.',
  'core.reason.server_error': 'Серверде мәселе бар.',
  'core.reason.server_busy': 'Сервер басқа көрермендермен бос емес.',
  'core.reason.server_cannot_make': 'Бұл сервер басқа нұсқа жасай алмайды.',
  'core.reason.offer_stale': 'Файл өзгерді.',
  'core.reason.stopped_by_user': 'Тоқтатылды.',
  'core.reason.engine_failed': 'Ойнатқыш іске қосылмайды.',
  'core.reason.unexplained_error': 'Мұны мұнда ойнату мүмкін емес.',
  'core.reason.nothing_left': 'Бұл мазмұнның ешбір нұсқасы осында ойнамайды: {reason}.',
};

export default kkTranslations;
