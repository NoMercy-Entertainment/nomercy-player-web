// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Arabic core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ar',
 *   translations: {
 *     ...defaultTranslations,
 *     ar: arTranslations,
 *   },
 * });
 */
export const arTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'لا توجد اتصالات إنترنت.',
  'core.network.timeout': 'يستغرق الخادم وقتًا طويلًا للرد.',
  'core.network.serverError': 'يواجه الخادم مشاكل. حاول مرة أخرى بعد قليل.',
  'core.network.notFound': 'لم يتم العثور على هذا المحتوى.',
  'core.network.rateLimited': 'عدد الطلبات كثير جداً. يرجى تقليل السرعة.',

  // Auth
  'core.auth.unauthenticated': 'عليك تسجيل الدخول من جديد.',
  'core.auth.forbidden': 'حسابك ليس لديه إمكانية الوصول إلى هذا المحتوى.',
  'core.auth.refreshFailed': 'تعذّر تحديث جلستك. يرجى تسجيل الدخول مرة أخرى.',

  // Browser policy
  'core.policy.autoplayBlocked': 'انقر أي مكان لبدء التشغيل.',
  'core.policy.userGestureRequired': 'انقر لتفعيل الصوت.',
  'core.policy.pipDenied': 'الصورة ضمن صورة غير مسموحة في هذا السياق.',
  'core.policy.fullscreenDenied': 'ملء الشاشة غير مسموح به في هذا السياق.',
  'core.policy.wakeLockDenied': 'قد تنخفض إضاءة الشاشة أثناء التشغيل.',

  // Media
  'core.media.unsupported': 'لا يستطيع هذا الجهاز تشغيل هذا التنسيق.',

  'core.player.problem': 'توجد مشكلة في المشغّل.',
  'core.subtitles.unavailable': 'الترجمة غير متاحة.',
  'core.cast.stopped': 'توقف البث إلى الجهاز الآخر.',
  'core.cast.unavailable': 'البث إلى جهاز آخر غير متاح.',
  'core.cast.requestFailed': 'لا يمكن لجهاز البث إكمال هذا الطلب.',
  'core.lyrics.unavailable': 'كلمات الأغنية غير متاحة.',
  'core.policy.outputPickUnavailable': 'لا يمكن تغيير مخرج الصوت على هذا الجهاز.',
  'core.policy.audioOutputBlocked': 'تم حظر تغيير مخرج الصوت.',
  'core.policy.audioOutputPermissionDenied': 'رُفض الإذن باستخدام مخرج الصوت هذا.',
  'core.policy.audioOutputGone': 'لم يعد مخرج الصوت هذا متاحًا.',
  'core.policy.audioOutputFailed': 'تعذّر تغيير مخرج الصوت.',
  'core.policy.audioOutputTimeout': 'لم يستجب مخرج الصوت في الوقت المحدد.',
  'core.media.video': 'لا يشغّل هذا الجهاز هذا الفيديو.',
  'core.media.screen': 'لا تستطيع هذه الشاشة عرض هذا الفيديو.',
  'core.media.sound': 'لا يشغّل هذا الجهاز هذا الصوت.',
  'core.media.output': 'مخرج الصوت لديك لا يقبل هذا الصوت.',
  'core.media.decodeFailed': 'فشل التشغيل — جاري التبديل إلى المصدر التالي المتاح.',
  'core.media.allDecodeFailed': 'لا يمكن تشغيل هذا هنا.',

  // DRM
  'core.drm.outputProtection': 'شاشتك لا تفي بمتطلبات الحماية لهذا المحتوى.',
  'core.drm.licenseFailed': 'تعذّر الحصول على رخصة لهذا المحتوى.',
  'core.drm.keySystemUnsupported': 'لا يستطيع هذا الجهاز تشغيل الملفات المحمية.',

  // State / dev
  'core.state.queueEmpty': 'لا شيء في قائمة الانتظار.',
  'core.state.notReady': 'مشغل الوسائط ليس جاهزاً بعد.',

  // A11y announcements
  'core.a11y.playing': 'جاري تشغيل {title}',
  'core.a11y.paused': 'متوقف مؤقتاً',
  'core.a11y.stopped': 'متوقف',
  'core.a11y.seeking': 'جاري البحث إلى {time}',
  'core.a11y.trackChange': 'جاري تشغيل {title} الآن',
  'core.a11y.error': 'حدث خطأ أثناء التشغيل',
  'core.a11y.muted': 'مكتوم',
  'core.a11y.unmuted': 'غير مكتوم',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'تم إيقاف التشغيل مؤقتاً — علامة تبويب أخرى تشغل الآن.',
  'plugin.media-session.unsupported': 'عناصر تحكم الوسائط بنظام التشغيل غير متاحة في هذا المتصفح.',

  // أسباب: الجهاز والشاشة
  'core.reason.video_codec_missing': 'لا يستطيع هذا الجهاز تشغيل فيديو {codec}.',
  'core.reason.sound_codec_missing': 'لا يستطيع هذا الجهاز تشغيل صوت {codec}.',
  'core.reason.container_unsupported': 'لا يفتح هذا المشغّل ملفات {source}.',
  'core.reason.video_profile_unsupported': 'لا يشغّل هذا الجهاز هذا النوع من {codec}.',
  'core.reason.video_chroma_unsupported': 'لا يعرض هذا الجهاز تفاصيل الألوان بصيغة {source}.',
  'core.reason.video_bit_depth_unsupported': 'عمق البت في الفيديو {source} بت. يشغّل هذا الجهاز حتى {device} بت.',
  'core.reason.video_hdr_format_unsupported': 'لا يشغّل هذا الجهاز نسخة HDR {source}.',
  'core.reason.video_size_unsupported': 'الصورة أكبر من أن يشغّلها هذا الجهاز.',
  'core.reason.video_frame_rate_unsupported': 'للفيديو {source} إطار في الثانية. يشغّل هذا الجهاز حتى {device}.',
  'core.reason.video_level_unsupported': 'الفيديو أثقل مما يتحمله هذا الجهاز.',
  'core.reason.video_bitrate_unsupported': 'يحمل الفيديو بيانات أكثر مما يستطيع هذا الجهاز قراءته.',
  'core.reason.video_interlaced_unsupported': 'لا يشغّل هذا الجهاز الفيديو المتشابك (Interlaced).',
  'core.reason.screen_no_hdr': 'هذه الشاشة لا تعرض HDR.',
  'core.reason.screen_hdr_format_unsupported': 'لا تعرض هذه الشاشة {source}.',
  'core.reason.sound_version_unsupported': 'لا يشغّل هذا الجهاز هذه النسخة من صوت {codec}.',
  'core.reason.sound_channels_unsupported': 'للصوت {source} قنوات. يشغّل هذا الجهاز حتى {device}.',
  'core.reason.sound_sample_rate_unsupported': 'لا يشغّل هذا الجهاز صوتاً بتردد {source} هرتز.',
  'core.reason.sound_bit_depth_unsupported': 'لا يشغّل هذا الجهاز صوتاً بعمق {source} بت.',
  'core.reason.output_passthrough_unsupported': 'مكبّر الصوت أو جهاز الاستقبال لديك لا يقبل صوت {source}.',
  'core.reason.output_channels_unsupported': 'مخرج الصوت لديك يقبل حتى {device} قنوات.',
  'core.reason.output_sample_rate_unsupported': 'مخرج الصوت لديك لا يقبل {source} هرتز.',
  'core.reason.video_property_unsupported': 'لا يشغّل هذا الجهاز هذا الفيديو ({property}).',
  'core.reason.screen_property_unsupported': 'لا تستطيع هذه الشاشة عرض هذا الفيديو ({property}).',
  'core.reason.sound_property_unsupported': 'لا يشغّل هذا الجهاز هذا الصوت ({property}).',
  'core.reason.output_property_unsupported': 'مخرج الصوت لديك لا يقبل هذا الصوت ({property}).',
  'core.reason.container_codec_pair_unsupported': 'لا يشغّل هذا المشغّل {codec} في هذا النوع من الملفات.',
  'core.reason.video_combination_unsupported': 'هذا الحجم مع معدل الإطارات معاً أكثر مما يتحمله هذا الجهاز.',
  'core.reason.sound_combination_unsupported': 'لا يشغّل هذا الجهاز هذا الصوت بهذه الصيغة.',

  // أسباب: مقاس على هذا الجهاز
  'core.reason.measured_decode_error': 'توقفت هذه النسخة على هذا الجهاز.',
  'core.reason.measured_black_picture': 'لم تعرض هذه النسخة صورة على هذا الجهاز.',
  'core.reason.measured_no_sound': 'لم تعطِ هذه النسخة صوتاً على هذا الجهاز.',

  // أسباب: الآن
  'core.reason.device_hot': 'الجهاز ساخن أكثر من اللازم لهذه الجودة.',
  'core.reason.device_busy': 'الجهاز مشغول أكثر من اللازم لهذه الجودة.',
  'core.reason.power_saving': 'وضع توفير الطاقة مفعّل.',
  'core.reason.low_memory': 'ذاكرة الجهاز منخفضة.',
  'core.reason.decoders_in_use': 'يستخدم تطبيق آخر تشغيل الفيديو.',
  'core.reason.screen_hdcp_missing': 'لا يسمح الكابل أو الشاشة بتشغيل الفيديو المحمي.',
  'core.reason.turned_off_by_user': 'هذا الخيار معطّل في الإعدادات.',
  'core.reason.output_in_use': 'يستخدم تطبيق آخر مخرج الصوت.',
  'core.reason.line_too_slow': 'اتصالك بطيء جداً لهذه النسخة.',

  // أسباب: ما يمكن تشغيله
  'core.reason.system_says_smooth': 'يعمل بسلاسة.',
  'core.reason.system_says_yes': 'يمكن فتحه.',
  'core.reason.system_says_rough': 'يعمل، لكنه قد يتقطّع.',
  'core.reason.no_decoder_chip': 'يعمل بدون شريحة فيديو، لذلك قد يتقطّع.',
  'core.reason.measured_smooth': 'عمل جيداً على هذا الجهاز من قبل.',
  'core.reason.measured_dropped_frames': 'تقطّع على هذا الجهاز من قبل.',
  'core.reason.screen_shows_range': 'تعرضه الشاشة كما هو.',
  'core.reason.screen_shows_base_range': 'تعرض الشاشة فيديو HDR هذا دون البيانات الإضافية.',
  'core.reason.screen_range_mapped': 'يُعرض HDR كلون عادي.',
  'core.reason.output_plays': 'الصوت يعمل.',
  'core.reason.output_passthrough': 'يصل الصوت إلى جهاز الاستقبال دون تغيير.',
  'core.reason.output_bit_perfect': 'لا يتغيّر الصوت أبداً.',
  'core.reason.output_resampled': 'يتم تحويل الصوت إلى معدل عينة مختلف.',
  'core.reason.output_downmixed': 'يُشغَّل الصوت المحيطي بعدد أقل من القنوات.',
  'core.reason.line_fits': 'اتصالك سريع بما يكفي.',

  // أسباب: غير معروف
  'core.reason.system_no_answer': 'لم يرد الجهاز. نجرّبه.',
  'core.reason.system_unreliable': 'لا يمكن الوثوق برد الجهاز. نجرّبه.',
  'core.reason.source_value_missing': 'معلومة عن هذا الملف مفقودة. نجرّبه.',
  'core.reason.line_not_measured': 'لم يتم قياس الاتصال بعد.',

  // أسباب: الخادم والملف
  'core.reason.network_unreachable': 'لا يمكن الوصول إلى الخادم.',
  'core.reason.source_missing': 'هذا الملف غير موجود على الخادم الآن.',
  'core.reason.source_corrupt': 'هذا الملف تالف.',
  'core.reason.source_protected': 'هذا الملف محمي من النسخ.',
  'core.reason.access_denied': 'ليس لديك صلاحية الوصول إلى هذا.',
  'core.reason.server_error': 'توجد مشكلة في الخادم.',
  'core.reason.server_busy': 'الخادم مشغول مع مشاهدين آخرين.',
  'core.reason.server_cannot_make': 'لا يستطيع هذا الخادم إنشاء نسخة أخرى.',
  'core.reason.offer_stale': 'تغيّر الملف.',
  'core.reason.stopped_by_user': 'تم الإيقاف.',
  'core.reason.engine_failed': 'يتعذر بدء المشغّل.',
  'core.reason.unexplained_error': 'لا يمكن تشغيل هذا هنا.',
  'core.reason.nothing_left': 'لا توجد نسخة من هذا تعمل هنا: {reason}.',
};

export default arTranslations;
