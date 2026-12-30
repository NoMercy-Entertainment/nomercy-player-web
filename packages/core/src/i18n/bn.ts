// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Bengali core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'bn',
 *   translations: {
 *     ...defaultTranslations,
 *     bn: bnTranslations,
 *   },
 * });
 */
export const bnTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'কোনো ইন্টারনেট সংযোগ নেই।',
  'core.network.timeout': 'সার্ভার উত্তর দিতে বেশি সময় নিচ্ছে।',
  'core.network.serverError': 'সার্ভারের সমস্যা রয়েছে। একটি মুহূর্তে আবার চেষ্টা করুন।',
  'core.network.notFound': 'সেই সামগ্রী খুঁজে পাওয়া যায়নি।',
  'core.network.rateLimited': 'অনেক বেশি অনুরোধ। দয়া করে ধীরগতিতে করুন।',

  // Auth
  'core.auth.unauthenticated': 'আবার সাইন ইন করুন।',
  'core.auth.forbidden': 'আপনার অ্যাকাউন্টের এই সামগ্রীতে অ্যাক্সেস নেই।',
  'core.auth.refreshFailed': 'আপনার সেশন রিফ্রেশ করা যায়নি। আবার সাইন ইন করুন।',

  // Browser policy
  'core.policy.autoplayBlocked': 'প্লেব্যাক শুরু করতে যেকোনো জায়গায় ট্যাপ করুন বা ক্লিক করুন।',
  'core.policy.userGestureRequired': 'অডিও সক্ষম করতে ট্যাপ করুন।',
  'core.policy.pipDenied': 'এই প্রসঙ্গে পিকচার-ইন-পিকচার অনুমতি নেই।',
  'core.policy.fullscreenDenied': 'এই প্রসঙ্গে পূর্ণ পর্দা অনুমতি নেই।',
  'core.policy.wakeLockDenied': 'প্লেব্যাকের সময় স্ক্রিন ম্লান হতে পারে।',

  // Media
  'core.media.unsupported': 'এই ডিভাইস এই ফরম্যাট চালাতে পারে না।',

  'core.player.problem': 'প্লেয়ারে সমস্যা আছে।',
  'core.subtitles.unavailable': 'সাবটাইটেল পাওয়া যাচ্ছে না।',
  'core.cast.stopped': 'কাস্ট বন্ধ হয়েছে।',
  'core.cast.unavailable': 'কাস্ট করা যাচ্ছে না।',
  'core.cast.requestFailed': 'কাস্ট ডিভাইস এই অনুরোধটি সম্পন্ন করতে পারছে না।',
  'core.lyrics.unavailable': 'গানের কথা পাওয়া যাচ্ছে না।',
  'core.policy.outputPickUnavailable': 'এই ডিভাইসে সাউন্ড আউটপুট বদলানো যায় না।',
  'core.policy.audioOutputBlocked': 'সাউন্ড আউটপুট পরিবর্তন করা আটকে দেওয়া হয়েছে।',
  'core.policy.audioOutputPermissionDenied': 'এই সাউন্ড আউটপুট ব্যবহারের অনুমতি দেওয়া হয়নি।',
  'core.policy.audioOutputGone': 'এই সাউন্ড আউটপুট আর উপলভ্য নেই।',
  'core.policy.audioOutputFailed': 'সাউন্ড আউটপুট পরিবর্তন করা যায়নি।',
  'core.policy.audioOutputTimeout': 'সাউন্ড আউটপুট সময়মতো সাড়া দেয়নি।',
  'core.media.video': 'এই ডিভাইস এই ভিডিও চালায় না।',
  'core.media.screen': 'এই স্ক্রিন এই ভিডিও দেখাতে পারে না।',
  'core.media.sound': 'এই ডিভাইস এই অডিও চালায় না।',
  'core.media.output': 'আপনার অডিও আউটপুট এই অডিও নেয় না।',
  'core.media.decodeFailed': 'প্লেব্যাক ব্যর্থ — পরবর্তী উপলব্ধ উৎসে স্যুইচ করছি।',
  'core.media.allDecodeFailed': 'এটি এখানে চালানো যায় না।',

  // DRM
  'core.drm.outputProtection': 'আপনার ডিসপ্লে এই সামগ্রীর সুরক্ষা প্রয়োজনীয়তা পূরণ করে না।',
  'core.drm.licenseFailed': 'এই সামগ্রীর জন্য লাইসেন্স পাওয়া যায়নি।',
  'core.drm.keySystemUnsupported': 'এই ডিভাইস সুরক্ষিত ফাইল চালাতে পারে না।',

  // State / dev
  'core.state.queueEmpty': 'কিউতে কিছুই নেই।',
  'core.state.notReady': 'প্লেয়ার এখনও প্রস্তুত নয়।',

  // A11y announcements
  'core.a11y.playing': '{title} চলছে',
  'core.a11y.paused': 'বিরতিপ্রাপ্ত',
  'core.a11y.stopped': 'বন্ধ',
  'core.a11y.seeking': '{time} এ খোঁজা হচ্ছে',
  'core.a11y.trackChange': 'এখন {title} চলছে',
  'core.a11y.error': 'প্লেব্যাকের সময় একটি ত্রুটি ঘটেছে',
  'core.a11y.muted': 'নিঃশব্দ',
  'core.a11y.unmuted': 'শব্দ চালু',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'প্লেব্যাক বিরত — অন্য ট্যাব এখন চলছে।',
  'plugin.media-session.unsupported': 'OS মিডিয়া নিয়ন্ত্রণ এই ব্রাউজারে উপলব্ধ নয়।',

  // কারণ: ডিভাইস ও স্ক্রিন
  'core.reason.video_codec_missing': 'এই ডিভাইস {codec} ভিডিও চালাতে পারে না।',
  'core.reason.sound_codec_missing': 'এই ডিভাইস {codec} অডিও চালাতে পারে না।',
  'core.reason.container_unsupported': 'এই প্লেয়ার {source} ফাইল খুলতে পারে না।',
  'core.reason.video_profile_unsupported': 'এই ডিভাইস এই ধরনের {codec} চালায় না।',
  'core.reason.video_chroma_unsupported': 'এই ডিভাইস {source} রঙের বিস্তারিত দেখাতে পারে না।',
  'core.reason.video_bit_depth_unsupported': 'ভিডিওটি {source}-বিট। এই ডিভাইস {device}-বিট পর্যন্ত চালায়।',
  'core.reason.video_hdr_format_unsupported': 'এই ডিভাইস HDR সংস্করণ {source} চালায় না।',
  'core.reason.video_size_unsupported': 'ছবিটি এই ডিভাইসের জন্য খুব বড়।',
  'core.reason.video_frame_rate_unsupported': 'ভিডিওতে প্রতি সেকেন্ডে {source} ফ্রেম আছে। এই ডিভাইস {device} পর্যন্ত চালায়।',
  'core.reason.video_level_unsupported': 'ভিডিওটি এই ডিভাইসের জন্য খুব ভারী।',
  'core.reason.video_bitrate_unsupported': 'ভিডিওতে এই ডিভাইসের পড়ার চেয়ে বেশি ডেটা আছে।',
  'core.reason.video_interlaced_unsupported': 'এই ডিভাইস ইন্টারলেসড ভিডিও চালায় না।',
  'core.reason.screen_no_hdr': 'এই স্ক্রিন HDR দেখায় না।',
  'core.reason.screen_hdr_format_unsupported': 'এই স্ক্রিন {source} দেখায় না।',
  'core.reason.sound_version_unsupported': 'এই ডিভাইস {codec} অডিওর এই সংস্করণ চালায় না।',
  'core.reason.sound_channels_unsupported': 'অডিওতে {source} চ্যানেল আছে। এই ডিভাইস {device} পর্যন্ত চালায়।',
  'core.reason.sound_sample_rate_unsupported': 'এই ডিভাইস {source} Hz অডিও চালায় না।',
  'core.reason.sound_bit_depth_unsupported': 'এই ডিভাইস {source}-বিট অডিও চালায় না।',
  'core.reason.output_passthrough_unsupported': 'আপনার স্পিকার বা রিসিভার {source} অডিও নেয় না।',
  'core.reason.output_channels_unsupported': 'আপনার অডিও আউটপুট {device} চ্যানেল পর্যন্ত নেয়।',
  'core.reason.output_sample_rate_unsupported': 'আপনার অডিও আউটপুট {source} Hz নেয় না।',
  'core.reason.video_property_unsupported': 'এই ডিভাইস এই ভিডিও চালায় না ({property})।',
  'core.reason.screen_property_unsupported': 'এই স্ক্রিন এই ভিডিও দেখাতে পারে না ({property})।',
  'core.reason.sound_property_unsupported': 'এই ডিভাইস এই অডিও চালায় না ({property})।',
  'core.reason.output_property_unsupported': 'আপনার অডিও আউটপুট এই অডিও নেয় না ({property})।',
  'core.reason.container_codec_pair_unsupported': 'এই প্লেয়ার এই ধরনের ফাইলে {codec} চালায় না।',
  'core.reason.video_combination_unsupported': 'এই আকার ও ফ্রেম রেট একসাথে এই ডিভাইসের জন্য বেশি।',
  'core.reason.sound_combination_unsupported': 'এই ডিভাইস এই আকারে এই অডিও চালায় না।',

  // কারণ: এই ডিভাইসে মাপা হয়েছে
  'core.reason.measured_decode_error': 'এই ডিভাইসে এই সংস্করণ থেমে গেছে।',
  'core.reason.measured_black_picture': 'এই ডিভাইসে এই সংস্করণ কোনো ছবি দেখায়নি।',
  'core.reason.measured_no_sound': 'এই ডিভাইসে এই সংস্করণ কোনো শব্দ দেয়নি।',

  // কারণ: এখনই
  'core.reason.device_hot': 'এই মানের জন্য ডিভাইসটি খুব গরম।',
  'core.reason.device_busy': 'এই মানের জন্য ডিভাইসটি খুব ব্যস্ত।',
  'core.reason.power_saving': 'পাওয়ার সেভিং চালু আছে।',
  'core.reason.low_memory': 'ডিভাইসের মেমরি কম।',
  'core.reason.decoders_in_use': 'অন্য একটি অ্যাপ ভিডিও চালাচ্ছে।',
  'core.reason.screen_hdcp_missing': 'কেবল বা স্ক্রিন সুরক্ষিত ভিডিও অনুমতি দেয় না।',
  'core.reason.turned_off_by_user': 'সেটিংসে এটি বন্ধ আছে।',
  'core.reason.output_in_use': 'অন্য একটি অ্যাপ অডিও আউটপুট ব্যবহার করছে।',
  'core.reason.line_too_slow': 'এই সংস্করণের জন্য আপনার সংযোগ খুব ধীর।',

  // কারণ: যা চলতে পারে
  'core.reason.system_says_smooth': 'ভালোভাবে চলছে।',
  'core.reason.system_says_yes': 'খোলা যেতে পারে।',
  'core.reason.system_says_rough': 'চলছে, তবে আটকাতে পারে।',
  'core.reason.no_decoder_chip': 'ভিডিও চিপ ছাড়া চলছে, তাই আটকাতে পারে।',
  'core.reason.measured_smooth': 'আগে এই ডিভাইসে ভালোভাবে চলেছে।',
  'core.reason.measured_dropped_frames': 'আগে এই ডিভাইসে আটকেছে।',
  'core.reason.screen_shows_range': 'স্ক্রিন এটি যেমন আছে তেমনই দেখায়।',
  'core.reason.screen_shows_base_range': 'স্ক্রিন এই HDR ভিডিও অতিরিক্ত ডেটা ছাড়া দেখায়।',
  'core.reason.screen_range_mapped': 'HDR সাধারণ রঙ হিসেবে দেখানো হয়।',
  'core.reason.output_plays': 'অডিও চলছে।',
  'core.reason.output_passthrough': 'অডিও কোনো পরিবর্তন ছাড়াই আপনার রিসিভারে যায়।',
  'core.reason.output_bit_perfect': 'অডিও একদম পরিবর্তন হয় না।',
  'core.reason.output_resampled': 'অডিও অন্য স্যাম্পল রেটে রূপান্তর করা হয়।',
  'core.reason.output_downmixed': 'সারাউন্ড কম চ্যানেলে চালানো হয়।',
  'core.reason.line_fits': 'আপনার সংযোগ যথেষ্ট দ্রুত।',

  // কারণ: অজানা
  'core.reason.system_no_answer': 'ডিভাইস কোনো উত্তর দেয়নি। আমরা চেষ্টা করছি।',
  'core.reason.system_unreliable': 'ডিভাইসের উত্তর বিশ্বাসযোগ্য নয়। আমরা চেষ্টা করছি।',
  'core.reason.source_value_missing': 'এই ফাইল সম্পর্কে একটি তথ্য নেই। আমরা চেষ্টা করছি।',
  'core.reason.line_not_measured': 'সংযোগ এখনো মাপা হয়নি।',

  // কারণ: সার্ভার ও ফাইল
  'core.reason.network_unreachable': 'সার্ভারে পৌঁছানো যাচ্ছে না।',
  'core.reason.source_missing': 'এই ফাইলটি এখন সার্ভারে নেই।',
  'core.reason.source_corrupt': 'এই ফাইলটি নষ্ট।',
  'core.reason.source_protected': 'এই ফাইলটি কপি থেকে সুরক্ষিত।',
  'core.reason.access_denied': 'এতে আপনার অ্যাক্সেস নেই।',
  'core.reason.server_error': 'সার্ভারে সমস্যা আছে।',
  'core.reason.server_busy': 'সার্ভার অন্য দর্শকদের নিয়ে ব্যস্ত।',
  'core.reason.server_cannot_make': 'এই সার্ভার আরেকটি সংস্করণ তৈরি করতে পারে না।',
  'core.reason.offer_stale': 'ফাইলটি বদলেছে।',
  'core.reason.stopped_by_user': 'থামানো হয়েছে।',
  'core.reason.engine_failed': 'প্লেয়ার চালু হচ্ছে না।',
  'core.reason.unexplained_error': 'এটি এখানে চালানো যায় না।',
  'core.reason.nothing_left': 'এর কোনো সংস্করণ এখানে চলে না: {reason}।',
};

export default bnTranslations;
