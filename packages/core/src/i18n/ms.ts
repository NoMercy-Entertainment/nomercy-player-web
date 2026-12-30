// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Malay core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ms',
 *   translations: {
 *     ...defaultTranslations,
 *     ms: msTranslations,
 *   },
 * });
 */
export const msTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Tiada sambungan Internet.',
  'core.network.timeout': 'Pelayan mengambil masa terlalu lama untuk membalas.',
  'core.network.serverError': 'Pelayan mempunyai masalah. Cuba lagi dalam seketika.',
  'core.network.notFound': 'Kandungan itu tidak dapat ditemui.',
  'core.network.rateLimited': 'Terlalu banyak permintaan. Sila perlahan.',

  // Auth
  'core.auth.unauthenticated': 'Sila log masuk semula.',
  'core.auth.forbidden': 'Akaun anda tidak mempunyai akses ke kandungan ini.',
  'core.auth.refreshFailed': 'Tidak dapat menyegarkan sesi anda. Daftar masuk lagi.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Sentuh atau klik di mana sahaja untuk memulai pemutaran.',
  'core.policy.userGestureRequired': 'Sentuh untuk mengaktifkan audio.',
  'core.policy.pipDenied': 'Gambar dalam gambar tidak dibenarkan dalam konteks ini.',
  'core.policy.fullscreenDenied': 'Layar penuh tidak dibenarkan dalam konteks ini.',
  'core.policy.wakeLockDenied': 'Skrin mungkin menjadi gelap semasa pemutaran.',

  // Media
  'core.media.unsupported': 'Peranti ini tidak dapat memainkan format ini.',

  'core.player.problem': 'Pemain mengalami masalah.',
  'core.subtitles.unavailable': 'Sari kata tidak tersedia.',
  'core.cast.stopped': 'Penghantaran telah berhenti.',
  'core.cast.unavailable': 'Penghantaran ke peranti lain tidak tersedia.',
  'core.cast.requestFailed': 'Peranti penerima tidak dapat menyelesaikan permintaan ini.',
  'core.lyrics.unavailable': 'Lirik tidak tersedia.',
  'core.policy.outputPickUnavailable': 'Output bunyi tidak boleh ditukar pada peranti ini.',
  'core.policy.audioOutputBlocked': 'Pertukaran output audio disekat.',
  'core.policy.audioOutputPermissionDenied': 'Kebenaran untuk menggunakan output audio ini ditolak.',
  'core.policy.audioOutputGone': 'Output audio ini tidak lagi tersedia.',
  'core.policy.audioOutputFailed': 'Output audio tidak dapat ditukar.',
  'core.policy.audioOutputTimeout': 'Output audio tidak bertindak balas dalam masa yang ditetapkan.',
  'core.media.video': 'Peranti ini tidak memainkan video ini.',
  'core.media.screen': 'Skrin ini tidak dapat memaparkan video ini.',
  'core.media.sound': 'Peranti ini tidak memainkan bunyi ini.',
  'core.media.output': 'Output bunyi anda tidak menerima bunyi ini.',
  'core.media.decodeFailed': 'Pemutaran gagal — beralih ke sumber seterusnya yang tersedia.',
  'core.media.allDecodeFailed': 'Ini tidak dapat dimainkan di sini.',

  // DRM
  'core.drm.outputProtection': 'Paparan anda tidak memenuhi keperluan perlindungan untuk kandungan ini.',
  'core.drm.licenseFailed': 'Tidak dapat mendapatkan lesen untuk kandungan ini.',
  'core.drm.keySystemUnsupported': 'Peranti ini tidak dapat memainkan fail yang dilindungi.',

  // State / dev
  'core.state.queueEmpty': 'Tiada apa-apa dalam giliran.',
  'core.state.notReady': 'Pemain belum bersedia.',

  // A11y announcements
  'core.a11y.playing': 'Memainkan {title}',
  'core.a11y.paused': 'Dijeda',
  'core.a11y.stopped': 'Dihentikan',
  'core.a11y.seeking': 'Mencari {time}',
  'core.a11y.trackChange': 'Kini memainkan {title}',
  'core.a11y.error': 'Ralat berlaku semasa pemutaran',
  'core.a11y.muted': 'Senyap',
  'core.a11y.unmuted': 'Bunyi aktif',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Pemutaran dijeda — tab lain kini bermain.',
  'plugin.media-session.unsupported': 'Kawalan media OS tidak tersedia dalam penyemak imbas ini.',

  'core.reason.video_codec_missing': 'Peranti ini tidak boleh memainkan video {codec}.',
  'core.reason.sound_codec_missing': 'Peranti ini tidak boleh memainkan bunyi {codec}.',
  'core.reason.container_unsupported': 'Pemain ini tidak membuka fail {source}.',
  'core.reason.video_profile_unsupported': 'Peranti ini tidak memainkan jenis {codec} ini.',
  'core.reason.video_chroma_unsupported': 'Peranti ini tidak memaparkan butiran warna {source}.',
  'core.reason.video_bit_depth_unsupported': 'Video ialah {source}-bit. Peranti ini memainkan sehingga {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Peranti ini tidak memainkan versi HDR {source}.',
  'core.reason.video_size_unsupported': 'Gambar terlalu besar untuk peranti ini.',
  'core.reason.video_frame_rate_unsupported': 'Video mempunyai {source} bingkai sesaat. Peranti ini memainkan sehingga {device}.',
  'core.reason.video_level_unsupported': 'Video ini terlalu berat untuk peranti ini.',
  'core.reason.video_bitrate_unsupported': 'Video mengandungi lebih banyak data daripada yang boleh dibaca oleh peranti ini.',
  'core.reason.video_interlaced_unsupported': 'Peranti ini tidak memainkan video interlaced.',
  'core.reason.screen_no_hdr': 'Skrin ini tidak memaparkan HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Skrin ini tidak memaparkan {source}.',
  'core.reason.sound_version_unsupported': 'Peranti ini tidak memainkan versi bunyi {codec} ini.',
  'core.reason.sound_channels_unsupported': 'Bunyi mempunyai {source} saluran. Peranti ini memainkan sehingga {device} saluran.',
  'core.reason.sound_sample_rate_unsupported': 'Peranti ini tidak memainkan bunyi {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Peranti ini tidak memainkan bunyi {source}-bit.',
  'core.reason.output_passthrough_unsupported': 'Pembesar suara atau penerima anda tidak menerima bunyi {source}.',
  'core.reason.output_channels_unsupported': 'Output bunyi anda menerima sehingga {device} saluran.',
  'core.reason.output_sample_rate_unsupported': 'Output bunyi anda tidak menerima {source} Hz.',
  'core.reason.video_property_unsupported': 'Peranti ini tidak memainkan video ini ({property}).',
  'core.reason.screen_property_unsupported': 'Skrin ini tidak dapat memaparkan video ini ({property}).',
  'core.reason.sound_property_unsupported': 'Peranti ini tidak memainkan bunyi ini ({property}).',
  'core.reason.output_property_unsupported': 'Output bunyi anda tidak menerima bunyi ini ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Pemain ini tidak memainkan {codec} dalam jenis fail ini.',
  'core.reason.video_combination_unsupported': 'Saiz dan kadar bingkai ini bersama-sama terlalu tinggi untuk peranti ini.',
  'core.reason.sound_combination_unsupported': 'Peranti ini tidak memainkan bunyi ini dalam bentuk ini.',
  'core.reason.measured_decode_error': 'Versi ini berhenti pada peranti ini.',
  'core.reason.measured_black_picture': 'Versi ini tidak memaparkan gambar pada peranti ini.',
  'core.reason.measured_no_sound': 'Versi ini tidak mengeluarkan bunyi pada peranti ini.',
  'core.reason.device_hot': 'Peranti terlalu panas untuk kualiti ini.',
  'core.reason.device_busy': 'Peranti terlalu sibuk untuk kualiti ini.',
  'core.reason.power_saving': 'Penjimatan kuasa dihidupkan.',
  'core.reason.low_memory': 'Peranti kekurangan memori.',
  'core.reason.decoders_in_use': 'Apl lain sedang memainkan video.',
  'core.reason.screen_hdcp_missing': 'Kabel atau skrin tidak membenarkan video yang dilindungi.',
  'core.reason.turned_off_by_user': 'Pilihan ini dimatikan dalam tetapan.',
  'core.reason.output_in_use': 'Aplikasi lain sedang menggunakan output bunyi.',
  'core.reason.line_too_slow': 'Sambungan anda terlalu perlahan untuk versi ini.',
  'core.reason.system_says_smooth': 'Dimainkan dengan baik.',
  'core.reason.system_says_yes': 'Boleh dibuka.',
  'core.reason.system_says_rough': 'Dimainkan, tetapi mungkin tersekat-sekat.',
  'core.reason.no_decoder_chip': 'Dimainkan tanpa cip video, jadi mungkin tersekat-sekat.',
  'core.reason.measured_smooth': 'Sebelum ini dimainkan dengan baik pada peranti ini.',
  'core.reason.measured_dropped_frames': 'Sebelum ini tersekat-sekat pada peranti ini.',
  'core.reason.screen_shows_range': 'Skrin memaparkannya seperti asalnya.',
  'core.reason.screen_shows_base_range': 'Skrin memaparkan video HDR ini tanpa data tambahan.',
  'core.reason.screen_range_mapped': 'HDR dipaparkan sebagai warna biasa.',
  'core.reason.output_plays': 'Bunyi dimainkan.',
  'core.reason.output_passthrough': 'Bunyi pergi ke penerima anda tanpa diubah.',
  'core.reason.output_bit_perfect': 'Bunyi tidak diubah sama sekali.',
  'core.reason.output_resampled': 'Bunyi ditukar kepada kadar sampel lain.',
  'core.reason.output_downmixed': 'Surround dimainkan dengan saluran yang kurang.',
  'core.reason.line_fits': 'Sambungan anda cukup pantas.',
  'core.reason.system_no_answer': 'Peranti tidak menjawab. Kami cuba lagi.',
  'core.reason.system_unreliable': 'Jawapan peranti tidak boleh dipercayai. Kami cuba lagi.',
  'core.reason.source_value_missing': 'Satu fakta tentang fail ini tiada. Kami cuba lagi.',
  'core.reason.line_not_measured': 'Sambungan belum diukur.',
  'core.reason.network_unreachable': 'Pelayan tidak dapat dihubungi.',
  'core.reason.source_missing': 'Fail ini tiada di pelayan sekarang.',
  'core.reason.source_corrupt': 'Fail ini rosak.',
  'core.reason.source_protected': 'Fail ini dilindungi salinan.',
  'core.reason.access_denied': 'Anda tidak mempunyai akses kepada ini.',
  'core.reason.server_error': 'Pelayan mengalami masalah.',
  'core.reason.server_busy': 'Pelayan sibuk dengan penonton lain.',
  'core.reason.server_cannot_make': 'Pelayan ini tidak dapat membuat versi lain.',
  'core.reason.offer_stale': 'Fail telah berubah.',
  'core.reason.stopped_by_user': 'Dihentikan.',
  'core.reason.engine_failed': 'Pemain tidak dapat dimulakan.',
  'core.reason.unexplained_error': 'Ini tidak dapat dimainkan di sini.',
  'core.reason.nothing_left': 'Tiada versi kandungan ini dimainkan di sini: {reason}.',
};

export default msTranslations;
