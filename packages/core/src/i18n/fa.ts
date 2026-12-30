// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Persian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'fa',
 *   translations: {
 *     ...defaultTranslations,
 *     fa: faTranslations,
 *   },
 * });
 */
export const faTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'بدون اتصال اینترنتی.',
  'core.network.timeout': 'پاسخ سرور بیش از حد طول می‌کشد.',
  'core.network.serverError': 'سرور دارای مشکل است. لحظه ای بعد دوباره امحاولهکنید.',
  'core.network.notFound': 'آن محتوا پیدا نشد.',
  'core.network.rateLimited': 'درخواست های زیادی. لطفا آهسته تر انجام دهید.',

  // Auth
  'core.auth.unauthenticated': 'دوباره وارد شوید.',
  'core.auth.forbidden': 'حساب شما دسترسی به این محتوا ندارد.',
  'core.auth.refreshFailed': 'نشست شما را نتوانست تازه کنید. دوباره وارد شوید.',

  // Browser policy
  'core.policy.autoplayBlocked': 'برای شروع پخش، هر جایی را لمس یا کلیک کنید.',
  'core.policy.userGestureRequired': 'برای فعال کردن صدا لمس کنید.',
  'core.policy.pipDenied': 'تصویر در تصویر در این زمینه مجاز نیست.',
  'core.policy.fullscreenDenied': 'تمام صفحه در این زمینه مجاز نیست.',
  'core.policy.wakeLockDenied': 'صفحه ممکن است در حین پخش تاریک شود.',

  // Media
  'core.media.unsupported': 'این دستگاه نمی‌تواند این قالب را پخش کند.',

  'core.player.problem': 'پخش‌کننده مشکل دارد.',
  'core.subtitles.unavailable': 'زیرنویس در دسترس نیست.',
  'core.cast.stopped': 'پخش روی دستگاه دیگر متوقف شده است.',
  'core.cast.unavailable': 'پخش روی دستگاه دیگر در دسترس نیست.',
  'core.cast.requestFailed': 'دستگاه گیرنده نمی‌تواند این درخواست را انجام دهد.',
  'core.lyrics.unavailable': 'متن ترانه در دسترس نیست.',
  'core.policy.outputPickUnavailable': 'خروجی صدا روی این دستگاه قابل تغییر نیست.',
  'core.policy.audioOutputBlocked': 'تغییر خروجی صدا مسدود شد.',
  'core.policy.audioOutputPermissionDenied': 'اجازهٔ استفاده از این خروجی صدا داده نشد.',
  'core.policy.audioOutputGone': 'این خروجی صدا دیگر در دسترس نیست.',
  'core.policy.audioOutputFailed': 'تغییر خروجی صدا ممکن نشد.',
  'core.policy.audioOutputTimeout': 'خروجی صدا به‌موقع پاسخ نداد.',
  'core.media.video': 'این دستگاه این ویدیو را پخش نمی‌کند.',
  'core.media.screen': 'این صفحه‌نمایش نمی‌تواند این ویدیو را نشان دهد.',
  'core.media.sound': 'این دستگاه این صدا را پخش نمی‌کند.',
  'core.media.output': 'خروجی صدای شما این صدا را نمی‌پذیرد.',
  'core.media.decodeFailed': 'پخش ناموفق — تغییر به منبع بعدی موجود.',
  'core.media.allDecodeFailed': 'پخش این مورد در اینجا ممکن نیست.',

  // DRM
  'core.drm.outputProtection': 'نمایشگر شما الزامات حفاظت این محتوا را برآورده نمی کند.',
  'core.drm.licenseFailed': 'نتوانست مجوز برای این محتوا دریافت کند.',
  'core.drm.keySystemUnsupported': 'این دستگاه نمی‌تواند فایل‌های محافظت‌شده را پخش کند.',

  // State / dev
  'core.state.queueEmpty': 'چیزی در صف نیست.',
  'core.state.notReady': 'پخش کننده هنوز آماده نیست.',

  // A11y announcements
  'core.a11y.playing': 'پخش {title}',
  'core.a11y.paused': 'درحالتوقف',
  'core.a11y.stopped': 'متوقف شد',
  'core.a11y.seeking': 'در حال جستجو {time}',
  'core.a11y.trackChange': 'اکنون {title} پخش می شود',
  'core.a11y.error': 'خطایی در حین پخش رخ داد',
  'core.a11y.muted': 'بی صدا',
  'core.a11y.unmuted': 'صدا روشن',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'پخش متوقف شد — برگه دیگری اکنون درحال پخش است.',
  'plugin.media-session.unsupported': 'کنترل های رسانه سیستم عامل در این مرورگر موجود نیستند.',

  // دلیل‌ها: دستگاه و صفحه‌نمایش
  'core.reason.video_codec_missing': 'این دستگاه نمی‌تواند ویدیوی {codec} را پخش کند.',
  'core.reason.sound_codec_missing': 'این دستگاه نمی‌تواند صدای {codec} را پخش کند.',
  'core.reason.container_unsupported': 'این پخش‌کننده فایل‌های {source} را باز نمی‌کند.',
  'core.reason.video_profile_unsupported': 'این دستگاه این نوع {codec} را پخش نمی‌کند.',
  'core.reason.video_chroma_unsupported': 'این دستگاه جزئیات رنگ {source} را نشان نمی‌دهد.',
  'core.reason.video_bit_depth_unsupported': 'ویدیو {source}-بیتی است. این دستگاه تا {device}-بیت را پخش می‌کند.',
  'core.reason.video_hdr_format_unsupported': 'این دستگاه نسخه HDR {source} را پخش نمی‌کند.',
  'core.reason.video_size_unsupported': 'تصویر برای این دستگاه خیلی بزرگ است.',
  'core.reason.video_frame_rate_unsupported': 'ویدیو {source} فریم در ثانیه دارد. این دستگاه تا {device} را پخش می‌کند.',
  'core.reason.video_level_unsupported': 'ویدیو برای این دستگاه خیلی سنگین است.',
  'core.reason.video_bitrate_unsupported': 'ویدیو داده بیشتری از آنچه این دستگاه می‌تواند بخواند دارد.',
  'core.reason.video_interlaced_unsupported': 'این دستگاه ویدیوی اینترلیس‌شده را پخش نمی‌کند.',
  'core.reason.screen_no_hdr': 'این صفحه‌نمایش HDR را نشان نمی‌دهد.',
  'core.reason.screen_hdr_format_unsupported': 'این صفحه‌نمایش {source} را نشان نمی‌دهد.',
  'core.reason.sound_version_unsupported': 'این دستگاه این نسخه از صدای {codec} را پخش نمی‌کند.',
  'core.reason.sound_channels_unsupported': 'صدا {source} کانال دارد. این دستگاه تا {device} را پخش می‌کند.',
  'core.reason.sound_sample_rate_unsupported': 'این دستگاه صدای {source} هرتز را پخش نمی‌کند.',
  'core.reason.sound_bit_depth_unsupported': 'این دستگاه صدای {source}-بیتی را پخش نمی‌کند.',
  'core.reason.output_passthrough_unsupported': 'بلندگو یا گیرنده شما صدای {source} را نمی‌پذیرد.',
  'core.reason.output_channels_unsupported': 'خروجی صدای شما تا {device} کانال را می‌پذیرد.',
  'core.reason.output_sample_rate_unsupported': 'خروجی صدای شما {source} هرتز را نمی‌پذیرد.',
  'core.reason.video_property_unsupported': 'این دستگاه این ویدیو را پخش نمی‌کند ({property}).',
  'core.reason.screen_property_unsupported': 'این صفحه‌نمایش نمی‌تواند این ویدیو را نشان دهد ({property}).',
  'core.reason.sound_property_unsupported': 'این دستگاه این صدا را پخش نمی‌کند ({property}).',
  'core.reason.output_property_unsupported': 'خروجی صدای شما این صدا را نمی‌پذیرد ({property}).',
  'core.reason.container_codec_pair_unsupported': 'این پخش‌کننده {codec} را در این نوع فایل پخش نمی‌کند.',
  'core.reason.video_combination_unsupported': 'این اندازه و این نرخ فریم با هم برای این دستگاه زیادی است.',
  'core.reason.sound_combination_unsupported': 'این دستگاه این صدا را در این شکل پخش نمی‌کند.',

  // دلیل‌ها: روی این دستگاه سنجیده شده
  'core.reason.measured_decode_error': 'این نسخه روی این دستگاه متوقف شد.',
  'core.reason.measured_black_picture': 'این نسخه روی این دستگاه تصویری نشان نداد.',
  'core.reason.measured_no_sound': 'این نسخه روی این دستگاه صدایی نداد.',

  // دلیل‌ها: همین حالا
  'core.reason.device_hot': 'دستگاه برای این کیفیت خیلی داغ است.',
  'core.reason.device_busy': 'دستگاه برای این کیفیت خیلی مشغول است.',
  'core.reason.power_saving': 'حالت صرفه‌جویی انرژی روشن است.',
  'core.reason.low_memory': 'حافظهٔ دستگاه کم است.',
  'core.reason.decoders_in_use': 'برنامهٔ دیگری در حال پخش ویدیو است.',
  'core.reason.screen_hdcp_missing': 'کابل یا صفحه‌نمایش ویدیوی محافظت‌شده را مجاز نمی‌کند.',
  'core.reason.turned_off_by_user': 'این گزینه در تنظیمات خاموش است.',
  'core.reason.output_in_use': 'برنامهٔ دیگری از خروجی صدا استفاده می‌کند.',
  'core.reason.line_too_slow': 'اتصال شما برای این نسخه خیلی کند است.',

  // دلیل‌ها: آنچه ممکن است
  'core.reason.system_says_smooth': 'خوب پخش می‌شود.',
  'core.reason.system_says_yes': 'می‌تواند باز شود.',
  'core.reason.system_says_rough': 'پخش می‌شود، اما ممکن است بپرد.',
  'core.reason.no_decoder_chip': 'بدون تراشهٔ ویدیو پخش می‌شود، پس ممکن است بپرد.',
  'core.reason.measured_smooth': 'قبلاً روی این دستگاه خوب پخش شده بود.',
  'core.reason.measured_dropped_frames': 'قبلاً روی این دستگاه می‌پرید.',
  'core.reason.screen_shows_range': 'صفحه‌نمایش آن را همان‌طور که هست نشان می‌دهد.',
  'core.reason.screen_shows_base_range': 'صفحه‌نمایش این ویدیوی HDR را بدون داده‌های اضافی نشان می‌دهد.',
  'core.reason.screen_range_mapped': 'HDR به‌عنوان رنگ عادی نشان داده می‌شود.',
  'core.reason.output_plays': 'صدا پخش می‌شود.',
  'core.reason.output_passthrough': 'صدا بدون تغییر به گیرندهٔ شما می‌رود.',
  'core.reason.output_bit_perfect': 'صدا اصلاً تغییر نمی‌کند.',
  'core.reason.output_resampled': 'صدا به نرخ نمونه‌برداری دیگری تبدیل می‌شود.',
  'core.reason.output_downmixed': 'صدای سراند با کانال‌های کمتری پخش می‌شود.',
  'core.reason.line_fits': 'اتصال شما به اندازهٔ کافی سریع است.',

  // دلیل‌ها: ناشناخته
  'core.reason.system_no_answer': 'دستگاه پاسخی نداد. دوباره امتحان می‌کنیم.',
  'core.reason.system_unreliable': 'پاسخ دستگاه قابل اعتماد نیست. دوباره امتحان می‌کنیم.',
  'core.reason.source_value_missing': 'یک اطلاع دربارهٔ این فایل موجود نیست. دوباره امتحان می‌کنیم.',
  'core.reason.line_not_measured': 'اتصال هنوز سنجیده نشده است.',

  // دلیل‌ها: سرور و فایل
  'core.reason.network_unreachable': 'به سرور دسترسی نیست.',
  'core.reason.source_missing': 'این فایل الان روی سرور نیست.',
  'core.reason.source_corrupt': 'این فایل خراب است.',
  'core.reason.source_protected': 'این فایل در برابر کپی محافظت شده است.',
  'core.reason.access_denied': 'شما به این دسترسی ندارید.',
  'core.reason.server_error': 'سرور مشکل دارد.',
  'core.reason.server_busy': 'سرور با بینندگان دیگر مشغول است.',
  'core.reason.server_cannot_make': 'این سرور نمی‌تواند نسخهٔ دیگری بسازد.',
  'core.reason.offer_stale': 'فایل تغییر کرده است.',
  'core.reason.stopped_by_user': 'متوقف شد.',
  'core.reason.engine_failed': 'پخش‌کننده اجرا نمی‌شود.',
  'core.reason.unexplained_error': 'پخش این مورد در اینجا ممکن نیست.',
  'core.reason.nothing_left': 'هیچ نسخه‌ای از این اینجا پخش نمی‌شود: {reason}.',
};

export default faTranslations;
