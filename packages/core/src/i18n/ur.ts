// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Urdu core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ur',
 *   translations: {
 *     ...defaultTranslations,
 *     ur: urTranslations,
 *   },
 * });
 */
export const urTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'کوئی انٹرنیٹ کنکشن نہیں۔',
  'core.network.timeout': 'سرور جواب دینے میں بہت وقت لے رہا ہے۔',
  'core.network.serverError': 'سرور میں مسائل ہیں۔ لمحہ میں دوبارہ کوشش کریں۔',
  'core.network.notFound': 'وہ مواد نہیں ملا۔',
  'core.network.rateLimited': 'بہت ساری درخواستیں۔ براہ کرم سست ہو جائیں۔',

  // Auth
  'core.auth.unauthenticated': 'دوبارہ سائن ان کریں۔',
  'core.auth.forbidden': 'آپ کے اکاؤنٹ کو اس مواد تک رسائی نہیں ہے۔',
  'core.auth.refreshFailed': 'آپ کے سیشن کو تازہ نہیں کیا جا سکا۔ دوبارہ سائن ان کریں۔',

  // Browser policy
  'core.policy.autoplayBlocked': 'چلانا شروع کرنے کے لیے کہیں بھی ٹیپ یا کلک کریں۔',
  'core.policy.userGestureRequired': 'آڈیو فعال کرنے کے لیے ٹیپ کریں۔',
  'core.policy.pipDenied': 'اس سیاق و سباق میں تصویر میں تصویر کی اجازت نہیں ہے۔',
  'core.policy.fullscreenDenied': 'اس سیاق و سباق میں پوری اسکرین کی اجازت نہیں ہے۔',
  'core.policy.wakeLockDenied': 'چلانے کے دوران اسکرین بند ہو سکتی ہے۔',

  // Media
  'core.media.unsupported': 'یہ ڈیوائس یہ فارمیٹ نہیں چلا سکتی۔',

  'core.player.problem': 'پلیئر میں مسئلہ ہے۔',
  'core.subtitles.unavailable': 'سب ٹائٹلز دستیاب نہیں ہیں۔',
  'core.cast.stopped': 'کاسٹنگ رک گئی ہے۔',
  'core.cast.unavailable': 'کاسٹ کرنا ممکن نہیں ہے۔',
  'core.cast.requestFailed': 'کاسٹ ڈیوائس یہ درخواست مکمل نہیں کر سکتی۔',
  'core.lyrics.unavailable': 'گانے کے بول دستیاب نہیں ہیں۔',
  'core.policy.outputPickUnavailable': 'اس ڈیوائس پر آواز کا آؤٹ پٹ تبدیل نہیں کیا جا سکتا۔',
  'core.policy.audioOutputBlocked': 'آواز کا آؤٹ پٹ تبدیل کرنے سے روک دیا گیا۔',
  'core.policy.audioOutputPermissionDenied': 'اس آواز کے آؤٹ پٹ کو استعمال کرنے کی اجازت نہیں ملی۔',
  'core.policy.audioOutputGone': 'یہ آواز کا آؤٹ پٹ اب دستیاب نہیں ہے۔',
  'core.policy.audioOutputFailed': 'آواز کا آؤٹ پٹ تبدیل نہیں ہو سکا۔',
  'core.policy.audioOutputTimeout': 'آواز کے آؤٹ پٹ نے وقت پر جواب نہیں دیا۔',
  'core.media.video': 'یہ ڈیوائس یہ ویڈیو نہیں چلاتی۔',
  'core.media.screen': 'یہ اسکرین یہ ویڈیو نہیں دکھا سکتی۔',
  'core.media.sound': 'یہ ڈیوائس یہ آڈیو نہیں چلاتی۔',
  'core.media.output': 'آپ کی آڈیو آؤٹ پٹ یہ آڈیو قبول نہیں کرتی۔',
  'core.media.decodeFailed': 'چلانا ناکام - اگلے دستیاب ذریعہ پر سوئچ کر رہے ہیں۔',
  'core.media.allDecodeFailed': 'اسے یہاں نہیں چلایا جا سکتا۔',

  // DRM
  'core.drm.outputProtection': 'آپ کی ڈسپلے اس مواد کے تحفظ کی ضروریات کو پورا نہیں کرتی۔',
  'core.drm.licenseFailed': 'اس مواد کے لیے لائسنس حاصل نہیں کیا جا سکا۔',
  'core.drm.keySystemUnsupported': 'یہ ڈیوائس محفوظ فائلیں نہیں چلا سکتی۔',

  // State / dev
  'core.state.queueEmpty': 'قطار میں کوئی چیز نہیں ہے۔',
  'core.state.notReady': 'پلیئر ابھی تک تیار نہیں ہے۔',

  // A11y announcements
  'core.a11y.playing': '{title} چل رہا ہے',
  'core.a11y.paused': 'موقوف',
  'core.a11y.stopped': 'رک گیا',
  'core.a11y.seeking': '{time} کے لیے تلاش کر رہے ہیں',
  'core.a11y.trackChange': 'اب {title} چل رہا ہے',
  'core.a11y.error': 'چلنے کے دوران ایک خرابی واقع ہوئی',
  'core.a11y.muted': 'خاموش',
  'core.a11y.unmuted': 'آڈیو آن',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'چلانا موقوف کیا گیا - دوسری ٹیب اب چل رہی ہے۔',
  'plugin.media-session.unsupported': 'OS میڈیا کنٹرول اس براؤزر میں دستیاب نہیں ہیں۔',
  // وجوہات: ڈیوائس اور اسکرین
  'core.reason.video_codec_missing': 'یہ ڈیوائس {codec} ویڈیو نہیں چلا سکتی۔',
  'core.reason.sound_codec_missing': 'یہ ڈیوائس {codec} آڈیو نہیں چلا سکتی۔',
  'core.reason.container_unsupported': 'یہ پلیئر {source} فائلیں نہیں کھولتا۔',
  'core.reason.video_profile_unsupported': 'یہ ڈیوائس {codec} کی یہ قسم نہیں چلاتی۔',
  'core.reason.video_chroma_unsupported': 'یہ ڈیوائس {source} رنگوں کی تفصیل نہیں دکھاتی۔',
  'core.reason.video_bit_depth_unsupported': 'ویڈیو {source}-بٹ ہے۔ یہ ڈیوائس {device}-بٹ تک چلاتی ہے۔',
  'core.reason.video_hdr_format_unsupported': 'یہ ڈیوائس HDR ورژن {source} نہیں چلاتی۔',
  'core.reason.video_size_unsupported': 'اس ڈیوائس کے لیے تصویر بہت بڑی ہے۔',
  'core.reason.video_frame_rate_unsupported': 'ویڈیو میں فی سیکنڈ {source} فریمز ہیں۔ یہ ڈیوائس {device} تک چلاتی ہے۔',
  'core.reason.video_level_unsupported': 'یہ ویڈیو اس ڈیوائس کے لیے بہت بھاری ہے۔',
  'core.reason.video_bitrate_unsupported': 'ویڈیو میں اس ڈیوائس کی پڑھنے کی صلاحیت سے زیادہ ڈیٹا ہے۔',
  'core.reason.video_interlaced_unsupported': 'یہ ڈیوائس انٹرلیسڈ ویڈیو نہیں چلاتی۔',
  'core.reason.screen_no_hdr': 'یہ اسکرین HDR نہیں دکھاتی۔',
  'core.reason.screen_hdr_format_unsupported': 'یہ اسکرین {source} نہیں دکھاتی۔',
  'core.reason.sound_version_unsupported': 'یہ ڈیوائس {codec} آڈیو کا یہ ورژن نہیں چلاتی۔',
  'core.reason.sound_channels_unsupported': 'آڈیو میں {source} چینلز ہیں۔ یہ ڈیوائس {device} تک چلاتی ہے۔',
  'core.reason.sound_sample_rate_unsupported': 'یہ ڈیوائس {source} Hz آڈیو نہیں چلاتی۔',
  'core.reason.sound_bit_depth_unsupported': 'یہ ڈیوائس {source}-بٹ آڈیو نہیں چلاتی۔',
  'core.reason.output_passthrough_unsupported': 'آپ کا اسپیکر یا ریسیور {source} آڈیو قبول نہیں کرتا۔',
  'core.reason.output_channels_unsupported': 'آپ کی آڈیو آؤٹ پٹ {device} چینلز تک قبول کرتی ہے۔',
  'core.reason.output_sample_rate_unsupported': 'آپ کی آڈیو آؤٹ پٹ {source} Hz قبول نہیں کرتی۔',
  'core.reason.video_property_unsupported': 'یہ ڈیوائس یہ ویڈیو نہیں چلاتی ({property})۔',
  'core.reason.screen_property_unsupported': 'یہ اسکرین یہ ویڈیو نہیں دکھا سکتی ({property})۔',
  'core.reason.sound_property_unsupported': 'یہ ڈیوائس یہ آڈیو نہیں چلاتی ({property})۔',
  'core.reason.output_property_unsupported': 'آپ کی آڈیو آؤٹ پٹ یہ آڈیو قبول نہیں کرتی ({property})۔',
  'core.reason.container_codec_pair_unsupported': 'یہ پلیئر اس قسم کی فائل میں {codec} نہیں چلاتا۔',
  'core.reason.video_combination_unsupported': 'اس سائز اور فریم ریٹ کا مجموعہ اس ڈیوائس کے لیے بہت زیادہ ہے۔',
  'core.reason.sound_combination_unsupported': 'یہ ڈیوائس اس شکل میں یہ آڈیو نہیں چلاتی۔',

  // وجوہات: اس ڈیوائس پر ناپا گیا
  'core.reason.measured_decode_error': 'یہ ورژن اس ڈیوائس پر رک گیا۔',
  'core.reason.measured_black_picture': 'یہ ورژن اس ڈیوائس پر کوئی تصویر نہیں دکھا سکا۔',
  'core.reason.measured_no_sound': 'یہ ورژن اس ڈیوائس پر کوئی آڈیو نہیں دے سکا۔',

  // وجوہات: ابھی
  'core.reason.device_hot': 'اس کوالٹی کے لیے ڈیوائس بہت گرم ہے۔',
  'core.reason.device_busy': 'اس کوالٹی کے لیے ڈیوائس بہت مصروف ہے۔',
  'core.reason.power_saving': 'پاور سیونگ آن ہے۔',
  'core.reason.low_memory': 'ڈیوائس میں میموری کم ہے۔',
  'core.reason.decoders_in_use': 'دوسری ایپ ویڈیو چلا رہی ہے۔',
  'core.reason.screen_hdcp_missing': 'کیبل یا اسکرین محفوظ ویڈیو کی اجازت نہیں دیتی۔',
  'core.reason.turned_off_by_user': 'یہ سیٹنگز میں بند ہے۔',
  'core.reason.output_in_use': 'ایک اور ایپ آڈیو آؤٹ پٹ استعمال کر رہی ہے۔',
  'core.reason.line_too_slow': 'آپ کا کنکشن اس ورژن کے لیے بہت سست ہے۔',

  // وجوہات: جو پہلے سے ممکن ہے
  'core.reason.system_says_smooth': 'اچھی طرح چلتی ہے۔',
  'core.reason.system_says_yes': 'کھولی جا سکتی ہے۔',
  'core.reason.system_says_rough': 'چلتی ہے، لیکن رک رک کر چل سکتی ہے۔',
  'core.reason.no_decoder_chip': 'ویڈیو چِپ کے بغیر چلتی ہے، اس لیے رک رک کر چل سکتی ہے۔',
  'core.reason.measured_smooth': 'اس ڈیوائس پر پہلے اچھی طرح چلی تھی۔',
  'core.reason.measured_dropped_frames': 'اس ڈیوائس پر پہلے رک رک کر چلی تھی۔',
  'core.reason.screen_shows_range': 'اسکرین اسے جیسا ہے ویسا دکھاتی ہے۔',
  'core.reason.screen_shows_base_range': 'اسکرین یہ HDR ویڈیو اضافی ڈیٹا کے بغیر دکھاتی ہے۔',
  'core.reason.screen_range_mapped': 'HDR کو عام رنگ کے طور پر دکھایا جاتا ہے۔',
  'core.reason.output_plays': 'آڈیو چلتی ہے۔',
  'core.reason.output_passthrough': 'آڈیو بغیر تبدیلی کے آپ کے ریسیور تک جاتی ہے۔',
  'core.reason.output_bit_perfect': 'آڈیو بالکل تبدیل نہیں ہوتی۔',
  'core.reason.output_resampled': 'آڈیو کو دوسری سیمپل ریٹ میں تبدیل کیا جاتا ہے۔',
  'core.reason.output_downmixed': 'سرائونڈ آڈیو کم چینلز میں چلائی جاتی ہے۔',
  'core.reason.line_fits': 'آپ کا کنکشن کافی تیز ہے۔',

  // وجوہات: معلوم نہیں
  'core.reason.system_no_answer': 'ڈیوائس نے جواب نہیں دیا۔ ہم کوشش کرتے ہیں۔',
  'core.reason.system_unreliable': 'ڈیوائس کے جواب پر بھروسہ نہیں کیا جا سکتا۔ ہم کوشش کرتے ہیں۔',
  'core.reason.source_value_missing': 'اس فائل کے بارے میں ایک معلومات غائب ہے۔ ہم کوشش کرتے ہیں۔',
  'core.reason.line_not_measured': 'کنکشن ابھی ناپا نہیں گیا۔',

  // وجوہات: سرور اور فائل
  'core.reason.network_unreachable': 'سرور تک رسائی نہیں ہو سکتی۔',
  'core.reason.source_missing': 'یہ فائل ابھی سرور پر نہیں ہے۔',
  'core.reason.source_corrupt': 'یہ فائل خراب ہے۔',
  'core.reason.source_protected': 'یہ فائل کاپی سے محفوظ ہے۔',
  'core.reason.access_denied': 'آپ کو اس تک رسائی نہیں ہے۔',
  'core.reason.server_error': 'سرور میں مسئلہ ہے۔',
  'core.reason.server_busy': 'سرور دوسرے ناظرین میں مصروف ہے۔',
  'core.reason.server_cannot_make': 'یہ سرور ایک اور ورژن نہیں بنا سکتا۔',
  'core.reason.offer_stale': 'فائل بدل گئی ہے۔',
  'core.reason.stopped_by_user': 'روک دیا گیا۔',
  'core.reason.engine_failed': 'پلیئر شروع نہیں ہو رہا۔',
  'core.reason.unexplained_error': 'اسے یہاں نہیں چلایا جا سکتا۔',
  'core.reason.nothing_left': 'اس کا کوئی ورژن یہاں نہیں چلتا: {reason}۔',
};

export default urTranslations;
