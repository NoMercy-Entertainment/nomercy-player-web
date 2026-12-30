// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Georgian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ka',
 *   translations: {
 *     ...defaultTranslations,
 *     ka: kaTranslations,
 *   },
 * });
 */
export const kaTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'ინტერნეტის კავშირი არ არის.',
  'core.network.timeout': 'სერვერი პასუხს აგვიანებს.',
  'core.network.serverError': 'სერვერს პრობლემები აქვს. სცადეთ ხელახლა მომენტში.',
  'core.network.notFound': 'ეს შინაარსი ვერ მოიძებნა.',
  'core.network.rateLimited': 'ძალიან ბევრი მოთხოვნა. გთხოვთ გაანელოთ.',

  // Auth
  'core.auth.unauthenticated': 'ხელახლა შედით ანგარიშში.',
  'core.auth.forbidden': 'თქვენს ანგარიშს არ აქვს წვდომა ამ შინაარსთან.',
  'core.auth.refreshFailed': 'თქვენი სესია ვერ განახლდა. ხელახლა შეხვიდით.',

  // Browser policy
  'core.policy.autoplayBlocked': 'დააჭირეთ ან დააკლიკეთ ყველგან დაკვრის დასაწყებად.',
  'core.policy.userGestureRequired': 'დააჭირეთ აუდიოს ჩასართავად.',
  'core.policy.pipDenied': 'ფото ფოტოში არ არის დაშვებული ამ კონტექსტში.',
  'core.policy.fullscreenDenied': 'სრული ეკრანი არ არის დაშვებული ამ კონტექსტში.',
  'core.policy.wakeLockDenied': 'ეკრანი შესაძლოა დაბნელდეს დაკვრის დროს.',

  // Media
  'core.media.unsupported': 'ეს მოწყობილობა ამ ფორმატს ვერ უკრავს.',

  'core.player.problem': 'დამკვრელს პრობლემა აქვს.',
  'core.subtitles.unavailable': 'სუბტიტრები მიუწვდომელია.',
  'core.cast.stopped': 'გადაცემა შეწყდა.',
  'core.cast.unavailable': 'სხვა მოწყობილობაზე გადაცემა მიუწვდომელია.',
  'core.cast.requestFailed': 'მიმღები მოწყობილობა ამ მოთხოვნას ვერ ასრულებს.',
  'core.lyrics.unavailable': 'სიმღერის ტექსტი მიუწვდომელია.',
  'core.policy.outputPickUnavailable': 'ამ მოწყობილობაზე ხმის გამოსავლის შეცვლა შეუძლებელია.',
  'core.policy.audioOutputBlocked': 'ხმის გამოსავლის შეცვლა დაიბლოკა.',
  'core.policy.audioOutputPermissionDenied': 'ამ ხმის გამოსავლის გამოყენების ნებართვა არ გაიცა.',
  'core.policy.audioOutputGone': 'ეს ხმის გამოსავალი აღარ არის ხელმისაწვდომი.',
  'core.policy.audioOutputFailed': 'ხმის გამოსავლის შეცვლა ვერ მოხერხდა.',
  'core.policy.audioOutputTimeout': 'ხმის გამოსავალმა დროულად არ უპასუხა.',
  'core.media.video': 'ეს მოწყობილობა ვერ უკრავს ამ ვიდეოს.',
  'core.media.screen': 'ეს ეკრანი ვერ აჩვენებს ამ ვიდეოს.',
  'core.media.sound': 'ეს მოწყობილობა ვერ უკრავს ამ ხმას.',
  'core.media.output': 'თქვენი ხმის გამოსასვლელი არ იღებს ამ ხმას.',
  'core.media.decodeFailed': 'დაკვრა ვერ მოხერხდა — გადასვლა შემდეგ ხელმისაწვდომ წყაროზე.',
  'core.media.allDecodeFailed': 'აქ ამის დაკვრა შეუძლებელია.',

  // DRM
  'core.drm.outputProtection': 'თქვენი დისპლეი არ აკმაყოფილებს ამ შინაარსის დაცვის მოთხოვნებს.',
  'core.drm.licenseFailed': 'ამ შინაარსის ლიცენზია ვერ მოიპოვა.',
  'core.drm.keySystemUnsupported': 'ეს მოწყობილობა დაცულ ფაილებს ვერ უკრავს.',

  // State / dev
  'core.state.queueEmpty': 'რიგში არაფერი არ არის.',
  'core.state.notReady': 'დამკვრელი ჯერ არ არის მზად.',

  // A11y announcements
  'core.a11y.playing': '{title}-ის დაკვრა',
  'core.a11y.paused': 'შეჩერებული',
  'core.a11y.stopped': 'შეჩერებული',
  'core.a11y.seeking': 'ძებნა {time}-ში',
  'core.a11y.trackChange': 'ახლა {title}-ის დაკვრა',
  'core.a11y.error': 'შეცდომა დაკვრის დროს',
  'core.a11y.muted': 'დამუქრული',
  'core.a11y.unmuted': 'ხმა ჩართული',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'დაკვრა შეჩერდა — სხვა ჯამი ახლა ხდება.',
  'plugin.media-session.unsupported': 'ოპერაციული სისტემის მედია კონტროლი არ არის ხელმისაწვდომი ამ ბრაუზერში.',

  'core.reason.video_codec_missing': 'ეს მოწყობილობა ვერ უკრავს {codec} ვიდეოს.',
  'core.reason.sound_codec_missing': 'ეს მოწყობილობა ვერ უკრავს {codec} ხმას.',
  'core.reason.container_unsupported': 'ეს დამკვრელი ვერ ხსნის {source} ფაილებს.',
  'core.reason.video_profile_unsupported': 'ეს მოწყობილობა ვერ უკრავს ამ ტიპის {codec}-ს.',
  'core.reason.video_chroma_unsupported': 'ეს მოწყობილობა ვერ აჩვენებს {source} ფერების დეტალს.',
  'core.reason.video_bit_depth_unsupported': 'ვიდეო {source}-ბიტიანია. ეს მოწყობილობა უკრავს მაქსიმუმ {device}-ბიტიანს.',
  'core.reason.video_hdr_format_unsupported': 'ეს მოწყობილობა ვერ უკრავს HDR ვერსიას {source}.',
  'core.reason.video_size_unsupported': 'სურათი ზედმეტად დიდია ამ მოწყობილობისთვის.',
  'core.reason.video_frame_rate_unsupported': 'ვიდეოს აქვს {source} კადრი წამში. ეს მოწყობილობა უკრავს მაქსიმუმ {device}.',
  'core.reason.video_level_unsupported': 'ვიდეო ზედმეტად მძიმეა ამ მოწყობილობისთვის.',
  'core.reason.video_bitrate_unsupported': 'ვიდეო მეტ მონაცემს შეიცავს, ვიდრე ეს მოწყობილობა კითხულობს.',
  'core.reason.video_interlaced_unsupported': 'ეს მოწყობილობა ვერ უკრავს ინტერლეისულ ვიდეოს.',
  'core.reason.screen_no_hdr': 'ეს ეკრანი HDR-ს არ აჩვენებს.',
  'core.reason.screen_hdr_format_unsupported': 'ეს ეკრანი არ აჩვენებს {source}-ს.',
  'core.reason.sound_version_unsupported': 'ეს მოწყობილობა ვერ უკრავს {codec} ხმის ამ ვერსიას.',
  'core.reason.sound_channels_unsupported': 'ხმას აქვს {source} არხი. ეს მოწყობილობა უკრავს მაქსიმუმ {device} არხს.',
  'core.reason.sound_sample_rate_unsupported': 'ეს მოწყობილობა ვერ უკრავს {source} Hz ხმას.',
  'core.reason.sound_bit_depth_unsupported': 'ეს მოწყობილობა ვერ უკრავს {source}-ბიტიან ხმას.',
  'core.reason.output_passthrough_unsupported': 'თქვენი დინამიკი ან რესივერი არ იღებს {source} ხმას.',
  'core.reason.output_channels_unsupported': 'თქვენი ხმის გამოსასვლელი იღებს მაქსიმუმ {device} არხს.',
  'core.reason.output_sample_rate_unsupported': 'თქვენი ხმის გამოსასვლელი არ იღებს {source} Hz-ს.',
  'core.reason.video_property_unsupported': 'ეს მოწყობილობა ვერ უკრავს ამ ვიდეოს ({property}).',
  'core.reason.screen_property_unsupported': 'ეს ეკრანი ვერ აჩვენებს ამ ვიდეოს ({property}).',
  'core.reason.sound_property_unsupported': 'ეს მოწყობილობა ვერ უკრავს ამ ხმას ({property}).',
  'core.reason.output_property_unsupported': 'თქვენი ხმის გამოსასვლელი არ იღებს ამ ხმას ({property}).',
  'core.reason.container_codec_pair_unsupported': 'ეს დამკვრელი ვერ უკრავს {codec}-ს ამ ტიპის ფაილში.',
  'core.reason.video_combination_unsupported': 'ეს ზომა და კადრების სიჩქარე ერთად ზედმეტად ბევრია ამ მოწყობილობისთვის.',
  'core.reason.sound_combination_unsupported': 'ეს მოწყობილობა ვერ უკრავს ამ ხმას ამ ფორმით.',
  'core.reason.measured_decode_error': 'ეს ვერსია გაჩერდა ამ მოწყობილობაზე.',
  'core.reason.measured_black_picture': 'ეს ვერსია არ აჩვენებდა სურათს ამ მოწყობილობაზე.',
  'core.reason.measured_no_sound': 'ეს ვერსია ამ მოწყობილობაზე ხმას არ გასცემდა.',
  'core.reason.device_hot': 'მოწყობილობა ზედმეტად თბილია ამ ხარისხისთვის.',
  'core.reason.device_busy': 'მოწყობილობა ზედმეტად დატვირთულია ამ ხარისხისთვის.',
  'core.reason.power_saving': 'ენერგიის დაზოგვა ჩართულია.',
  'core.reason.low_memory': 'მოწყობილობას მეხსიერება ცოტა აქვს.',
  'core.reason.decoders_in_use': 'სხვა აპი ვიდეოს უკრავს.',
  'core.reason.screen_hdcp_missing': 'კაბელი ან ეკრანი დაცულ ვიდეოს არ უშვებს.',
  'core.reason.turned_off_by_user': 'ეს პარამეტრებში გამორთულია.',
  'core.reason.output_in_use': 'სხვა აპი იყენებს ხმის გამოსასვლელს.',
  'core.reason.line_too_slow': 'თქვენი კავშირი ზედმეტად ნელია ამ ვერსიისთვის.',
  'core.reason.system_says_smooth': 'კარგად უკრავს.',
  'core.reason.system_says_yes': 'გახსნა შეიძლება.',
  'core.reason.system_says_rough': 'უკრავს, მაგრამ შეიძლება ჩაიჭედოს.',
  'core.reason.no_decoder_chip': 'უკრავს ვიდეო-ჩიპის გარეშე, ამიტომ შეიძლება ჩაიჭედოს.',
  'core.reason.measured_smooth': 'ადრე კარგად უკრავდა ამ მოწყობილობაზე.',
  'core.reason.measured_dropped_frames': 'ადრე ჩაიჭედებოდა ამ მოწყობილობაზე.',
  'core.reason.screen_shows_range': 'ეკრანი აჩვენებს ისე, როგორც არის.',
  'core.reason.screen_shows_base_range': 'ეკრანი აჩვენებს ამ HDR ვიდეოს დამატებითი მონაცემების გარეშე.',
  'core.reason.screen_range_mapped': 'HDR ნაჩვენებია როგორც ჩვეულებრივი ფერები.',
  'core.reason.output_plays': 'ხმა უკრავს.',
  'core.reason.output_passthrough': 'ხმა გადის შეუცვლელად თქვენს რესივერში.',
  'core.reason.output_bit_perfect': 'ხმა სრულიად არ იცვლება.',
  'core.reason.output_resampled': 'ხმა გადაიყვანება სხვა სემპლირების სიხშირეზე.',
  'core.reason.output_downmixed': 'სარაუნდი უკრავს ნაკლები არხით.',
  'core.reason.line_fits': 'თქვენი კავშირი საკმარისად სწრაფია.',
  'core.reason.system_no_answer': 'მოწყობილობამ არ უპასუხა. ვცდით.',
  'core.reason.system_unreliable': 'მოწყობილობის პასუხს ვერ ვენდობით. ვცდით.',
  'core.reason.source_value_missing': 'ამ ფაილის შესახებ ერთი მონაცემი აკლია. ვცდით.',
  'core.reason.line_not_measured': 'კავშირი ჯერ არ არის გაზომილი.',
  'core.reason.network_unreachable': 'სერვერს ვერ მივწვდებით.',
  'core.reason.source_missing': 'ეს ფაილი ახლა სერვერზე არ არის.',
  'core.reason.source_corrupt': 'ეს ფაილი დაზიანებულია.',
  'core.reason.source_protected': 'ეს ფაილი დაცულია კოპირებისგან.',
  'core.reason.access_denied': 'თქვენ არ გაქვთ წვდომა ამაზე.',
  'core.reason.server_error': 'სერვერს პრობლემა აქვს.',
  'core.reason.server_busy': 'სერვერი დაკავებულია სხვა მაყურებლებით.',
  'core.reason.server_cannot_make': 'ეს სერვერი ვერ ქმნის სხვა ვერსიას.',
  'core.reason.offer_stale': 'ფაილი შეიცვალა.',
  'core.reason.stopped_by_user': 'გაჩერდა.',
  'core.reason.engine_failed': 'დამკვრელი ვერ ირთვება.',
  'core.reason.unexplained_error': 'აქ ამის დაკვრა შეუძლებელია.',
  'core.reason.nothing_left': 'ამ კონტენტის არცერთი ვერსია აქ არ უკრავს: {reason}.',
};

export default kaTranslations;
