// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Uzbek core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'uz',
 *   translations: {
 *     ...defaultTranslations,
 *     uz: uzTranslations,
 *   },
 * });
 */
export const uzTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Internet ulanishi yo\'q.',
  'core.network.timeout': 'Server juda sekin javob bermoqda.',
  'core.network.serverError': 'Serverde muammolar bor. Bir munuta ichida qaytadan urinib ko\'ring.',
  'core.network.notFound': 'Bu kontent topilmadi.',
  'core.network.rateLimited': 'Juda ko\'p so\'rovlar. Iltimos, sekinlashtiring.',

  // Auth
  'core.auth.unauthenticated': 'Qayta kiring.',
  'core.auth.forbidden': 'Sizning akkauntda bu kontentga kirish yo\'q.',
  'core.auth.refreshFailed': 'Seansni yangilash mumkin bo\'lmadi. Qaytadan kiriting.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Ijroani boshlash uchun istalgan joyni toqun yoki bosing.',
  'core.policy.userGestureRequired': 'Audiodni yoqish uchun toqun.',
  'core.policy.pipDenied': 'Rasm rasmda bu kontekstda ruxsat berilmagan.',
  'core.policy.fullscreenDenied': 'To\'liq ekran bu kontekstda ruxsat berilmagan.',
  'core.policy.wakeLockDenied': 'Ijro vaqtida ekran qorong\'i bo\'lishi mumkin.',

  // Media
  'core.media.unsupported': 'Bu qurilma bu formatni qo\'llab-quvvatlamaydi.',

  'core.player.problem': 'Pleyerda muammo bor.',
  'core.subtitles.unavailable': 'Subtitrlar mavjud emas.',
  'core.cast.stopped': 'Uzatish to\'xtadi.',
  'core.cast.unavailable': 'Boshqa qurilmaga uzatib bo\'lmaydi.',
  'core.cast.requestFailed': 'Qabul qiluvchi qurilma bu so\'rovni bajara olmaydi.',
  'core.lyrics.unavailable': 'Qo\'shiq matni mavjud emas.',
  'core.policy.outputPickUnavailable': 'Bu qurilmada ovoz chiqishini o\'zgartirib bo\'lmaydi.',
  'core.policy.audioOutputBlocked': 'Ovoz chiqishini almashtirish bloklandi.',
  'core.policy.audioOutputPermissionDenied': 'Bu ovoz chiqishidan foydalanishga ruxsat berilmadi.',
  'core.policy.audioOutputGone': 'Bu ovoz chiqishi endi mavjud emas.',
  'core.policy.audioOutputFailed': 'Ovoz chiqishini almashtirib bo‘lmadi.',
  'core.policy.audioOutputTimeout': 'Ovoz chiqishi vaqtida javob bermadi.',
  'core.media.video': 'Bu qurilma bu videoni ijro etmaydi.',
  'core.media.screen': 'Bu ekran bu videoni ko\'rsata olmaydi.',
  'core.media.sound': 'Bu qurilma bu audioni ijro etmaydi.',
  'core.media.output': 'Sizning audio chiqishingiz bu audioni qabul qilmaydi.',
  'core.media.decodeFailed': 'Ijro muvaffaqiyatsiz - keyingi mavjud manba sifatida o\'tish.',
  'core.media.allDecodeFailed': 'Buni bu yerda ijro etib bo\'lmaydi.',

  // DRM
  'core.drm.outputProtection': 'Sizning displeyi bu kontent uchun himoya talablarini qondirmaydi.',
  'core.drm.licenseFailed': 'Bu kontent uchun litsenziya olmali bo\'lmadi.',
  'core.drm.keySystemUnsupported': 'Bu qurilma himoyalangan fayllarni ijro eta olmaydi.',

  // State / dev
  'core.state.queueEmpty': 'Navbatda hech nima yo\'q.',
  'core.state.notReady': 'Plejyer hali tayyar emas.',

  // A11y announcements
  'core.a11y.playing': '{title} ijro etilyapti',
  'core.a11y.paused': 'To\'xtatildi',
  'core.a11y.stopped': 'Bekor qilindi',
  'core.a11y.seeking': '{time}ni qidirish',
  'core.a11y.trackChange': 'Endi {title} ijro etilyapti',
  'core.a11y.error': 'Ijro vaqtida xato yuz berdi',
  'core.a11y.muted': 'Sumsiz',
  'core.a11y.unmuted': 'Ovoz yoqilgan',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Ijro to\'xtatildi - boshqa varaq hozir ijro etilyapti.',
  'plugin.media-session.unsupported': 'Operatsion tizim media boshqaruvi bu brauzerda mavjud emas.',
  // Sabablar: qurilma va ekran
  'core.reason.video_codec_missing': 'Bu qurilma {codec} videoni ijro eta olmaydi.',
  'core.reason.sound_codec_missing': 'Bu qurilma {codec} audioni ijro eta olmaydi.',
  'core.reason.container_unsupported': 'Bu pleyer {source} fayllarni ochmaydi.',
  'core.reason.video_profile_unsupported': 'Bu qurilma bu turdagi {codec} ni ijro etmaydi.',
  'core.reason.video_chroma_unsupported': 'Bu qurilma {source} rang tafsilotini ko\'rsatmaydi.',
  'core.reason.video_bit_depth_unsupported': 'Video {source}-bit. Bu qurilma {device}-bitgacha ijro etadi.',
  'core.reason.video_hdr_format_unsupported': 'Bu qurilma HDR {source} versiyasini ijro etmaydi.',
  'core.reason.video_size_unsupported': 'Tasvir bu qurilma uchun juda katta.',
  'core.reason.video_frame_rate_unsupported': 'Videoda soniyasiga {source} kadr bor. Bu qurilma {device}gacha ijro etadi.',
  'core.reason.video_level_unsupported': 'Video bu qurilma uchun juda og\'ir.',
  'core.reason.video_bitrate_unsupported': 'Videoda bu qurilma o\'qiy oladiganidan ko\'p ma\'lumot bor.',
  'core.reason.video_interlaced_unsupported': 'Bu qurilma interlaced (qatorli) videoni ijro etmaydi.',
  'core.reason.screen_no_hdr': 'Bu ekran HDR ni ko\'rsatmaydi.',
  'core.reason.screen_hdr_format_unsupported': 'Bu ekran {source} ni ko\'rsatmaydi.',
  'core.reason.sound_version_unsupported': 'Bu qurilma {codec} audioning bu versiyasini ijro etmaydi.',
  'core.reason.sound_channels_unsupported': 'Audioda {source} kanal bor. Bu qurilma {device}gacha ijro etadi.',
  'core.reason.sound_sample_rate_unsupported': 'Bu qurilma {source} Hz audioni ijro etmaydi.',
  'core.reason.sound_bit_depth_unsupported': 'Bu qurilma {source}-bit audioni ijro etmaydi.',
  'core.reason.output_passthrough_unsupported': 'Sizning dinamik yoki resiveringiz {source} audioni qabul qilmaydi.',
  'core.reason.output_channels_unsupported': 'Sizning audio chiqishingiz {device} kanalgacha qabul qiladi.',
  'core.reason.output_sample_rate_unsupported': 'Sizning audio chiqishingiz {source} Hz ni qabul qilmaydi.',
  'core.reason.video_property_unsupported': 'Bu qurilma bu videoni ijro etmaydi ({property}).',
  'core.reason.screen_property_unsupported': 'Bu ekran bu videoni ko\'rsata olmaydi ({property}).',
  'core.reason.sound_property_unsupported': 'Bu qurilma bu audioni ijro etmaydi ({property}).',
  'core.reason.output_property_unsupported': 'Sizning audio chiqishingiz bu audioni qabul qilmaydi ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Bu pleyer bu turdagi faylda {codec} ni ijro etmaydi.',
  'core.reason.video_combination_unsupported': 'Bu o\'lcham va kadr tezligi birgalikda bu qurilma uchun juda ko\'p.',
  'core.reason.sound_combination_unsupported': 'Bu qurilma bu audioni bu shaklda ijro etmaydi.',

  // Sabablar: shu qurilmada o'lchangan
  'core.reason.measured_decode_error': 'Bu versiya shu qurilmada to\'xtadi.',
  'core.reason.measured_black_picture': 'Bu versiya shu qurilmada tasvir ko\'rsatmadi.',
  'core.reason.measured_no_sound': 'Bu versiya shu qurilmada ovoz bermadi.',

  // Sabablar: hozir
  'core.reason.device_hot': 'Qurilma bu sifat uchun juda issiq.',
  'core.reason.device_busy': 'Qurilma bu sifat uchun juda band.',
  'core.reason.power_saving': 'Quvvat tejash yoqilgan.',
  'core.reason.low_memory': 'Qurilmada xotira kam.',
  'core.reason.decoders_in_use': 'Boshqa ilova video ijro etmoqda.',
  'core.reason.screen_hdcp_missing': 'Kabel yoki ekran himoyalangan videoga ruxsat bermaydi.',
  'core.reason.turned_off_by_user': 'Bu sozlamalarda o\'chirilgan.',
  'core.reason.output_in_use': 'Boshqa ilova audio chiqishdan foydalanmoqda.',
  'core.reason.line_too_slow': 'Ulanishingiz bu versiya uchun juda sekin.',

  // Sabablar: hozir ishlaydi
  'core.reason.system_says_smooth': 'Yaxshi ijro etiladi.',
  'core.reason.system_says_yes': 'Ochish mumkin.',
  'core.reason.system_says_rough': 'Ijro etiladi, lekin uzilishi mumkin.',
  'core.reason.no_decoder_chip': 'Video chipisiz ijro etiladi, shuning uchun uzilishi mumkin.',
  'core.reason.measured_smooth': 'Bu qurilmada avval yaxshi ijro etilgan.',
  'core.reason.measured_dropped_frames': 'Bu qurilmada avval uzilib ijro etilgan.',
  'core.reason.screen_shows_range': 'Ekran uni qanday bo\'lsa shunday ko\'rsatadi.',
  'core.reason.screen_shows_base_range': 'Ekran bu HDR videoni qo\'shimcha ma\'lumotlarsiz ko\'rsatadi.',
  'core.reason.screen_range_mapped': 'HDR oddiy rang sifatida ko\'rsatiladi.',
  'core.reason.output_plays': 'Audio ijro etiladi.',
  'core.reason.output_passthrough': 'Audio o\'zgartirilmasdan resiveringizga boradi.',
  'core.reason.output_bit_perfect': 'Audio umuman o\'zgartirilmaydi.',
  'core.reason.output_resampled': 'Audio boshqa namuna chastotasiga o\'zgartiriladi.',
  'core.reason.output_downmixed': 'Surround audio kamroq kanal bilan ijro etiladi.',
  'core.reason.line_fits': 'Ulanishingiz yetarlicha tez.',

  // Sabablar: noma'lum
  'core.reason.system_no_answer': 'Qurilma javob bermadi. Biz qayta urinamiz.',
  'core.reason.system_unreliable': 'Qurilma javobiga ishonib bo\'lmaydi. Biz qayta urinamiz.',
  'core.reason.source_value_missing': 'Bu fayl haqidagi ma\'lumotlardan biri yo\'q. Biz qayta urinamiz.',
  'core.reason.line_not_measured': 'Ulanish hali o\'lchanmagan.',

  // Sabablar: server va fayl
  'core.reason.network_unreachable': 'Serverga ulanib bo\'lmaydi.',
  'core.reason.source_missing': 'Bu fayl hozir serverda yo\'q.',
  'core.reason.source_corrupt': 'Bu fayl buzilgan.',
  'core.reason.source_protected': 'Bu fayl nusxalashdan himoyalangan.',
  'core.reason.access_denied': 'Sizda bunga kirish huquqi yo\'q.',
  'core.reason.server_error': 'Serverda muammo bor.',
  'core.reason.server_busy': 'Server boshqa tomoshabinlar bilan band.',
  'core.reason.server_cannot_make': 'Bu server boshqa versiya yarata olmaydi.',
  'core.reason.offer_stale': 'Fayl o\'zgardi.',
  'core.reason.stopped_by_user': 'To\'xtatildi.',
  'core.reason.engine_failed': 'Pleyer ishga tushmayapti.',
  'core.reason.unexplained_error': 'Buni bu yerda ijro etib bo\'lmaydi.',
  'core.reason.nothing_left': 'Buning hech bir versiyasi bu yerda ijro etilmaydi: {reason}.',
};

export default uzTranslations;
