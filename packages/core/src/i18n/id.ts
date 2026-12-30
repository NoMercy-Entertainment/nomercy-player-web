// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Indonesian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'id',
 *   translations: {
 *     ...defaultTranslations,
 *     id: idTranslations,
 *   },
 * });
 */
export const idTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Tidak ada koneksi internet.',
  'core.network.timeout': 'Server terlalu lama merespons.',
  'core.network.serverError': 'Server mengalami masalah. Coba lagi dalam sebentar.',
  'core.network.notFound': 'Konten itu tidak dapat ditemukan.',
  'core.network.rateLimited': 'Terlalu banyak permintaan. Silakan perlambat.',

  // Auth
  'core.auth.unauthenticated': 'Silakan masuk lagi.',
  'core.auth.forbidden': 'Akun Anda tidak memiliki akses ke konten ini.',
  'core.auth.refreshFailed': 'Tidak dapat menyegarkan sesi Anda. Masuk kembali.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Ketuk atau klik di mana saja untuk memulai pemutaran.',
  'core.policy.userGestureRequired': 'Ketuk untuk mengaktifkan audio.',
  'core.policy.pipDenied': 'Gambar dalam gambar tidak diizinkan dalam konteks ini.',
  'core.policy.fullscreenDenied': 'Layar penuh tidak diizinkan dalam konteks ini.',
  'core.policy.wakeLockDenied': 'Layar mungkin meredup selama pemutaran.',

  // Media
  'core.media.unsupported': 'Perangkat ini tidak dapat memutar format ini.',

  'core.player.problem': 'Pemutar bermasalah.',
  'core.subtitles.unavailable': 'Takarir tidak tersedia.',
  'core.cast.stopped': 'Transmisi telah berhenti.',
  'core.cast.unavailable': 'Transmisi ke perangkat lain tidak tersedia.',
  'core.cast.requestFailed': 'Perangkat penerima tidak dapat menyelesaikan permintaan ini.',
  'core.lyrics.unavailable': 'Lirik tidak tersedia.',
  'core.policy.outputPickUnavailable': 'Keluaran suara tidak dapat diubah pada perangkat ini.',
  'core.policy.audioOutputBlocked': 'Perubahan keluaran suara diblokir.',
  'core.policy.audioOutputPermissionDenied': 'Izin untuk menggunakan keluaran suara ini ditolak.',
  'core.policy.audioOutputGone': 'Keluaran suara ini tidak lagi tersedia.',
  'core.policy.audioOutputFailed': 'Keluaran suara tidak dapat diubah.',
  'core.policy.audioOutputTimeout': 'Keluaran suara tidak merespons tepat waktu.',
  'core.media.video': 'Perangkat ini tidak memutar video ini.',
  'core.media.screen': 'Layar ini tidak dapat menampilkan video ini.',
  'core.media.sound': 'Perangkat ini tidak memutar audio ini.',
  'core.media.output': 'Output audio Anda tidak menerima audio ini.',
  'core.media.decodeFailed': 'Pemutaran gagal — beralih ke sumber tersedia berikutnya.',
  'core.media.allDecodeFailed': 'Ini tidak dapat diputar di sini.',

  // DRM
  'core.drm.outputProtection': 'Tampilan Anda tidak memenuhi persyaratan perlindungan untuk konten ini.',
  'core.drm.licenseFailed': 'Tidak dapat memperoleh lisensi untuk konten ini.',
  'core.drm.keySystemUnsupported': 'Perangkat ini tidak dapat memutar file yang dilindungi.',

  // State / dev
  'core.state.queueEmpty': 'Tidak ada apa-apa dalam antrian.',
  'core.state.notReady': 'Pemutar belum siap.',

  // A11y announcements
  'core.a11y.playing': 'Memutar {title}',
  'core.a11y.paused': 'Dijeda',
  'core.a11y.stopped': 'Dihentikan',
  'core.a11y.seeking': 'Mencari ke {time}',
  'core.a11y.trackChange': 'Sedang memutar {title}',
  'core.a11y.error': 'Terjadi kesalahan selama pemutaran',
  'core.a11y.muted': 'Bisu',
  'core.a11y.unmuted': 'Suara aktif',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Pemutaran dijeda — tab lain sekarang memutar.',
  'plugin.media-session.unsupported': 'Kontrol media OS tidak tersedia di browser ini.',

  // Alasan: perangkat dan layar
  'core.reason.video_codec_missing': 'Perangkat ini tidak dapat memutar video {codec}.',
  'core.reason.sound_codec_missing': 'Perangkat ini tidak dapat memutar audio {codec}.',
  'core.reason.container_unsupported': 'Pemutar ini tidak membuka file {source}.',
  'core.reason.video_profile_unsupported': 'Perangkat ini tidak memutar jenis {codec} ini.',
  'core.reason.video_chroma_unsupported': 'Perangkat ini tidak menampilkan detail warna {source}.',
  'core.reason.video_bit_depth_unsupported': 'Video ini {source}-bit. Perangkat ini memutar hingga {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Perangkat ini tidak memutar versi HDR {source}.',
  'core.reason.video_size_unsupported': 'Gambarnya terlalu besar untuk perangkat ini.',
  'core.reason.video_frame_rate_unsupported': 'Video ini memiliki {source} frame per detik. Perangkat ini memutar hingga {device}.',
  'core.reason.video_level_unsupported': 'Video ini terlalu berat untuk perangkat ini.',
  'core.reason.video_bitrate_unsupported': 'Video ini berisi lebih banyak data daripada yang dapat dibaca perangkat ini.',
  'core.reason.video_interlaced_unsupported': 'Perangkat ini tidak memutar video interlaced.',
  'core.reason.screen_no_hdr': 'Layar ini tidak menampilkan HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Layar ini tidak menampilkan {source}.',
  'core.reason.sound_version_unsupported': 'Perangkat ini tidak memutar versi audio {codec} ini.',
  'core.reason.sound_channels_unsupported': 'Audionya memiliki {source} kanal. Perangkat ini memutar hingga {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Perangkat ini tidak memutar audio {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Perangkat ini tidak memutar audio {source}-bit.',
  'core.reason.output_passthrough_unsupported': 'Speaker atau receiver Anda tidak menerima audio {source}.',
  'core.reason.output_channels_unsupported': 'Output audio Anda menerima hingga {device} kanal.',
  'core.reason.output_sample_rate_unsupported': 'Output audio Anda tidak menerima {source} Hz.',
  'core.reason.video_property_unsupported': 'Perangkat ini tidak memutar video ini ({property}).',
  'core.reason.screen_property_unsupported': 'Layar ini tidak dapat menampilkan video ini ({property}).',
  'core.reason.sound_property_unsupported': 'Perangkat ini tidak memutar audio ini ({property}).',
  'core.reason.output_property_unsupported': 'Output audio Anda tidak menerima audio ini ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Pemutar ini tidak memutar {codec} dalam jenis file ini.',
  'core.reason.video_combination_unsupported': 'Ukuran dan frame rate ini bersama-sama terlalu besar untuk perangkat ini.',
  'core.reason.sound_combination_unsupported': 'Perangkat ini tidak memutar audio ini dalam bentuk ini.',

  // Alasan: diukur di perangkat ini
  'core.reason.measured_decode_error': 'Versi ini berhenti di perangkat ini.',
  'core.reason.measured_black_picture': 'Versi ini tidak menampilkan gambar di perangkat ini.',
  'core.reason.measured_no_sound': 'Versi ini tidak mengeluarkan suara di perangkat ini.',

  // Alasan: saat ini
  'core.reason.device_hot': 'Perangkat terlalu panas untuk kualitas ini.',
  'core.reason.device_busy': 'Perangkat terlalu sibuk untuk kualitas ini.',
  'core.reason.power_saving': 'Penghemat daya aktif.',
  'core.reason.low_memory': 'Memori perangkat hampir habis.',
  'core.reason.decoders_in_use': 'Aplikasi lain sedang memutar video.',
  'core.reason.screen_hdcp_missing': 'Kabel atau layar tidak mengizinkan video yang dilindungi.',
  'core.reason.turned_off_by_user': 'Opsi ini dinonaktifkan di pengaturan.',
  'core.reason.output_in_use': 'Aplikasi lain sedang memakai output audio.',
  'core.reason.line_too_slow': 'Koneksi Anda terlalu lambat untuk versi ini.',

  // Alasan: yang masih bisa
  'core.reason.system_says_smooth': 'Berjalan dengan baik.',
  'core.reason.system_says_yes': 'Dapat dibuka.',
  'core.reason.system_says_rough': 'Berjalan, tetapi mungkin tersendat.',
  'core.reason.no_decoder_chip': 'Berjalan tanpa chip video, jadi mungkin tersendat.',
  'core.reason.measured_smooth': 'Sebelumnya berjalan dengan baik di perangkat ini.',
  'core.reason.measured_dropped_frames': 'Sebelumnya tersendat di perangkat ini.',
  'core.reason.screen_shows_range': 'Layar menampilkannya apa adanya.',
  'core.reason.screen_shows_base_range': 'Layar menampilkan video HDR ini tanpa data tambahan.',
  'core.reason.screen_range_mapped': 'HDR ditampilkan sebagai warna biasa.',
  'core.reason.output_plays': 'Audio diputar.',
  'core.reason.output_passthrough': 'Audio dikirim ke receiver Anda tanpa perubahan.',
  'core.reason.output_bit_perfect': 'Audio tidak diubah sama sekali.',
  'core.reason.output_resampled': 'Audio diubah ke sample rate lain.',
  'core.reason.output_downmixed': 'Surround diputar dengan kanal yang lebih sedikit.',
  'core.reason.line_fits': 'Koneksi Anda cukup cepat.',

  // Alasan: tidak diketahui
  'core.reason.system_no_answer': 'Perangkat tidak merespons. Kami mencoba lagi.',
  'core.reason.system_unreliable': 'Respons perangkat tidak dapat dipercaya. Kami mencoba lagi.',
  'core.reason.source_value_missing': 'Ada informasi tentang file ini yang hilang. Kami mencoba lagi.',
  'core.reason.line_not_measured': 'Koneksi belum diukur.',

  // Alasan: server dan file
  'core.reason.network_unreachable': 'Server tidak dapat dijangkau.',
  'core.reason.source_missing': 'File ini tidak ada di server sekarang.',
  'core.reason.source_corrupt': 'File ini rusak.',
  'core.reason.source_protected': 'File ini dilindungi dari penyalinan.',
  'core.reason.access_denied': 'Anda tidak memiliki akses ke ini.',
  'core.reason.server_error': 'Server bermasalah.',
  'core.reason.server_busy': 'Server sedang sibuk melayani penonton lain.',
  'core.reason.server_cannot_make': 'Server ini tidak dapat membuat versi lain.',
  'core.reason.offer_stale': 'File telah berubah.',
  'core.reason.stopped_by_user': 'Dihentikan.',
  'core.reason.engine_failed': 'Pemutar tidak dapat dimulai.',
  'core.reason.unexplained_error': 'Ini tidak dapat diputar di sini.',
  'core.reason.nothing_left': 'Tidak ada versi ini yang bisa diputar di sini: {reason}.',
};

export default idTranslations;
