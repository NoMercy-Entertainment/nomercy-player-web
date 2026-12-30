// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Mongolian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'mn',
 *   translations: {
 *     ...defaultTranslations,
 *     mn: mnTranslations,
 *   },
 * });
 */
export const mnTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Интернет холболт байхгүй.',
  'core.network.timeout': 'Сервер хэт удаан хариулж байна.',
  'core.network.serverError': 'Сервер асуудалтай байна. Хэл хугацаанд дахин оролдоно уу.',
  'core.network.notFound': 'Энэ контент олдсонгүй.',
  'core.network.rateLimited': 'Хэт олон хүсэлт. Сайн сайхан удаашруул.',

  // Auth
  'core.auth.unauthenticated': 'Дахин нэвтэрнэ үү.',
  'core.auth.forbidden': 'Таны дансанд энэ контентт хандах хүсэлт байхгүй.',
  'core.auth.refreshFailed': 'Таны сеансеа шинэчлэх боломжгүй байна. Дахин нэвтрэн орно уу.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Тоглуулалтыг эхлүүлэхийн тулд хаа нэгтээ цохино эсвэл дарна уу.',
  'core.policy.userGestureRequired': 'Дуусыг идэвхжүүлэхийн тулд цохино.',
  'core.policy.pipDenied': 'Энэ контекстт зураг-дотор-зураг зөвшөөрөгдөхгүй.',
  'core.policy.fullscreenDenied': 'Энэ контекстт бүтэн дэлгэц зөвшөөрөгдөхгүй.',
  'core.policy.wakeLockDenied': 'Тоглуулалтын үеэр дэлгэц идэвхгүй болох магадлалтай.',

  // Media
  'core.media.unsupported': 'Энэ төхөөрөмж энэ форматыг тоглуулж чадахгүй.',

  'core.player.problem': 'Тоглуулагчид асуудал байна.',
  'core.subtitles.unavailable': 'Хадмал орчуулга алга.',
  'core.cast.stopped': 'Дамжуулалт зогссон.',
  'core.cast.unavailable': 'Өөр төхөөрөмж рүү дамжуулах боломжгүй.',
  'core.cast.requestFailed': 'Хүлээн авах төхөөрөмж энэ хүсэлтийг гүйцэтгэж чадахгүй.',
  'core.lyrics.unavailable': 'Дууны үг олдохгүй байна.',
  'core.policy.outputPickUnavailable': 'Энэ төхөөрөмж дээр дууны гаралтыг өөрчлөх боломжгүй.',
  'core.policy.audioOutputBlocked': 'Дууны гаралтыг өөрчлөхийг хориглосон.',
  'core.policy.audioOutputPermissionDenied': 'Энэ дууны гаралтыг ашиглах зөвшөөрөл олгосонгүй.',
  'core.policy.audioOutputGone': 'Энэ дууны гаралтыг ашиглах боломжгүй болсон.',
  'core.policy.audioOutputFailed': 'Дууны гаралтыг өөрчилж чадсангүй.',
  'core.policy.audioOutputTimeout': 'Дууны гаралт хугацаандаа хариу өгсөнгүй.',
  'core.media.video': 'Энэ төхөөрөмж энэ видеог тоглуулахгүй.',
  'core.media.screen': 'Энэ дэлгэц энэ видеог харуулж чадахгүй.',
  'core.media.sound': 'Энэ төхөөрөмж энэ аудиог тоглуулахгүй.',
  'core.media.output': 'Таны аудио гаралт энэ аудиог хүлээж авахгүй.',
  'core.media.decodeFailed': 'Тоглуулалт амжилтгүй болсон — дараагийн боломжит эх сурвалж руу шилжүүлж байна.',
  'core.media.allDecodeFailed': 'Үүнийг энд тоглуулах боломжгүй.',

  // DRM
  'core.drm.outputProtection': 'Таны дэлгэц энэ контентт хамгаалалтын шаардлага хангаж байхгүй.',
  'core.drm.licenseFailed': 'Энэ контентт лицензи авах боломжгүй байсан.',
  'core.drm.keySystemUnsupported': 'Энэ төхөөрөмж хамгаалагдсан файлуудыг тоглуулж чадахгүй.',

  // State / dev
  'core.state.queueEmpty': 'Дараалалд юу ч байхгүй.',
  'core.state.notReady': 'Плеер өмнөх боловч бэлэн биш.',

  // A11y announcements
  'core.a11y.playing': '{title} тоглуулж байна',
  'core.a11y.paused': 'Түр停止',
  'core.a11y.stopped': 'Зогсоосон',
  'core.a11y.seeking': '{time} руу хайж байна',
  'core.a11y.trackChange': 'Одоо {title} тоглуулж байна',
  'core.a11y.error': 'Тоглуулалтын үеэр алдаа гарсан',
  'core.a11y.muted': 'Чимээгүй',
  'core.a11y.unmuted': 'Дуу асаалттай',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Тоглуулалт түр зөгсөгдсөн — өөр таб одоо тоглуулж байна.',
  'plugin.media-session.unsupported': 'ОС мултимедиа хянагч энэ браузер дээр боломжтой биш.',

  'core.reason.video_codec_missing': 'Энэ төхөөрөмж {codec} видео тоглуулах боломжгүй.',
  'core.reason.sound_codec_missing': 'Энэ төхөөрөмж {codec} аудио тоглуулах боломжгүй.',
  'core.reason.container_unsupported': 'Энэ тоглуулагч {source} файлыг нээж чадахгүй.',
  'core.reason.video_profile_unsupported': 'Энэ төхөөрөмж энэ төрлийн {codec}-ийг тоглуулахгүй.',
  'core.reason.video_chroma_unsupported': 'Энэ төхөөрөмж {source} өнгийн дэлгэрэнгүйг харуулахгүй.',
  'core.reason.video_bit_depth_unsupported': 'Видео {source}-бит байна. Энэ төхөөрөмж {device}-бит хүртэл тоглуулна.',
  'core.reason.video_hdr_format_unsupported': 'Энэ төхөөрөмж HDR хувилбар {source}-ийг тоглуулахгүй.',
  'core.reason.video_size_unsupported': 'Дүрс энэ төхөөрөмжид хэт том байна.',
  'core.reason.video_frame_rate_unsupported': 'Видеонд секундэд {source} фрэйм байна. Энэ төхөөрөмж {device} хүртэл тоглуулна.',
  'core.reason.video_level_unsupported': 'Видео энэ төхөөрөмжид хэт хүнд байна.',
  'core.reason.video_bitrate_unsupported': 'Видеонд энэ төхөөрөмжийн унших чадвараас их өгөгдөл байна.',
  'core.reason.video_interlaced_unsupported': 'Энэ төхөөрөмж interlaced видеог тоглуулахгүй.',
  'core.reason.screen_no_hdr': 'Энэ дэлгэц HDR харуулахгүй.',
  'core.reason.screen_hdr_format_unsupported': 'Энэ дэлгэц {source}-г харуулахгүй.',
  'core.reason.sound_version_unsupported': 'Энэ төхөөрөмж энэ хувилбарын {codec} аудиог тоглуулахгүй.',
  'core.reason.sound_channels_unsupported': 'Аудио {source} сувагтай байна. Энэ төхөөрөмж {device} суваг хүртэл тоглуулна.',
  'core.reason.sound_sample_rate_unsupported': 'Энэ төхөөрөмж {source} Hz аудиог тоглуулахгүй.',
  'core.reason.sound_bit_depth_unsupported': 'Энэ төхөөрөмж {source}-бит аудиог тоглуулахгүй.',
  'core.reason.output_passthrough_unsupported': 'Таны чанга яригч эсвэл ресивер {source} аудиог хүлээж авахгүй.',
  'core.reason.output_channels_unsupported': 'Таны аудио гаралт {device} суваг хүртэл хүлээж авна.',
  'core.reason.output_sample_rate_unsupported': 'Таны аудио гаралт {source} Hz хүлээж авахгүй.',
  'core.reason.video_property_unsupported': 'Энэ төхөөрөмж энэ видеог тоглуулахгүй ({property}).',
  'core.reason.screen_property_unsupported': 'Энэ дэлгэц энэ видеог харуулж чадахгүй ({property}).',
  'core.reason.sound_property_unsupported': 'Энэ төхөөрөмж энэ аудиог тоглуулахгүй ({property}).',
  'core.reason.output_property_unsupported': 'Таны аудио гаралт энэ аудиог хүлээж авахгүй ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Энэ тоглуулагч энэ төрлийн файлд {codec}-ийг тоглуулахгүй.',
  'core.reason.video_combination_unsupported': 'Энэ хэмжээ ба кадрын хурд хамт энэ төхөөрөмжид хэт их байна.',
  'core.reason.sound_combination_unsupported': 'Энэ төхөөрөмж энэ аудиог энэ хэлбэрээр тоглуулахгүй.',
  'core.reason.measured_decode_error': 'Энэ хувилбар энэ төхөөрөмж дээр зогссон.',
  'core.reason.measured_black_picture': 'Энэ хувилбар энэ төхөөрөмж дээр дүрс харуулаагүй.',
  'core.reason.measured_no_sound': 'Энэ хувилбар энэ төхөөрөмж дээр дуу гаргаагүй.',
  'core.reason.device_hot': 'Энэ чанарт төхөөрөмж хэт халсан байна.',
  'core.reason.device_busy': 'Энэ чанарт төхөөрөмж хэт завгүй байна.',
  'core.reason.power_saving': 'Эрчим хүч хэмнэх горим асаалттай байна.',
  'core.reason.low_memory': 'Төхөөрөмжид санах ой бага байна.',
  'core.reason.decoders_in_use': 'Өөр апп видео тоглуулж байна.',
  'core.reason.screen_hdcp_missing': 'Кабель эсвэл дэлгэц хамгаалагдсан видеог зөвшөөрөхгүй байна.',
  'core.reason.turned_off_by_user': 'Энэ тохиргоонд идэвхгүй байна.',
  'core.reason.output_in_use': 'Өөр апп аудио гаралтыг ашиглаж байна.',
  'core.reason.line_too_slow': 'Таны холболт энэ хувилбарт хэт удаан байна.',
  'core.reason.system_says_smooth': 'Сайн тоглуулж байна.',
  'core.reason.system_says_yes': 'Нээж болно.',
  'core.reason.system_says_rough': 'Тоглуулж байна, гэхдээ гацаж магадгүй.',
  'core.reason.no_decoder_chip': 'Видео чипгүйгээр тоглуулж байна, тиймээс гацаж магадгүй.',
  'core.reason.measured_smooth': 'Өмнө нь энэ төхөөрөмж дээр сайн тоглуулсан.',
  'core.reason.measured_dropped_frames': 'Өмнө нь энэ төхөөрөмж дээр гацаж байсан.',
  'core.reason.screen_shows_range': 'Дэлгэц үүнийг байгаагаар нь харуулна.',
  'core.reason.screen_shows_base_range': 'Дэлгэц энэ HDR видеог нэмэлт өгөгдөлгүйгээр харуулна.',
  'core.reason.screen_range_mapped': 'HDR энгийн өнгө мэт харагдана.',
  'core.reason.output_plays': 'Аудио тоглож байна.',
  'core.reason.output_passthrough': 'Аудио өөрчлөгдөхгүйгээр таны ресивер рүү очно.',
  'core.reason.output_bit_perfect': 'Аудио огт өөрчлөгдөхгүй.',
  'core.reason.output_resampled': 'Аудио өөр дээж хурд руу хөрвүүлэгдэнэ.',
  'core.reason.output_downmixed': 'Сюраунд цөөн сувгаар тоглуулна.',
  'core.reason.line_fits': 'Таны холболт хангалттай хурдан байна.',
  'core.reason.system_no_answer': 'Төхөөрөмж хариулсангүй. Бид дахин оролдоно.',
  'core.reason.system_unreliable': 'Төхөөрөмжийн хариултад итгэх боломжгүй. Бид дахин оролдоно.',
  'core.reason.source_value_missing': 'Энэ файлын талаарх нэг мэдээлэл дутуу байна. Бид дахин оролдоно.',
  'core.reason.line_not_measured': 'Холболтыг хараахан хэмжээгүй байна.',
  'core.reason.network_unreachable': 'Сервэрт хүрч чадахгүй байна.',
  'core.reason.source_missing': 'Энэ файл одоогоор сервэрт алга байна.',
  'core.reason.source_corrupt': 'Энэ файл эвдэрсэн байна.',
  'core.reason.source_protected': 'Энэ файлыг хуулахаас хамгаалсан байна.',
  'core.reason.access_denied': 'Танд үүнд хандах эрх байхгүй.',
  'core.reason.server_error': 'Серверт асуудал байна.',
  'core.reason.server_busy': 'Сервэр бусад үзэгчидтэй завгүй байна.',
  'core.reason.server_cannot_make': 'Энэ сервэр өөр хувилбар үүсгэж чадахгүй.',
  'core.reason.offer_stale': 'Файл өөрчлөгдсөн байна.',
  'core.reason.stopped_by_user': 'Зогсоосон.',
  'core.reason.engine_failed': 'Тоглуулагч асахгүй байна.',
  'core.reason.unexplained_error': 'Үүнийг энд тоглуулах боломжгүй.',
  'core.reason.nothing_left': 'Энэ контентын ямар ч хувилбар энд тоглохгүй байна: {reason}.',
};

export default mnTranslations;
