// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Armenian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'hy',
 *   translations: {
 *     ...defaultTranslations,
 *     hy: hyTranslations,
 *   },
 * });
 */
export const hyTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Ինտերնետի միացում չկա.',
  'core.network.timeout': 'Սերվերը շատ ուշ է պատասխանում:',
  'core.network.serverError': 'Սերվերն ունի խնդիրներ: Փորձեք կրկին մի պահ:',
  'core.network.notFound': 'Այդ բովանդակությունը գտնել չէր հաջողվել:',
  'core.network.rateLimited': 'Շատ կբերանքներ: Խնդրում եմ, դանդաղեցրեք:',

  // Auth
  'core.auth.unauthenticated': 'Նորից մուտք գործեք:',
  'core.auth.forbidden': 'Ձեր հաշիվն այս բովանդակությունը մուտք չունի:',
  'core.auth.refreshFailed': 'Ձեր հանդիսավորմունքը թարմացնել չէր հաջողվել: Վերից մուտք գործեք:',

  // Browser policy
  'core.policy.autoplayBlocked': 'Հպեք կամ սեղմեք ցանկացած տեղ վերածնունցման սկսելու համար:',
  'core.policy.userGestureRequired': 'Հպեք ձայնն միացնելու համար:',
  'core.policy.pipDenied': 'Պատկերը պատկերում արգելված է այս համատեքստում:',
  'core.policy.fullscreenDenied': 'Լիաեկրան արգելված է այս համատեքստում:',
  'core.policy.wakeLockDenied': 'Էկրանը կարող է մութ պահել վերածնունցման ընթացքում:',

  // Media
  'core.media.unsupported': 'Այս սարքը չի աջակցում այս ձևաչափին:',

  'core.player.problem': 'Նվագարկիչը խնդիր ունի:',
  'core.subtitles.unavailable': 'Ենթագրերը հասանելի չեն:',
  'core.cast.stopped': 'Փոխանցումը դադարել է:',
  'core.cast.unavailable': 'Այլ սարքի փոխանցումը հասանելի չէ:',
  'core.cast.requestFailed': 'Ընդունող սարքը չի կարող կատարել այս հարցումը:',
  'core.lyrics.unavailable': 'Երգի բառերը հասանելի չեն:',
  'core.policy.outputPickUnavailable': 'Այս սարքում ձայնի ելքը հնարավոր չէ փոխել:',
  'core.policy.audioOutputBlocked': 'Ձայնի ելքի փոփոխությունն արգելափակվել է։',
  'core.policy.audioOutputPermissionDenied': 'Ձայնի այս ելքն օգտագործելու թույլտվությունը մերժվել է։',
  'core.policy.audioOutputGone': 'Ձայնի այս ելքն այլևս հասանելի չէ։',
  'core.policy.audioOutputFailed': 'Չհաջողվեց փոխել ձայնի ելքը։',
  'core.policy.audioOutputTimeout': 'Ձայնի ելքը ժամանակին չարձագանքեց։',
  'core.media.video': 'Այս սարքը չի նվագարկում այս տեսանյութը:',
  'core.media.screen': 'Այս էկրանը չի կարող ցուցադրել այս տեսանյութը:',
  'core.media.sound': 'Այս սարքը չի նվագարկում այս ձայնը:',
  'core.media.output': 'Ձեր ձայնի ելքն այս ձայնը չի ընդունում:',
  'core.media.decodeFailed': 'Վերածնունցումն ձախողվել է — հանդուրժեցում հաջորդ հասանելի աղբյուրին:',
  'core.media.allDecodeFailed': 'Սա այստեղ հնարավոր չէ նվագարկել:',

  // DRM
  'core.drm.outputProtection': 'Ձեր ցուցադրումը չի համապատասխանում այս բովանդակության պաշտպանման պահանջներին:',
  'core.drm.licenseFailed': 'Այս բովանդակության լիցենզիա ստանալու չհաջողվեց:',
  'core.drm.keySystemUnsupported': 'Այս սարքը չի նվագարկում պաշտպանված ֆայլեր:',

  // State / dev
  'core.state.queueEmpty': 'Հերթում ոչ մի բան չկա:',
  'core.state.notReady': 'Վերածնունցիչը դեռ պատրաստ չէ:',

  // A11y announcements
  'core.a11y.playing': '{title} վերածնունցում',
  'core.a11y.paused': 'Դադարեցված',
  'core.a11y.stopped': 'Կանգ',
  'core.a11y.seeking': 'Որոնում {time}',
  'core.a11y.trackChange': 'Այժմ {title} վերածնունցում',
  'core.a11y.error': 'Սխալ է տեղի ունեցել վերածնունցման ընթացքում',
  'core.a11y.muted': 'Լուռ',
  'core.a11y.unmuted': 'Ձայն միացված',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Վերածնունցումը դադարեցված է — այժմ այլ ներդիր վերածնունցում է:',
  'plugin.media-session.unsupported': 'ՕՀ մեդիա վերահսկողները հասանելի չեն այս դիտարկիչում:',

  // Պատճառներ՝ սարք և էկրան
  'core.reason.video_codec_missing': 'Այս սարքը չի կարող նվագարկել {codec} տեսանյութ:',
  'core.reason.sound_codec_missing': 'Այս սարքը չի կարող նվագարկել {codec} ձայն:',
  'core.reason.container_unsupported': 'Այս նվագարկիչը չի բացում {source} ֆայլերը:',
  'core.reason.video_profile_unsupported': 'Այս սարքը չի նվագարկում այս տեսակի {codec}-ը:',
  'core.reason.video_chroma_unsupported': 'Այս սարքը չի ցուցադրում {source} գունային մանրամասները:',
  'core.reason.video_bit_depth_unsupported': 'Տեսանյութը {source}-բիթ է: Այս սարքը նվագարկում է մինչև {device}-բիթ:',
  'core.reason.video_hdr_format_unsupported': 'Այս սարքը չի նվագարկում {source} HDR տարբերակը:',
  'core.reason.video_size_unsupported': 'Պատկերը չափազանց մեծ է այս սարքի համար:',
  'core.reason.video_frame_rate_unsupported': 'Տեսանյութն ունի վայրկյանում {source} կադր: Այս սարքը նվագարկում է մինչև {device}:',
  'core.reason.video_level_unsupported': 'Տեսանյութը չափազանց ծանրաբեռնված է այս սարքի համար:',
  'core.reason.video_bitrate_unsupported': 'Տեսանյութը ավելի շատ տվյալ ունի, քան այս սարքը կարող է կարդալ:',
  'core.reason.video_interlaced_unsupported': 'Այս սարքը չի նվագարկում լայնաշերտ տեսանյութ:',
  'core.reason.screen_no_hdr': 'Այս էկրանը HDR չի ցուցադրում:',
  'core.reason.screen_hdr_format_unsupported': 'Այս էկրանը չի ցուցադրում {source}:',
  'core.reason.sound_version_unsupported': 'Այս սարքը չի նվագարկում {codec} ձայնի այս տարբերակը:',
  'core.reason.sound_channels_unsupported': 'Ձայնն ունի {source} ալիք: Այս սարքը նվագարկում է մինչև {device}:',
  'core.reason.sound_sample_rate_unsupported': 'Այս սարքը չի նվագարկում {source} Հց ձայն:',
  'core.reason.sound_bit_depth_unsupported': 'Այս սարքը չի նվագարկում {source}-բիթ ձայն:',
  'core.reason.output_passthrough_unsupported': 'Ձեր բարձրախոսը կամ ընդունիչը չի ընդունում {source} ձայն:',
  'core.reason.output_channels_unsupported': 'Ձեր ձայնի ելքն ընդունում է մինչև {device} ալիք:',
  'core.reason.output_sample_rate_unsupported': 'Ձեր ձայնի ելքն չի ընդունում {source} Հց:',
  'core.reason.video_property_unsupported': 'Այս սարքը չի նվագարկում այս տեսանյութը ({property}):',
  'core.reason.screen_property_unsupported': 'Այս էկրանը չի կարող ցուցադրել այս տեսանյութը ({property}):',
  'core.reason.sound_property_unsupported': 'Այս սարքը չի նվագարկում այս ձայնը ({property}):',
  'core.reason.output_property_unsupported': 'Ձեր ձայնի ելքն այս ձայնը չի ընդունում ({property}):',
  'core.reason.container_codec_pair_unsupported': 'Այս նվագարկիչը չի նվագարկում {codec} այս տեսակի ֆայլում:',
  'core.reason.video_combination_unsupported': 'Այս չափն ու կադրերի արագությունը միասին չափազանց շատ են այս սարքի համար:',
  'core.reason.sound_combination_unsupported': 'Այս սարքը չի նվագարկում այս ձայնը այս ձևով:',

  // Պատճառներ՝ չափված այս սարքում
  'core.reason.measured_decode_error': 'Այս տարբերակը կանգ առավ այս սարքում:',
  'core.reason.measured_black_picture': 'Այս տարբերակը պատկեր չցուցադրեց այս սարքում:',
  'core.reason.measured_no_sound': 'Այս տարբերակը ձայն չտվեց այս սարքում:',

  // Պատճառներ՝ հիմա
  'core.reason.device_hot': 'Սարքը չափազանց տաք է այս որակի համար:',
  'core.reason.device_busy': 'Սարքը չափազանց զբաղված է այս որակի համար:',
  'core.reason.power_saving': 'Էներգախնայողությունը միացված է:',
  'core.reason.low_memory': 'Սարքում հիշողությունը քիչ է:',
  'core.reason.decoders_in_use': 'Մեկ այլ հավելված տեսանյութ է նվագարկում:',
  'core.reason.screen_hdcp_missing': 'Լարը կամ էկրանը պաշտպանված տեսանյութի թույլ չեն տալիս:',
  'core.reason.turned_off_by_user': 'Սա անջատված է կարգավորումներում:',
  'core.reason.output_in_use': 'Մեկ ուրիշ հավելված օգտագործում է ձայնի ելքը:',
  'core.reason.line_too_slow': 'Ձեր կապը դանդաղ է այս տարբերակի համար:',

  // Պատճառներ՝ ինչ կարող է աշխատել
  'core.reason.system_says_smooth': 'Լավ է նվագարկվում:',
  'core.reason.system_says_yes': 'Կարող է բացվել:',
  'core.reason.system_says_rough': 'Նվագարկվում է, բայց կարող է կտրտվել:',
  'core.reason.no_decoder_chip': 'Նվագարկվում է առանց տեսաչիպի, ուստի կարող է կտրտվել:',
  'core.reason.measured_smooth': 'Նախկինում լավ էր նվագարկվում այս սարքում:',
  'core.reason.measured_dropped_frames': 'Նախկինում կտրտվում էր այս սարքում:',
  'core.reason.screen_shows_range': 'Էկրանը ցուցադրում է այն այնպես, ինչպիսին կա:',
  'core.reason.screen_shows_base_range': 'Էկրանը ցուցադրում է այս HDR տեսանյութը առանց լրացուցիչ տվյալների:',
  'core.reason.screen_range_mapped': 'HDR-ը ցուցադրվում է որպես սովորական գույն:',
  'core.reason.output_plays': 'Ձայնը նվագարկվում է:',
  'core.reason.output_passthrough': 'Ձայնը փոփոխության չենթարկված հասնում է ձեր ընդունիչին:',
  'core.reason.output_bit_perfect': 'Ձայնը բոլորովին չի փոխվում:',
  'core.reason.output_resampled': 'Ձայնը վերածվում է նմուշառման այլ հաճախականության:',
  'core.reason.output_downmixed': 'Սրաունդը նվագարկվում է ավելի քիչ ալիքներով:',
  'core.reason.line_fits': 'Ձեր կապն այնքան արագ է, որքան պետք է:',

  // Պատճառներ՝ անհայտ
  'core.reason.system_no_answer': 'Սարքը պատասխան չտվեց: Նորից փորձում ենք:',
  'core.reason.system_unreliable': 'Սարքի պատասխանին հնարավոր չէ վստահել: Նորից փորձում ենք:',
  'core.reason.source_value_missing': 'Այս ֆայլի մասին տվյալ բացակայում է: Նորից փորձում ենք:',
  'core.reason.line_not_measured': 'Կապը դեռ չի չափվել:',

  // Պատճառներ՝ սերվեր և ֆայլ
  'core.reason.network_unreachable': 'Սերվերին հասանելի չէ:',
  'core.reason.source_missing': 'Այս ֆայլն այժմ սերվերում չէ:',
  'core.reason.source_corrupt': 'Այս ֆայլը վնասված է:',
  'core.reason.source_protected': 'Այս ֆայլը պաշտպանված է պատճենահանումից:',
  'core.reason.access_denied': 'Դուք դրան մուտք չունեք:',
  'core.reason.server_error': 'Սերվերը խնդիր ունի:',
  'core.reason.server_busy': 'Սերվերը զբաղված է այլ դիտողներով:',
  'core.reason.server_cannot_make': 'Այս սերվերը չի կարող ևս մեկ տարբերակ պատրաստել:',
  'core.reason.offer_stale': 'Ֆայլը փոխվել է:',
  'core.reason.stopped_by_user': 'Կանգնեցված:',
  'core.reason.engine_failed': 'Նվագարկիչը չի գործարկվում:',
  'core.reason.unexplained_error': 'Սա այստեղ հնարավոր չէ նվագարկել:',
  'core.reason.nothing_left': 'Սրա ոչ մի տարբերակ այստեղ չի նվագարկվում: {reason}:',
};

export default hyTranslations;
