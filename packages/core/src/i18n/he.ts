// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Hebrew core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'he',
 *   translations: {
 *     ...defaultTranslations,
 *     he: heTranslations,
 *   },
 * });
 */
export const heTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'אין חיבור אינטרנט.',
  'core.network.timeout': 'לשרת לוקח יותר מדי זמן להגיב.',
  'core.network.serverError': 'לשרת יש בעיות. נסה שוב בעוד רגע.',
  'core.network.notFound': 'לא ניתן היה למצוא את התוכן הזה.',
  'core.network.rateLimited': 'יותר מדי בקשות. אנא להאט.',

  // Auth
  'core.auth.unauthenticated': 'יש להיכנס שוב לחשבון.',
  'core.auth.forbidden': 'לחשבונך אין גישה לתוכן זה.',
  'core.auth.refreshFailed': 'לא הצלחתי לרענן את ההפעלה שלך. התחבר שוב.',

  // Browser policy
  'core.policy.autoplayBlocked': 'הקש או לחץ בכל מקום כדי להתחיל הצגה.',
  'core.policy.userGestureRequired': 'הקש כדי להפעיל את הקול.',
  'core.policy.pipDenied': 'תמונה בתמונה לא מורשית בהקשר זה.',
  'core.policy.fullscreenDenied': 'מסך מלא לא מורשה בהקשר זה.',
  'core.policy.wakeLockDenied': 'המסך עלול להתעמעם במהלך ההצגה.',

  // Media
  'core.media.unsupported': 'המכשיר הזה לא יכול לנגן את הפורמט הזה.',

  'core.player.problem': 'יש בעיה בנגן.',
  'core.subtitles.unavailable': 'הכתוביות אינן זמינות.',
  'core.cast.stopped': 'השידור הופסק.',
  'core.cast.unavailable': 'השידור למכשיר אחר אינו זמין.',
  'core.cast.requestFailed': 'המכשיר המקבל לא יכול להשלים את הבקשה.',
  'core.lyrics.unavailable': 'מילות השיר אינן זמינות.',
  'core.policy.outputPickUnavailable': 'אי אפשר לשנות את יציאת השמע במכשיר הזה.',
  'core.policy.audioOutputBlocked': 'שינוי יציאת השמע נחסם.',
  'core.policy.audioOutputPermissionDenied': 'הבקשה להשתמש ביציאת שמע זו נדחתה.',
  'core.policy.audioOutputGone': 'יציאת שמע זו אינה זמינה עוד.',
  'core.policy.audioOutputFailed': 'לא ניתן היה לשנות את יציאת השמע.',
  'core.policy.audioOutputTimeout': 'יציאת השמע לא הגיבה בזמן.',
  'core.media.video': 'המכשיר הזה לא מנגן את הווידאו הזה.',
  'core.media.screen': 'המסך הזה לא יכול להציג את הווידאו הזה.',
  'core.media.sound': 'המכשיר הזה לא מנגן את הקול הזה.',
  'core.media.output': 'יציאת הקול שלך לא מקבלת את הקול הזה.',
  'core.media.decodeFailed': 'הצגה נכשלה — עברת למקור הבא הזמין.',
  'core.media.allDecodeFailed': 'אי אפשר לנגן את זה כאן.',

  // DRM
  'core.drm.outputProtection': 'התצוגה שלך אינה עומדת בדרישות הגנה לתוכן זה.',
  'core.drm.licenseFailed': 'לא הצלחנו לקבל רישיון לתוכן זה.',
  'core.drm.keySystemUnsupported': 'המכשיר הזה לא יכול לנגן קבצים מוגנים.',

  // State / dev
  'core.state.queueEmpty': 'אין שום דבר בתור.',
  'core.state.notReady': 'הנגן עדיין לא מוכן.',

  // A11y announcements
  'core.a11y.playing': 'בהצגה {title}',
  'core.a11y.paused': 'מושהה',
  'core.a11y.stopped': 'עצור',
  'core.a11y.seeking': 'חיפוש אל {time}',
  'core.a11y.trackChange': 'בהצגה כעת {title}',
  'core.a11y.error': 'שגיאה אירעה במהלך ההצגה',
  'core.a11y.muted': 'מושתק',
  'core.a11y.unmuted': 'קול מופעל',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'הצגה הושהתה — כרטסיה אחרת מצגינה כעת.',
  'plugin.media-session.unsupported': 'בקרי מדיה של מערכת הפעלה אינם זמינים בדפדפן זה.',

  // סיבות: מכשיר ומסך
  'core.reason.video_codec_missing': 'המכשיר הזה לא יכול להציג וידאו {codec}.',
  'core.reason.sound_codec_missing': 'המכשיר הזה לא יכול להשמיע קול {codec}.',
  'core.reason.container_unsupported': 'הנגן הזה לא פותח קבצי {source}.',
  'core.reason.video_profile_unsupported': 'המכשיר הזה לא מנגן סוג כזה של {codec}.',
  'core.reason.video_chroma_unsupported': 'המכשיר הזה לא מציג פירוט צבע {source}.',
  'core.reason.video_bit_depth_unsupported': 'הווידאו הוא {source}-ביט. המכשיר הזה מנגן עד {device}-ביט.',
  'core.reason.video_hdr_format_unsupported': 'המכשיר הזה לא מנגן את גרסת HDR {source}.',
  'core.reason.video_size_unsupported': 'התמונה גדולה מדי למכשיר הזה.',
  'core.reason.video_frame_rate_unsupported': 'לווידאו יש {source} פריימים בשנייה. המכשיר הזה מנגן עד {device}.',
  'core.reason.video_level_unsupported': 'הווידאו כבד מדי למכשיר הזה.',
  'core.reason.video_bitrate_unsupported': 'הווידאו מכיל יותר נתונים ממה שהמכשיר הזה יכול לקרוא.',
  'core.reason.video_interlaced_unsupported': 'המכשיר הזה לא מנגן וידאו משולב (interlaced).',
  'core.reason.screen_no_hdr': 'המסך הזה לא מציג HDR.',
  'core.reason.screen_hdr_format_unsupported': 'המסך הזה לא מציג {source}.',
  'core.reason.sound_version_unsupported': 'המכשיר הזה לא מנגן את הגרסה הזו של קול {codec}.',
  'core.reason.sound_channels_unsupported': 'לקול יש {source} ערוצים. המכשיר הזה מנגן עד {device}.',
  'core.reason.sound_sample_rate_unsupported': 'המכשיר הזה לא מנגן קול בתדר {source} הרץ.',
  'core.reason.sound_bit_depth_unsupported': 'המכשיר הזה לא מנגן קול של {source} ביט.',
  'core.reason.output_passthrough_unsupported': 'הרמקול או המקלט שלך לא מקבלים קול {source}.',
  'core.reason.output_channels_unsupported': 'יציאת הקול שלך מקבלת עד {device} ערוצים.',
  'core.reason.output_sample_rate_unsupported': 'יציאת הקול שלך לא מקבלת {source} הרץ.',
  'core.reason.video_property_unsupported': 'המכשיר הזה לא מנגן את הווידאו הזה ({property}).',
  'core.reason.screen_property_unsupported': 'המסך הזה לא יכול להציג את הווידאו הזה ({property}).',
  'core.reason.sound_property_unsupported': 'המכשיר הזה לא מנגן את הקול הזה ({property}).',
  'core.reason.output_property_unsupported': 'יציאת הקול שלך לא מקבלת את הקול הזה ({property}).',
  'core.reason.container_codec_pair_unsupported': 'הנגן הזה לא מנגן {codec} בסוג הקובץ הזה.',
  'core.reason.video_combination_unsupported': 'הגודל וקצב הפריימים יחד גדולים מדי למכשיר הזה.',
  'core.reason.sound_combination_unsupported': 'המכשיר הזה לא מנגן את הקול הזה בצורה הזו.',

  // סיבות: נמדד במכשיר הזה
  'core.reason.measured_decode_error': 'הגרסה הזו נעצרה במכשיר הזה.',
  'core.reason.measured_black_picture': 'הגרסה הזו לא הציגה תמונה במכשיר הזה.',
  'core.reason.measured_no_sound': 'הגרסה הזו לא הפיקה קול במכשיר הזה.',

  // סיבות: עכשיו
  'core.reason.device_hot': 'המכשיר חם מדי לאיכות הזו.',
  'core.reason.device_busy': 'המכשיר עסוק מדי לאיכות הזו.',
  'core.reason.power_saving': 'מצב חיסכון בחשמל פועל.',
  'core.reason.low_memory': 'למכשיר יש מעט זיכרון.',
  'core.reason.decoders_in_use': 'אפליקציה אחרת מנגנת וידאו.',
  'core.reason.screen_hdcp_missing': 'הכבל או המסך לא מאפשרים וידאו מוגן.',
  'core.reason.turned_off_by_user': 'אפשרות זו כבויה בהגדרות.',
  'core.reason.output_in_use': 'אפליקציה אחרת משתמשת ביציאת הקול.',
  'core.reason.line_too_slow': 'החיבור שלך איטי מדי לגרסה הזו.',

  // סיבות: מה כן אפשרי
  'core.reason.system_says_smooth': 'מתנגן יפה.',
  'core.reason.system_says_yes': 'אפשר לפתוח.',
  'core.reason.system_says_rough': 'מתנגן, אבל עלול להיתקע.',
  'core.reason.no_decoder_chip': 'מתנגן בלי שבב וידאו, לכן עלול להיתקע.',
  'core.reason.measured_smooth': 'בעבר התנגן יפה במכשיר הזה.',
  'core.reason.measured_dropped_frames': 'בעבר נתקע במכשיר הזה.',
  'core.reason.screen_shows_range': 'המסך מציג את זה כמו שזה.',
  'core.reason.screen_shows_base_range': 'המסך מציג את וידאו ה-HDR הזה בלי הנתונים הנוספים.',
  'core.reason.screen_range_mapped': 'HDR מוצג כצבע רגיל.',
  'core.reason.output_plays': 'הקול מתנגן.',
  'core.reason.output_passthrough': 'הקול מגיע למקלט שלך ללא שינוי.',
  'core.reason.output_bit_perfect': 'הקול לא משתנה בכלל.',
  'core.reason.output_resampled': 'הקול מומר לקצב דגימה אחר.',
  'core.reason.output_downmixed': 'סראונד מתנגן עם פחות ערוצים.',
  'core.reason.line_fits': 'החיבור שלך מהיר מספיק.',

  // סיבות: לא ידוע
  'core.reason.system_no_answer': 'המכשיר לא ענה. אנחנו מנסים שוב.',
  'core.reason.system_unreliable': 'אי אפשר לסמוך על תשובת המכשיר. אנחנו מנסים שוב.',
  'core.reason.source_value_missing': 'חסר פרט על הקובץ הזה. אנחנו מנסים שוב.',
  'core.reason.line_not_measured': 'החיבור עדיין לא נמדד.',

  // סיבות: שרת וקובץ
  'core.reason.network_unreachable': 'אי אפשר להגיע לשרת.',
  'core.reason.source_missing': 'הקובץ הזה לא נמצא כרגע בשרת.',
  'core.reason.source_corrupt': 'הקובץ הזה פגום.',
  'core.reason.source_protected': 'הקובץ הזה מוגן מפני העתקה.',
  'core.reason.access_denied': 'אין לך גישה לזה.',
  'core.reason.server_error': 'יש בעיה בשרת.',
  'core.reason.server_busy': 'השרת עסוק עם צופים אחרים.',
  'core.reason.server_cannot_make': 'השרת הזה לא יכול ליצור גרסה נוספת.',
  'core.reason.offer_stale': 'הקובץ השתנה.',
  'core.reason.stopped_by_user': 'נעצר.',
  'core.reason.engine_failed': 'אי אפשר להפעיל את הנגן.',
  'core.reason.unexplained_error': 'אי אפשר לנגן את זה כאן.',
  'core.reason.nothing_left': 'אף גרסה של זה לא מתנגנת כאן: {reason}.',
};

export default heTranslations;
