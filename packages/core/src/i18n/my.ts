// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Burmese core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'my',
 *   translations: {
 *     ...defaultTranslations,
 *     my: myTranslations,
 *   },
 * });
 */
export const myTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'အင်တာနက်ချိတ်ဆက်မှုမရှိ။',
  'core.network.timeout': 'ဆာဗာက တုံ့ပြန်ရန် အချိန်ကြာလွန်းနေသည်။',
  'core.network.serverError': 'ဆာဗာတွင်ပြဿနာရှိသည်။ အချိန်တိုအတွင်းထပ်မံကြိုးစားပါ။',
  'core.network.notFound': 'ဆိုင်းဖြင့်ခြင်း၏အပတ်ခွဲများကိုမတွေ့ရှိရန်မဟုတ်ပါ။',
  'core.network.rateLimited': 'အလွန်အများအပြင်ခ​ျစ်။ ကျေးဇူးပြု​ して​ ထည့်သွင်းပါ။',

  // Auth
  'core.auth.unauthenticated': 'ပြန်လည်ဝင်ရောက်ပါ။',
  'core.auth.forbidden': 'သင်၏ဖြည့်စွက်ခြင်းကိုဤမည်တွင်သုံးခွင့်မရှိပါ။',
  'core.auth.refreshFailed': 'သင်၏အခန်းကဏ္ဍကိုအဆင့်မြှင့်တင်နိုင်ခြင်းမရှိ။ ထပ်မံလည်းဝင်ပါ။',

  // Browser policy
  'core.policy.autoplayBlocked': 'ကစားမှုမည်းကွင်းဖွင့်ရန်မည်သည့်နေရာတွင်ပဲည်ဖည်ပါ။',
  'core.policy.userGestureRequired': 'အသံပြုလုပ်ရန်ကစားပါ။',
  'core.policy.pipDenied': 'ဤသည့်အခြေအနေတွင်ပုံတွင်ပုံကိုခွင့်မြပါ။',
  'core.policy.fullscreenDenied': 'ဤသည့်အခြေအနေတွင်အားလုံးများကိုခွင့်မြပါ။',
  'core.policy.wakeLockDenied': 'ကစားစဉ်အကြင်းအခဲများမှာသိမ်းသည့်ဖန်လည်းချခြင်းခွင့်အတိုင်း။',

  // Media
  'core.media.unsupported': 'ဤစက်တွင် ဤဖိုင်ပုံစံကို ဖွင့်၍မရပါ။',

  'core.player.problem': 'ဖွင့်စက်တွင် ပြဿနာရှိနေသည်။',
  'core.subtitles.unavailable': 'စာတန်းထိုး မရနိုင်ပါ။',
  'core.cast.stopped': 'အခြားစက်သို့ ပို့ခြင်း ရပ်သွားပါပြီ။',
  'core.cast.unavailable': 'အခြားစက်သို့ ပို့၍မရပါ။',
  'core.cast.requestFailed': 'လက်ခံစက်က ဤတောင်းဆိုချက်ကို မပြီးမြောက်နိုင်ပါ။',
  'core.lyrics.unavailable': 'သီချင်းစာသား မရနိုင်ပါ။',
  'core.policy.outputPickUnavailable': 'ဤစက်တွင် အသံထွက်ပေါက် ပြောင်း၍မရပါ။',
  'core.policy.audioOutputBlocked': 'အသံထွက်ပေါက် ပြောင်းခြင်းကို ပိတ်ထားသည်။',
  'core.policy.audioOutputPermissionDenied': 'ဤအသံထွက်ပေါက်ကို သုံးခွင့် မပြုပါ။',
  'core.policy.audioOutputGone': 'ဤအသံထွက်ပေါက်ကို မရနိုင်တော့ပါ။',
  'core.policy.audioOutputFailed': 'အသံထွက်ပေါက်ကို မပြောင်းနိုင်ပါ။',
  'core.policy.audioOutputTimeout': 'အသံထွက်ပေါက်က အချိန်မီ မတုံ့ပြန်ပါ။',
  'core.media.video': 'ဤစက်သည် ဤဗီဒီယိုကို မဖွင့်ပါ။',
  'core.media.screen': 'ဤမျက်နှာပြင်သည် ဤဗီဒီယိုကို မပြနိုင်ပါ။',
  'core.media.sound': 'ဤစက်သည် ဤအသံကို မဖွင့်ပါ။',
  'core.media.output': 'သင့်အသံထွက်သည် ဤအသံကို လက်မခံပါ။',
  'core.media.decodeFailed': 'ကစားမှုအမြင်လုံးလုံးမည်။ နောက်လည်း့သည့်အစုအစည်းကိုပြောင်းလဲ။',
  'core.media.allDecodeFailed': 'ဤနေရာတွင် ၎င်းကို ဖွင့်၍မရပါ။',

  // DRM
  'core.drm.outputProtection': 'သင်၏ဖန်နှုတ်ပုံဆွဲကဤမည်၏ကာကွယ်မှုလိုအပ်ချက်များကိုမည်ပတ်။',
  'core.drm.licenseFailed': 'ဤမည်စာရွက်အတွက်လိုင်စင်ရရှိနိုင်ခြင်းမရှိ။',
  'core.drm.keySystemUnsupported': 'ဤစက်တွင် ကာကွယ်ထားသောဖိုင်များကို ဖွင့်၍မရပါ။',

  // State / dev
  'core.state.queueEmpty': 'အစီအစဉ်တွင်မည်လည်းမည།',
  'core.state.notReady': 'ကစားမူများတွင်အဆင်မြမည်လည်း။',

  // A11y announcements
  'core.a11y.playing': '{title}ကစားနေသည်',
  'core.a11y.paused': 'ခေတ်မီသည်',
  'core.a11y.stopped': 'ကျောင်းခုံရှုပ်ရှုပ်',
  'core.a11y.seeking': '{time}ကိုရှာဖွေ',
  'core.a11y.trackChange': 'လက်ရှိ{title}ကစားနေ',
  'core.a11y.error': 'ကစားစဉ်အမှားအခြားတစ်ခုအရှုံးခံရ',
  'core.a11y.muted': 'အသံလွှတ်ထုတ်',
  'core.a11y.unmuted': 'အသံဖွင့်',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'ကစားမှုခေတ်မီချခြင်း - အခြားစာမျက်နှာသည်ယခုကစားနေ၏။',
  'plugin.media-session.unsupported': 'OS ကဒ်မီဒီယာထိန်းချုပ်မှုအင်္ဂျင်သည်ဘရောင်ဆာတွင်မရှိပါ။',

  'core.reason.video_codec_missing': 'ဤစက်သည် {codec} ဗီဒီယိုကို ဖွင့်နိုင်ခြင်းမရှိပါ။',
  'core.reason.sound_codec_missing': 'ဤစက်သည် {codec} အသံကို ဖွင့်နိုင်ခြင်းမရှိပါ။',
  'core.reason.container_unsupported': 'ဤဖတ်စက်သည် {source} ဖိုင်များကို မဖွင့်နိုင်ပါ။',
  'core.reason.video_profile_unsupported': 'ဤစက်သည် ဤအမျိုးအစား {codec} ကို မဖွင့်ပါ။',
  'core.reason.video_chroma_unsupported': 'ဤစက်သည် {source} အရောင်အသေးစိတ်ကို မပြနိုင်ပါ။',
  'core.reason.video_bit_depth_unsupported': 'ဗီဒီယိုသည် {source}-bit ဖြစ်သည်။ ဤစက်သည် {device}-bit အထိ ဖွင့်သည်။',
  'core.reason.video_hdr_format_unsupported': 'ဤစက်သည် HDR ဗားရှင်း {source} ကို မဖွင့်ပါ။',
  'core.reason.video_size_unsupported': 'ဤစက်အတွက် ပုံသည် အလွန်ကြီးလွန်းသည်။',
  'core.reason.video_frame_rate_unsupported': 'ဗီဒီယိုတွင် စက္ကန့်လျှင် {source} ဘောင်ရှိသည်။ ဤစက်သည် {device} အထိ ဖွင့်သည်။',
  'core.reason.video_level_unsupported': 'ဤဗီဒီယိုသည် ဤစက်အတွက် အလွန်လေးလွန်းသည်။',
  'core.reason.video_bitrate_unsupported': 'ဤဗီဒီယိုတွင် ဤစက်ဖတ်နိုင်သည်ထက် ဒေတာပိုများသည်။',
  'core.reason.video_interlaced_unsupported': 'ဤစက်သည် interlaced ဗီဒီယိုကို မဖွင့်ပါ။',
  'core.reason.screen_no_hdr': 'ဤမျက်နှာပြင်သည် HDR ကို မပြပါ။',
  'core.reason.screen_hdr_format_unsupported': 'ဤမျက်နှာပြင်သည် {source} ကို မပြပါ။',
  'core.reason.sound_version_unsupported': 'ဤစက်သည် ဤဗားရှင်းအသံ {codec} ကို မဖွင့်ပါ။',
  'core.reason.sound_channels_unsupported': 'အသံတွင် {source} ချန်နယ်ရှိသည်။ ဤစက်သည် {device} ချန်နယ်အထိ ဖွင့်သည်။',
  'core.reason.sound_sample_rate_unsupported': 'ဤစက်သည် {source} Hz အသံကို မဖွင့်ပါ။',
  'core.reason.sound_bit_depth_unsupported': 'ဤစက်သည် {source}-bit အသံကို မဖွင့်ပါ။',
  'core.reason.output_passthrough_unsupported': 'သင့်စပီကာ သို့မဟုတ် ရီစီဗာသည် {source} အသံကို လက်မခံပါ။',
  'core.reason.output_channels_unsupported': 'သင့်အသံထွက်သည် {device} ချန်နယ်အထိ လက်ခံသည်။',
  'core.reason.output_sample_rate_unsupported': 'သင့်အသံထွက်သည် {source} Hz ကို လက်မခံပါ။',
  'core.reason.video_property_unsupported': 'ဤစက်သည် ဤဗီဒီယိုကို မဖွင့်ပါ ({property})။',
  'core.reason.screen_property_unsupported': 'ဤမျက်နှာပြင်သည် ဤဗီဒီယိုကို မပြနိုင်ပါ ({property})။',
  'core.reason.sound_property_unsupported': 'ဤစက်သည် ဤအသံကို မဖွင့်ပါ ({property})။',
  'core.reason.output_property_unsupported': 'သင့်အသံထွက်သည် ဤအသံကို လက်မခံပါ ({property})။',
  'core.reason.container_codec_pair_unsupported': 'ဤဖတ်စက်သည် ဤဖိုင်အမျိုးအစားတွင် {codec} ကို မဖွင့်ပါ။',
  'core.reason.video_combination_unsupported': 'ဤအရွယ်အစားနှင့် ဘောင်နှုန်းပေါင်းလျှင် ဤစက်အတွက် အလွန်များလွန်းသည်။',
  'core.reason.sound_combination_unsupported': 'ဤစက်သည် ဤအသံကို ဤပုံစံဖြင့် မဖွင့်ပါ။',
  'core.reason.measured_decode_error': 'ဤဗားရှင်းသည် ဤစက်တွင် ရပ်သွားသည်။',
  'core.reason.measured_black_picture': 'ဤဗားရှင်းသည် ဤစက်တွင် ပုံမပြခဲ့ပါ။',
  'core.reason.measured_no_sound': 'ဤဗားရှင်းသည် ဤစက်တွင် အသံမထွက်ခဲ့ပါ။',
  'core.reason.device_hot': 'ဤအရည်အသွေးအတွက် စက်သည် အလွန်ပူနေသည်။',
  'core.reason.device_busy': 'ဤအရည်အသွေးအတွက် စက်သည် အလွန်အလုပ်များနေသည်။',
  'core.reason.power_saving': 'ပါဝါစုဆောင်းမှု ဖွင့်ထားသည်။',
  'core.reason.low_memory': 'စက်တွင် မှတ်ဉာဏ်နည်းသည်။',
  'core.reason.decoders_in_use': 'အခြားအက်ပ်က ဗီဒီယိုဖွင့်နေသည်။',
  'core.reason.screen_hdcp_missing': 'ကေဘယ် သို့မဟုတ် မျက်နှာပြင်သည် ကာကွယ်ထားသော ဗီဒီယိုကို ခွင့်မပြုပါ။',
  'core.reason.turned_off_by_user': 'ဆက်တင်များတွင် ဤအရာကို ပိတ်ထားသည်။',
  'core.reason.output_in_use': 'အခြားအက်ပ်တစ်ခုသည် အသံထွက်ကို အသုံးပြုနေသည်။',
  'core.reason.line_too_slow': 'သင့်ချိတ်ဆက်မှုသည် ဤဗားရှင်းအတွက် နှေးလွန်းသည်။',
  'core.reason.system_says_smooth': 'ကောင်းကောင်း ဖွင့်နိုင်သည်။',
  'core.reason.system_says_yes': 'ဖွင့်နိုင်သည်။',
  'core.reason.system_says_rough': 'ဖွင့်နိုင်သော်လည်း တုန်ခါနိုင်သည်။',
  'core.reason.no_decoder_chip': 'ဗီဒီယိုချစ်ပ်မပါဘဲ ဖွင့်သဖြင့် တုန်ခါနိုင်သည်။',
  'core.reason.measured_smooth': 'ယခင်က ဤစက်တွင် ကောင်းကောင်းဖွင့်ခဲ့သည်။',
  'core.reason.measured_dropped_frames': 'ယခင်က ဤစက်တွင် တုန်ခါခဲ့သည်။',
  'core.reason.screen_shows_range': 'မျက်နှာပြင်သည် ၎င်းကို ရှိသည့်အတိုင်း ပြသည်။',
  'core.reason.screen_shows_base_range': 'မျက်နှာပြင်သည် ဤ HDR ဗီဒီယိုကို အပို ဒေတာမပါဘဲ ပြသည်။',
  'core.reason.screen_range_mapped': 'HDR ကို ပုံမှန်အရောင်များအဖြစ် ပြသည်။',
  'core.reason.output_plays': 'အသံ ဖွင့်နေသည်။',
  'core.reason.output_passthrough': 'အသံသည် မပြောင်းလဲဘဲ သင့်ရီစီဗာသို့ သွားသည်။',
  'core.reason.output_bit_perfect': 'အသံကို လုံးဝ မပြောင်းလဲပါ။',
  'core.reason.output_resampled': 'အသံကို အခြား နမူနာနှုန်းသို့ ပြောင်းသည်။',
  'core.reason.output_downmixed': 'Surround ကို ချန်နယ်နည်းနည်းဖြင့် ဖွင့်သည်။',
  'core.reason.line_fits': 'သင့်ချိတ်ဆက်မှုသည် လုံလောက်စွာ မြန်သည်။',
  'core.reason.system_no_answer': 'စက်က မတုံ့ပြန်ပါ။ ထပ်ကြိုးစားပါမည်။',
  'core.reason.system_unreliable': 'စက်၏ တုံ့ပြန်မှုကို ယုံ၍မရပါ။ ထပ်ကြိုးစားပါမည်။',
  'core.reason.source_value_missing': 'ဤဖိုင်အကြောင်း အချက်အလက်တစ်ခု ပျောက်နေသည်။ ထပ်ကြိုးစားပါမည်။',
  'core.reason.line_not_measured': 'ချိတ်ဆက်မှုကို မတိုင်းတာရသေးပါ။',
  'core.reason.network_unreachable': 'ဆာဗာကို ဆက်သွယ်၍မရပါ။',
  'core.reason.source_missing': 'ဤဖိုင်သည် ယခု ဆာဗာတွင် မရှိပါ။',
  'core.reason.source_corrupt': 'ဤဖိုင် ပျက်စီးနေသည်။',
  'core.reason.source_protected': 'ဤဖိုင်ကို ကူးယူခြင်းမှ ကာကွယ်ထားသည်။',
  'core.reason.access_denied': 'ဤအရာကို သုံးခွင့် သင့်တွင်မရှိပါ။',
  'core.reason.server_error': 'ဆာဗာတွင် ပြဿနာရှိနေသည်။',
  'core.reason.server_busy': 'ဆာဗာသည် အခြားကြည့်ရှုသူများနှင့် အလုပ်များနေသည်။',
  'core.reason.server_cannot_make': 'ဤဆာဗာသည် အခြားဗားရှင်း ဖန်တီး၍ မရပါ။',
  'core.reason.offer_stale': 'ဖိုင်ပြောင်းလဲသွားသည်။',
  'core.reason.stopped_by_user': 'ရပ်တန့်ထားသည်။',
  'core.reason.engine_failed': 'ဖွင့်စက်ကို စတင်၍မရပါ။',
  'core.reason.unexplained_error': 'ဤနေရာတွင် ၎င်းကို ဖွင့်၍မရပါ။',
  'core.reason.nothing_left': 'ဤအကြောင်းအရာ၏ ဗားရှင်းတစ်ခုမျှ ဤနေရာတွင် မဖွင့်နိုင်ပါ: {reason}။',
};

export default myTranslations;
