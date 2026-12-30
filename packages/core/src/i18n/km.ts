// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Khmer core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'km',
 *   translations: {
 *     ...defaultTranslations,
 *     km: kmTranslations,
 *   },
 * });
 */
export const kmTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'គ្មានការតភ្ជាប់អ៊ីនធឺណិត។',
  'core.network.timeout': 'ម៉ាស៊ីនមេឆ្លើយតបយឺតពេក។',
  'core.network.serverError': 'ម៉ាស៊ីនបម្រើមានបញ្ហា។ សូមព្យាយាមម្តងទៀតក្នុងរយៈពេលបន្ដិច។',
  'core.network.notFound': 'មិនអាចរកឃើញខ្លឹមសារនោះ។',
  'core.network.rateLimited': 'ការស្នើសុំច្រើនពេក។ សូមពន្យឺត។',

  // Auth
  'core.auth.unauthenticated': 'សូមចូលម្តងទៀត។',
  'core.auth.forbidden': 'គណនីរបស់អ្នកមិនមានលទ្ធិសម្រាប់ដំណើរការខ្លឹមសារនេះ។',
  'core.auth.refreshFailed': 'មិនអាចឱ្យការងារមានប្រសិទ្ធភាព។ ចូលម្តងទៀត។',

  // Browser policy
  'core.policy.autoplayBlocked': 'ប៉ះឬចុចក្នុងលំហប្រហោងដើម្បីចាប់ផ្តើមលេង។',
  'core.policy.userGestureRequired': 'ប៉ះដើម្បីបង្កើតសម្លេង។',
  'core.policy.pipDenied': 'ឌីអេលពីលើគំនូរមិនត្រូវបានអនុញ្ញាតក្នុងបរិបទនេះ។',
  'core.policy.fullscreenDenied': 'ស្ក្រីនពេញលេញមិនត្រូវបានអនុញ្ញាតក្នុងបរិបទនេះ។',
  'core.policy.wakeLockDenied': 'អេក្រង់អាចងងឹតអំឡុងពេលលេង។',

  // Media
  'core.media.unsupported': 'ឧបករណ៍នេះមិនអាចចាក់ទម្រង់នេះបានទេ។',

  'core.player.problem': 'កម្មវិធីចាក់មានបញ្ហា។',
  'core.subtitles.unavailable': 'មិនមានចំណងជើងរងទេ។',
  'core.cast.stopped': 'ការបញ្ជូនបានឈប់។',
  'core.cast.unavailable': 'មិនអាចបញ្ជូនទៅឧបករណ៍ផ្សេងបានទេ។',
  'core.cast.requestFailed': 'ឧបករណ៍ទទួលមិនអាចបំពេញសំណើនេះបានទេ។',
  'core.lyrics.unavailable': 'មិនមានអត្ថបទចម្រៀងទេ។',
  'core.policy.outputPickUnavailable': 'មិនអាចប្ដូរទិន្នផលសំឡេងលើឧបករណ៍នេះបានទេ។',
  'core.policy.audioOutputBlocked': 'ការប្ដូរឧបករណ៍បញ្ចេញសំឡេងត្រូវបានទប់ស្កាត់។',
  'core.policy.audioOutputPermissionDenied': 'ការស្នើសុំប្រើឧបករណ៍បញ្ចេញសំឡេងនេះត្រូវបានបដិសេធ។',
  'core.policy.audioOutputGone': 'លែងមានឧបករណ៍បញ្ចេញសំឡេងនេះហើយ។',
  'core.policy.audioOutputFailed': 'មិនអាចប្ដូរឧបករណ៍បញ្ចេញសំឡេងបានទេ។',
  'core.policy.audioOutputTimeout': 'ឧបករណ៍បញ្ចេញសំឡេងមិនបានឆ្លើយតបទាន់ពេលទេ។',
  'core.media.video': 'ឧបករណ៍នេះមិនចាក់វីដេអូនេះបានទេ។',
  'core.media.screen': 'អេក្រង់នេះមិនអាចបង្ហាញវីដេអូនេះបានទេ។',
  'core.media.sound': 'ឧបករណ៍នេះមិនចាក់សំឡេងនេះបានទេ។',
  'core.media.output': 'ឧបករណ៍បញ្ចេញសំឡេងរបស់អ្នកមិនទទួលសំឡេងនេះទេ។',
  'core.media.decodeFailed': 'ការលេងបានបរាជ័យ — ប្តូរទៅប្រភពបន្ទាប់។',
  'core.media.allDecodeFailed': 'មិនអាចចាក់វានៅទីនេះបានទេ។',

  // DRM
  'core.drm.outputProtection': 'អេក្រង់របស់អ្នកមិនឆ្លើយតបនឹងតម្រូវការការពារខ្លឹមសារនេះ។',
  'core.drm.licenseFailed': 'មិនអាចទទួលបានលិខិតបង្កើត។',
  'core.drm.keySystemUnsupported': 'ឧបករណ៍នេះមិនអាចចាក់ឯកសារដែលបានការពារបានទេ។',

  // State / dev
  'core.state.queueEmpty': 'គ្មានអ្វីក្នុងជួរ។',
  'core.state.notReady': 'ឧបករណ៍លេងមិនត្រៀមខ្លួនដោះលែង។',

  // A11y announcements
  'core.a11y.playing': 'កំពុងលេង {title}',
  'core.a11y.paused': 'ផ្អាក',
  'core.a11y.stopped': 'ឈប់',
  'core.a11y.seeking': 'ស្វែងរក {time}',
  'core.a11y.trackChange': 'ឥឡូវកំពុងលេង {title}',
  'core.a11y.error': 'មានកំហុសកំឡុងពេលលេង',
  'core.a11y.muted': 'ស្ងាត់',
  'core.a11y.unmuted': 'សម្លេងបើក',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'ការលេងផ្អាក — ផ្ទាំងផ្សេងទៀតកំពុងលេង។',
  'plugin.media-session.unsupported': 'សម្ភារៈលេងប្រព័ន្ធមិនសម្រាប់ក្នុងកម្មវិធីរុករករបស់អ្នក។',

  'core.reason.video_codec_missing': 'ឧបករណ៍នេះមិនអាចចាក់វីដេអូ {codec} បានទេ។',
  'core.reason.sound_codec_missing': 'ឧបករណ៍នេះមិនអាចចាក់សំឡេង {codec} បានទេ។',
  'core.reason.container_unsupported': 'កម្មវិធីចាក់នេះមិនអាចបើកឯកសារ {source} បានទេ។',
  'core.reason.video_profile_unsupported': 'ឧបករណ៍នេះមិនចាក់ {codec} ប្រភេទនេះបានទេ។',
  'core.reason.video_chroma_unsupported': 'ឧបករណ៍នេះមិនបង្ហាញព័ត៌មានពណ៌ {source} បានទេ។',
  'core.reason.video_bit_depth_unsupported': 'វីដេអូមាន {source}-bit។ ឧបករណ៍នេះចាក់បានរហូតដល់ {device}-bit។',
  'core.reason.video_hdr_format_unsupported': 'ឧបករណ៍នេះមិនចាក់ HDR កំណែ {source} បានទេ។',
  'core.reason.video_size_unsupported': 'រូបភាពធំពេកសម្រាប់ឧបករណ៍នេះ។',
  'core.reason.video_frame_rate_unsupported': 'វីដេអូមាន {source} ហ្វ្រេមក្នុងមួយវិនាទី។ ឧបករណ៍នេះចាក់បានរហូតដល់ {device}។',
  'core.reason.video_level_unsupported': 'វីដេអូធ្ងន់ពេកសម្រាប់ឧបករណ៍នេះ។',
  'core.reason.video_bitrate_unsupported': 'វីដេអូមានទិន្នន័យច្រើនជាងឧបករណ៍នេះអាចអាន។',
  'core.reason.video_interlaced_unsupported': 'ឧបករណ៍នេះមិនចាក់វីដេអូ interlaced បានទេ។',
  'core.reason.screen_no_hdr': 'អេក្រង់នេះមិនបង្ហាញ HDR ទេ។',
  'core.reason.screen_hdr_format_unsupported': 'អេក្រង់នេះមិនបង្ហាញ {source} ទេ។',
  'core.reason.sound_version_unsupported': 'ឧបករណ៍នេះមិនចាក់កំណែសំឡេង {codec} នេះបានទេ។',
  'core.reason.sound_channels_unsupported': 'សំឡេងមាន {source} ឆានែល។ ឧបករណ៍នេះចាក់បានរហូតដល់ {device} ឆានែល។',
  'core.reason.sound_sample_rate_unsupported': 'ឧបករណ៍នេះមិនចាក់សំឡេង {source} Hz បានទេ។',
  'core.reason.sound_bit_depth_unsupported': 'ឧបករណ៍នេះមិនចាក់សំឡេង {source}-bit បានទេ។',
  'core.reason.output_passthrough_unsupported': 'ឧបករណ៍បំពងសំឡេង ឬ receiver របស់អ្នកមិនទទួលសំឡេង {source} ទេ។',
  'core.reason.output_channels_unsupported': 'ឧបករណ៍បញ្ចេញសំឡេងរបស់អ្នកទទួលបានរហូតដល់ {device} ឆានែល។',
  'core.reason.output_sample_rate_unsupported': 'ឧបករណ៍បញ្ចេញសំឡេងរបស់អ្នកមិនទទួល {source} Hz ទេ។',
  'core.reason.video_property_unsupported': 'ឧបករណ៍នេះមិនចាក់វីដេអូនេះបានទេ ({property})។',
  'core.reason.screen_property_unsupported': 'អេក្រង់នេះមិនអាចបង្ហាញវីដេអូនេះបានទេ ({property})។',
  'core.reason.sound_property_unsupported': 'ឧបករណ៍នេះមិនចាក់សំឡេងនេះបានទេ ({property})។',
  'core.reason.output_property_unsupported': 'ឧបករណ៍បញ្ចេញសំឡេងរបស់អ្នកមិនទទួលសំឡេងនេះទេ ({property})។',
  'core.reason.container_codec_pair_unsupported': 'កម្មវិធីចាក់នេះមិនចាក់ {codec} ក្នុងប្រភេទឯកសារនេះទេ។',
  'core.reason.video_combination_unsupported': 'ទំហំ និងល្បឿនហ្វ្រេមរួមគ្នាធ្ងន់ពេកសម្រាប់ឧបករណ៍នេះ។',
  'core.reason.sound_combination_unsupported': 'ឧបករណ៍នេះមិនចាក់សំឡេងនេះក្នុងទម្រង់នេះបានទេ។',
  'core.reason.measured_decode_error': 'កំណែនេះបានឈប់នៅលើឧបករណ៍នេះ។',
  'core.reason.measured_black_picture': 'កំណែនេះមិនបានបង្ហាញរូបភាពនៅលើឧបករណ៍នេះទេ។',
  'core.reason.measured_no_sound': 'កំណែនេះមិនបានបញ្ចេញសំឡេងនៅលើឧបករណ៍នេះទេ។',
  'core.reason.device_hot': 'ឧបករណ៍ក្តៅពេកសម្រាប់គុណភាពនេះ។',
  'core.reason.device_busy': 'ឧបករណ៍រវល់ពេកសម្រាប់គុណភាពនេះ។',
  'core.reason.power_saving': 'ការសន្សំថាមពលបើកហើយ។',
  'core.reason.low_memory': 'ឧបករណ៍មានអង្គចងចាំតិច។',
  'core.reason.decoders_in_use': 'កម្មវិធីផ្សេងកំពុងចាក់វីដេអូ។',
  'core.reason.screen_hdcp_missing': 'ខ្សែ ឬអេក្រង់មិនអនុញ្ញាតវីដេអូដែលមានការការពារ។',
  'core.reason.turned_off_by_user': 'ជម្រើសនេះបិទនៅក្នុងការកំណត់។',
  'core.reason.output_in_use': 'កម្មវិធីផ្សេងកំពុងប្រើឧបករណ៍បញ្ចេញសំឡេង។',
  'core.reason.line_too_slow': 'ការតភ្ជាប់របស់អ្នកយឺតពេកសម្រាប់កំណែនេះ។',
  'core.reason.system_says_smooth': 'ចាក់បានល្អ។',
  'core.reason.system_says_yes': 'អាចបើកបានហើយ។',
  'core.reason.system_says_rough': 'ចាក់បាន ប៉ុន្តែអាចលោត។',
  'core.reason.no_decoder_chip': 'ចាក់បានដោយគ្មានឈីបវីដេអូ ដូច្នេះអាចលោត។',
  'core.reason.measured_smooth': 'មុននេះបានចាក់ល្អនៅលើឧបករណ៍នេះ។',
  'core.reason.measured_dropped_frames': 'មុននេះបានលោតនៅលើឧបករណ៍នេះ។',
  'core.reason.screen_shows_range': 'អេក្រង់បង្ហាញវាតាមដែលវាជា។',
  'core.reason.screen_shows_base_range': 'អេក្រង់បង្ហាញវីដេអូ HDR នេះដោយគ្មានទិន្នន័យបន្ថែម។',
  'core.reason.screen_range_mapped': 'HDR ត្រូវបានបង្ហាញជាពណ៌ធម្មតា។',
  'core.reason.output_plays': 'សំឡេងកំពុងចាក់។',
  'core.reason.output_passthrough': 'សំឡេងទៅកាន់ receiver របស់អ្នកដោយមិនបានផ្លាស់ប្តូរ។',
  'core.reason.output_bit_perfect': 'សំឡេងមិនត្រូវបានផ្លាស់ប្តូរទាល់តែសោះ។',
  'core.reason.output_resampled': 'សំឡេងត្រូវបានបំប្លែងទៅអត្រាគំរូផ្សេង។',
  'core.reason.output_downmixed': 'Surround ត្រូវបានចាក់ដោយឆានែលតិចជាង។',
  'core.reason.line_fits': 'ការតភ្ជាប់របស់អ្នកលឿនគ្រប់គ្រាន់។',
  'core.reason.system_no_answer': 'ឧបករណ៍មិនបានឆ្លើយតប។ យើងនឹងសាកល្បងម្តងទៀត។',
  'core.reason.system_unreliable': 'ចម្លើយរបស់ឧបករណ៍មិនអាចទុកចិត្តបានទេ។ យើងនឹងសាកល្បងម្តងទៀត។',
  'core.reason.source_value_missing': 'ព័ត៌មានមួយអំពីឯកសារនេះបាត់។ យើងនឹងសាកល្បងម្តងទៀត។',
  'core.reason.line_not_measured': 'ការតភ្ជាប់មិនទាន់បានវាស់។',
  'core.reason.network_unreachable': 'មិនអាចទាក់ទងម៉ាស៊ីនបម្រើបានទេ។',
  'core.reason.source_missing': 'ឯកសារនេះមិននៅលើម៉ាស៊ីនបម្រើឥឡូវនេះទេ។',
  'core.reason.source_corrupt': 'ឯកសារនេះខូច។',
  'core.reason.source_protected': 'ឯកសារនេះត្រូវបានការពារការចម្លង។',
  'core.reason.access_denied': 'អ្នកមិនមានសិទ្ធិចូលទៅកាន់នេះទេ។',
  'core.reason.server_error': 'ម៉ាស៊ីនមេមានបញ្ហា។',
  'core.reason.server_busy': 'ម៉ាស៊ីនបម្រើកំពុងរវល់ជាមួយអ្នកមើលដទៃ។',
  'core.reason.server_cannot_make': 'ម៉ាស៊ីនបម្រើនេះមិនអាចបង្កើតកំណែផ្សេងបានទេ។',
  'core.reason.offer_stale': 'ឯកសារបានផ្លាស់ប្តូរ។',
  'core.reason.stopped_by_user': 'បានឈប់។',
  'core.reason.engine_failed': 'កម្មវិធីចាក់មិនអាចចាប់ផ្តើមបានទេ។',
  'core.reason.unexplained_error': 'មិនអាចចាក់វានៅទីនេះបានទេ។',
  'core.reason.nothing_left': 'គ្មានកំណែណាមួយនៃរឿងនេះចាក់នៅទីនេះបានទេ: {reason}។',
};

export default kmTranslations;
