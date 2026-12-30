// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Lao core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'lo',
 *   translations: {
 *     ...defaultTranslations,
 *     lo: loTranslations,
 *   },
 * });
 */
export const loTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'ບໍ່ມີການເຊື່ອມຕໍ່ອິນເຕີເນັດ.',
  'core.network.timeout': 'ເຊີບເວີຕອບຊ້າເກີນໄປ.',
  'core.network.serverError': 'ເຊີບເວີມີບັນຫາ. ລອງໃຫມ່ເປັນເວລາໜ້ອຍ.',
  'core.network.notFound': 'ບໍ່ພົບເນື້ອຫາດັ່ງກ່າວ.',
  'core.network.rateLimited': 'ຮ້ອງຂໍຫຼາຍເກີນໄປ. ກະລຸນາຊ້າລົງ.',

  // Auth
  'core.auth.unauthenticated': 'ກະລຸນາເຂົ້າລະບົບອີກຄັ້ງ.',
  'core.auth.forbidden': 'ບັນຊີຂອງທ່ານບໍ່ມີສິດເຂົ້າເຖິງເນື້ອຫານີ້.',
  'core.auth.refreshFailed': 'ບໍ່ສາມາດຣີເຟຣຊເຊສຊັນຂອງທ່ານໄດ້. ເຂົ້າສູ່ລະບົບຄືນໃໝ່.',

  // Browser policy
  'core.policy.autoplayBlocked': 'ແຕະ ຫຼື ຄລິກຢູ່ໃດກໍ່ໄດ້ເພື່ອເລີ່ມຕົ້ນການຫລິ້ນ.',
  'core.policy.userGestureRequired': 'ແຕະເພື່ອເປີດໃຊ້ສຽງ.',
  'core.policy.pipDenied': 'ຮູບໃນຮູບບໍ່ຖືກອະນຸຍາດໃນສະພາບແວດລ້ອມນີ້.',
  'core.policy.fullscreenDenied': 'ເต็ມໜ້າຈໍບໍ່ຖືກອະນຸຍາດໃນສະພາບແວດລ້ອມນີ້.',
  'core.policy.wakeLockDenied': 'ໜ້າຈໍອາດມືດລົງໃນລະຫວ່າງການຫລິ້ນ.',

  // Media
  'core.media.unsupported': 'ອຸປະກອນນີ້ຫຼິ້ນຮູບແບບນີ້ບໍ່ໄດ້.',

  'core.player.problem': 'ເຄື່ອງຫຼິ້ນມີບັນຫາ.',
  'core.subtitles.unavailable': 'ບໍ່ມີຄຳບັນຍາຍ.',
  'core.cast.stopped': 'ການສົ່ງໄປອຸປະກອນອື່ນຢຸດແລ້ວ.',
  'core.cast.unavailable': 'ບໍ່ສາມາດສົ່ງໄປອຸປະກອນອື່ນໄດ້.',
  'core.cast.requestFailed': 'ອຸປະກອນຮັບບໍ່ສາມາດດຳເນີນຄຳຂໍນີ້ສຳເລັດ.',
  'core.lyrics.unavailable': 'ບໍ່ມີເນື້ອເພງ.',
  'core.policy.outputPickUnavailable': 'ບໍ່ສາມາດປ່ຽນຊ່ອງສຽງອອກໃນອຸປະກອນນີ້ໄດ້.',
  'core.policy.audioOutputBlocked': 'ການປ່ຽນອຸປະກອນສົ່ງສຽງຖືກບລັອກ.',
  'core.policy.audioOutputPermissionDenied': 'ບໍ່ໄດ້ຮັບອະນຸຍາດໃຫ້ໃຊ້ອຸປະກອນສົ່ງສຽງນີ້.',
  'core.policy.audioOutputGone': 'ອຸປະກອນສົ່ງສຽງນີ້ບໍ່ພ້ອມໃຊ້ແລ້ວ.',
  'core.policy.audioOutputFailed': 'ປ່ຽນອຸປະກອນສົ່ງສຽງບໍ່ສຳເລັດ.',
  'core.policy.audioOutputTimeout': 'ອຸປະກອນສົ່ງສຽງບໍ່ຕອບສະໜອງທັນເວລາ.',
  'core.media.video': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນວິດີໂອນີ້ໄດ້.',
  'core.media.screen': 'ໜ້າຈໍນີ້ບໍ່ສາມາດສະແດງວິດີໂອນີ້ໄດ້.',
  'core.media.sound': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນສຽງນີ້ໄດ້.',
  'core.media.output': 'ການສົ່ງອອກສຽງຂອງທ່ານບໍ່ຮັບສຽງນີ້.',
  'core.media.decodeFailed': 'ການຫລິ້ນລົ້ມເຫລວ — ກະเພາະສະພາບຕໍ່ໄປທີ່ມີຢູ່.',
  'core.media.allDecodeFailed': 'ບໍ່ສາມາດຫຼິ້ນອັນນີ້ຢູ່ນີ້ໄດ້.',

  // DRM
  'core.drm.outputProtection': 'ຈໍສະສະແຫຼງຂອງທ່ານບໍ່ຕອບສະຫນອງຄວາມຕ້ອງການການປົກປ້ອງສໍາລັບເນື້ອຫາເນື້ອນີ້.',
  'core.drm.licenseFailed': 'ບໍ່ສາມາດໄດ້ໃບອະນຸຍາດສໍາລັບເນື້ອຫາເນື້ອນີ້.',
  'core.drm.keySystemUnsupported': 'ອຸປະກອນນີ້ຫຼິ້ນໄຟລ໌ທີ່ມີການປ້ອງກັນບໍ່ໄດ້.',

  // State / dev
  'core.state.queueEmpty': 'ບໍ່ມີຫຍັງໃນຄິວ.',
  'core.state.notReady': 'ຜູ້ຫລິ້ນຍັງບໍ່ພ້ອມ.',

  // A11y announcements
  'core.a11y.playing': 'ກຳລັງຫລິ້ນ {title}',
  'core.a11y.paused': 'ชั່วชี่',
  'core.a11y.stopped': '停止',
  'core.a11y.seeking': 'ກຳລັງຊອກຫາ {time}',
  'core.a11y.trackChange': 'ຕອນນີ້ກຳລັງຫລິ້ນ {title}',
  'core.a11y.error': 'ມີຂໍ້ຜິດພາດເກີດຂື້ນໃນລະຫວ່າງການຫລິ້ນ',
  'core.a11y.muted': 'ສະກັດສຽງ',
  'core.a11y.unmuted': 'ສຽງເປີດ',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'ການຫລິ້ນได້ຢຸດຊั່ວຄາວ — ແຖບອື່ນຕອນນີ້ກຳລັງຫລິ້ນ.',
  'plugin.media-session.unsupported': 'ການຄວບຄຸມສື່ OS ບໍ່ສາມາດໃຊ້ໄດ້ໃນບຣາວເຊີນີ້.',

  'core.reason.video_codec_missing': 'ອຸປະກອນນີ້ບໍ່ສາມາດຫຼິ້ນວິດີໂອ {codec} ໄດ້.',
  'core.reason.sound_codec_missing': 'ອຸປະກອນນີ້ບໍ່ສາມາດຫຼິ້ນສຽງ {codec} ໄດ້.',
  'core.reason.container_unsupported': 'ໂປຣແກຣມຫຼິ້ນນີ້ບໍ່ເປີດໄຟລ໌ {source} ໄດ້.',
  'core.reason.video_profile_unsupported': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນ {codec} ແບບນີ້ໄດ້.',
  'core.reason.video_chroma_unsupported': 'ອຸປະກອນນີ້ບໍ່ສະແດງລາຍລະອຽດສີ {source} ໄດ້.',
  'core.reason.video_bit_depth_unsupported': 'ວິດີໂອເປັນ {source}-bit. ອຸປະກອນນີ້ຫຼິ້ນໄດ້ເຖິງ {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນ HDR ເວີຊັນ {source} ໄດ້.',
  'core.reason.video_size_unsupported': 'ພາບໃຫຍ່ເກີນໄປສຳລັບອຸປະກອນນີ້.',
  'core.reason.video_frame_rate_unsupported': 'ວິດີໂອມີ {source} ເຟຣມຕໍ່ວິນາທີ. ອຸປະກອນນີ້ຫຼິ້ນໄດ້ເຖິງ {device}.',
  'core.reason.video_level_unsupported': 'ວິດີໂອໜັກເກີນໄປສຳລັບອຸປະກອນນີ້.',
  'core.reason.video_bitrate_unsupported': 'ວິດີໂອມີຂໍ້ມູນຫຼາຍກວ່າທີ່ອຸປະກອນນີ້ອ່ານໄດ້.',
  'core.reason.video_interlaced_unsupported': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນວິດີໂອ interlaced ໄດ້.',
  'core.reason.screen_no_hdr': 'ໜ້າຈໍນີ້ບໍ່ສະແດງ HDR.',
  'core.reason.screen_hdr_format_unsupported': 'ໜ້າຈໍນີ້ບໍ່ສະແດງ {source}.',
  'core.reason.sound_version_unsupported': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນເວີຊັນສຽງ {codec} ນີ້ໄດ້.',
  'core.reason.sound_channels_unsupported': 'ສຽງມີ {source} ຊ່ອງ. ອຸປະກອນນີ້ຫຼິ້ນໄດ້ເຖິງ {device} ຊ່ອງ.',
  'core.reason.sound_sample_rate_unsupported': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນສຽງ {source} Hz ໄດ້.',
  'core.reason.sound_bit_depth_unsupported': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນສຽງ {source}-bit ໄດ້.',
  'core.reason.output_passthrough_unsupported': 'ລຳໂພງ ຫຼື receiver ຂອງທ່ານບໍ່ຮັບສຽງ {source}.',
  'core.reason.output_channels_unsupported': 'ການສົ່ງອອກສຽງຂອງທ່ານຮັບໄດ້ເຖິງ {device} ຊ່ອງ.',
  'core.reason.output_sample_rate_unsupported': 'ການສົ່ງອອກສຽງຂອງທ່ານບໍ່ຮັບ {source} Hz.',
  'core.reason.video_property_unsupported': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນວິດີໂອນີ້ໄດ້ ({property}).',
  'core.reason.screen_property_unsupported': 'ໜ້າຈໍນີ້ບໍ່ສາມາດສະແດງວິດີໂອນີ້ໄດ້ ({property}).',
  'core.reason.sound_property_unsupported': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນສຽງນີ້ໄດ້ ({property}).',
  'core.reason.output_property_unsupported': 'ການສົ່ງອອກສຽງຂອງທ່ານບໍ່ຮັບສຽງນີ້ ({property}).',
  'core.reason.container_codec_pair_unsupported': 'ໂປຣແກຣມຫຼິ້ນນີ້ບໍ່ຫຼິ້ນ {codec} ໃນໄຟລ໌ແບບນີ້ໄດ້.',
  'core.reason.video_combination_unsupported': 'ຂະໜາດ ແລະ ເຟຣມເຣດນີ້ລວມກັນເກີນໄປສຳລັບອຸປະກອນນີ້.',
  'core.reason.sound_combination_unsupported': 'ອຸປະກອນນີ້ບໍ່ຫຼິ້ນສຽງນີ້ໃນຮູບແບບນີ້ໄດ້.',
  'core.reason.measured_decode_error': 'ເວີຊັນນີ້ຢຸດເຊົາເທິງອຸປະກອນນີ້.',
  'core.reason.measured_black_picture': 'ເວີຊັນນີ້ບໍ່ສະແດງພາບເທິງອຸປະກອນນີ້.',
  'core.reason.measured_no_sound': 'ເວີຊັນນີ້ບໍ່ມີສຽງເທິງອຸປະກອນນີ້.',
  'core.reason.device_hot': 'ອຸປະກອນຮ້ອນເກີນໄປສຳລັບຄຸນນະພາບນີ້.',
  'core.reason.device_busy': 'ອຸປະກອນຍຸ່ງເກີນໄປສຳລັບຄຸນນະພາບນີ້.',
  'core.reason.power_saving': 'ໂໝດປະຢັດພະລັງງານເປີດຢູ່.',
  'core.reason.low_memory': 'ອຸປະກອນມີໜ່ວຍຄວາມຈຳໜ້ອຍ.',
  'core.reason.decoders_in_use': 'ແອັບອື່ນກຳລັງຫຼິ້ນວິດີໂອ.',
  'core.reason.screen_hdcp_missing': 'ສາຍ ຫຼື ໜ້າຈໍບໍ່ອະນຸຍາດວິດີໂອທີ່ມີການປ້ອງກັນ.',
  'core.reason.turned_off_by_user': 'ຕົວເລືອກນີ້ປິດຢູ່ໃນການຕັ້ງຄ່າ.',
  'core.reason.output_in_use': 'ແອັບອື່ນກຳລັງໃຊ້ການສົ່ງອອກສຽງ.',
  'core.reason.line_too_slow': 'ການເຊື່ອມຕໍ່ຂອງທ່ານຊ້າເກີນໄປສຳລັບເວີຊັນນີ້.',
  'core.reason.system_says_smooth': 'ຫຼິ້ນໄດ້ດີ.',
  'core.reason.system_says_yes': 'ເປີດໄດ້.',
  'core.reason.system_says_rough': 'ຫຼິ້ນໄດ້ ແຕ່ອາດກະຕຸກ.',
  'core.reason.no_decoder_chip': 'ຫຼິ້ນໄດ້ໂດຍບໍ່ມີຊິບວິດີໂອ ດັ່ງນັ້ນອາດກະຕຸກ.',
  'core.reason.measured_smooth': 'ກ່ອນນີ້ຫຼິ້ນໄດ້ດີເທິງອຸປະກອນນີ້.',
  'core.reason.measured_dropped_frames': 'ກ່ອນນີ້ເຄີຍກະຕຸກເທິງອຸປະກອນນີ້.',
  'core.reason.screen_shows_range': 'ໜ້າຈໍສະແດງຕາມທີ່ມັນເປັນ.',
  'core.reason.screen_shows_base_range': 'ໜ້າຈໍສະແດງວິດີໂອ HDR ນີ້ໂດຍບໍ່ມີຂໍ້ມູນເພີ່ມເຕີມ.',
  'core.reason.screen_range_mapped': 'HDR ຖືກສະແດງເປັນສີປົກກະຕິ.',
  'core.reason.output_plays': 'ສຽງກຳລັງຫຼິ້ນ.',
  'core.reason.output_passthrough': 'ສຽງໄປຫາ receiver ຂອງທ່ານໂດຍບໍ່ປ່ຽນແປງ.',
  'core.reason.output_bit_perfect': 'ສຽງບໍ່ຖືກປ່ຽນແປງເລີຍ.',
  'core.reason.output_resampled': 'ສຽງຖືກປ່ຽນເປັນອັດຕາສຽງຕົວຢ່າງອື່ນ.',
  'core.reason.output_downmixed': 'Surround ຫຼິ້ນດ້ວຍຊ່ອງໜ້ອຍກວ່າ.',
  'core.reason.line_fits': 'ການເຊື່ອມຕໍ່ຂອງທ່ານໄວພໍແລ້ວ.',
  'core.reason.system_no_answer': 'ອຸປະກອນບໍ່ຕອບ. ພວກເຮົາຈະລອງອີກ.',
  'core.reason.system_unreliable': 'ບໍ່ສາມາດເຊື່ອຄຳຕອບຂອງອຸປະກອນໄດ້. ພວກເຮົາຈະລອງອີກ.',
  'core.reason.source_value_missing': 'ຂໍ້ມູນບາງຢ່າງກ່ຽວກັບໄຟລ໌ນີ້ຫາຍໄປ. ພວກເຮົາຈະລອງອີກ.',
  'core.reason.line_not_measured': 'ການເຊື່ອມຕໍ່ຍັງບໍ່ໄດ້ວັດ.',
  'core.reason.network_unreachable': 'ບໍ່ສາມາດເຂົ້າເຖິງເຊີບເວີໄດ້.',
  'core.reason.source_missing': 'ໄຟລ໌ນີ້ບໍ່ຢູ່ເທິງເຊີບເວີໃນຕອນນີ້.',
  'core.reason.source_corrupt': 'ໄຟລ໌ນີ້ເສຍຫາຍ.',
  'core.reason.source_protected': 'ໄຟລ໌ນີ້ຖືກປ້ອງກັນການຄັດລອກ.',
  'core.reason.access_denied': 'ທ່ານບໍ່ມີສິດເຂົ້າເຖິງສິ່ງນີ້.',
  'core.reason.server_error': 'ເຊີບເວີມີບັນຫາ.',
  'core.reason.server_busy': 'ເຊີບເວີກຳລັງຍຸ່ງກັບຜູ້ຊົມຄົນອື່ນ.',
  'core.reason.server_cannot_make': 'ເຊີບເວີນີ້ບໍ່ສາມາດສ້າງເວີຊັນອື່ນໄດ້.',
  'core.reason.offer_stale': 'ໄຟລ໌ມີການປ່ຽນແປງ.',
  'core.reason.stopped_by_user': 'ຢຸດແລ້ວ.',
  'core.reason.engine_failed': 'ເຄື່ອງຫຼິ້ນເລີ່ມບໍ່ໄດ້.',
  'core.reason.unexplained_error': 'ບໍ່ສາມາດຫຼິ້ນອັນນີ້ຢູ່ນີ້ໄດ້.',
  'core.reason.nothing_left': 'ບໍ່ມີເວີຊັນໃດຂອງເນື້ອຫານີ້ຫຼິ້ນໄດ້ທີ່ນີ້: {reason}.',
};

export default loTranslations;
