// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Turkish core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'tr',
 *   translations: {
 *     ...defaultTranslations,
 *     tr: trTranslations,
 *   },
 * });
 */
export const trTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'İnternet bağlantısı yok.',
  'core.network.timeout': 'Sunucunun yanıt vermesi çok uzun sürüyor.',
  'core.network.serverError': 'Sunucunun sorunları var. Biraz sonra yeniden deneyin.',
  'core.network.notFound': 'Bu içerik bulunamadı.',
  'core.network.rateLimited': 'Çok fazla istek. Lütfen yavaşlayın.',

  // Auth
  'core.auth.unauthenticated': 'Tekrar oturum açın.',
  'core.auth.forbidden': 'Hesabınız bu içeriğe erişim izni yoktur.',
  'core.auth.refreshFailed': 'Oturumunuz yenilenemedi. Yeniden oturum açın.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Oynatmayı başlatmak için herhangi bir yere dokunun veya tıklayın.',
  'core.policy.userGestureRequired': 'Sesi etkinleştirmek için dokunun.',
  'core.policy.pipDenied': 'Bu bağlamda resim içinde resim izin verilmiyor.',
  'core.policy.fullscreenDenied': 'Bu bağlamda tam ekran izin verilmiyor.',
  'core.policy.wakeLockDenied': 'Oynatma sırasında ekran kararabilir.',

  // Media
  'core.media.unsupported': 'Bu cihaz bu biçimi oynatamıyor.',

  'core.player.problem': 'Oynatıcıda bir sorun var.',
  'core.subtitles.unavailable': 'Altyazılar kullanılamıyor.',
  'core.cast.stopped': 'Yayın durdu.',
  'core.cast.unavailable': 'Başka bir cihaza yayın yapılamıyor.',
  'core.cast.requestFailed': 'Alıcı cihaz bu isteği tamamlayamıyor.',
  'core.lyrics.unavailable': 'Şarkı sözleri kullanılamıyor.',
  'core.policy.outputPickUnavailable': 'Bu cihazda ses çıkışı değiştirilemiyor.',
  'core.policy.audioOutputBlocked': 'Ses çıkışı değişikliği engellendi.',
  'core.policy.audioOutputPermissionDenied': 'Bu ses çıkışını kullanma izni reddedildi.',
  'core.policy.audioOutputGone': 'Bu ses çıkışı artık kullanılamıyor.',
  'core.policy.audioOutputFailed': 'Ses çıkışı değiştirilemedi.',
  'core.policy.audioOutputTimeout': 'Ses çıkışı zamanında yanıt vermedi.',
  'core.media.video': 'Bu cihaz bu videoyu oynatmaz.',
  'core.media.screen': 'Bu ekran bu videoyu gösteremez.',
  'core.media.sound': 'Bu cihaz bu sesi oynatmaz.',
  'core.media.output': 'Ses çıkışınız bu sesi kabul etmiyor.',
  'core.media.decodeFailed': 'Oynatma başarısız oldu — sonraki kullanılabilir kaynağa geçiliyor.',
  'core.media.allDecodeFailed': 'Bu burada oynatılamıyor.',

  // DRM
  'core.drm.outputProtection': 'Ekranınız bu içerik için koruma gereksinimlerini karşılamıyor.',
  'core.drm.licenseFailed': 'Bu içerik için lisans alınamadı.',
  'core.drm.keySystemUnsupported': 'Bu cihaz korumalı dosyaları oynatamıyor.',

  // State / dev
  'core.state.queueEmpty': 'Kuyrukta hiçbir şey yok.',
  'core.state.notReady': 'Oynatıcı henüz hazır değil.',

  // A11y announcements
  'core.a11y.playing': '{title} oynatılıyor',
  'core.a11y.paused': 'Duraklatıldı',
  'core.a11y.stopped': 'Durduruldu',
  'core.a11y.seeking': '{time}\'e aranıyor',
  'core.a11y.trackChange': 'Şimdi {title} oynatılıyor',
  'core.a11y.error': 'Oynatma sırasında bir hata oluştu',
  'core.a11y.muted': 'Sessiz',
  'core.a11y.unmuted': 'Ses açık',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Oynatma duraklatıldı — başka bir sekme şimdi oynatılıyor.',
  'plugin.media-session.unsupported': 'OS medya denetçileri bu tarayıcıda kullanılamıyor.',

  // Nedenler: cihaz ve ekran
  'core.reason.video_codec_missing': 'Bu cihaz {codec} videosunu oynatamaz.',
  'core.reason.sound_codec_missing': 'Bu cihaz {codec} sesini oynatamaz.',
  'core.reason.container_unsupported': 'Bu oynatıcı {source} dosyalarını açmaz.',
  'core.reason.video_profile_unsupported': 'Bu cihaz bu tür {codec} videoyu oynatmaz.',
  'core.reason.video_chroma_unsupported': 'Bu cihaz {source} renk ayrıntılarını göstermez.',
  'core.reason.video_bit_depth_unsupported': 'Video {source} bit. Bu cihaz en fazla {device} bit oynatır.',
  'core.reason.video_hdr_format_unsupported': 'Bu cihaz {source} HDR sürümünü oynatmaz.',
  'core.reason.video_size_unsupported': 'Görüntü bu cihaz için çok büyük.',
  'core.reason.video_frame_rate_unsupported': 'Videoda saniyede {source} kare var. Bu cihaz en fazla {device} oynatır.',
  'core.reason.video_level_unsupported': 'Video bu cihaz için çok ağır.',
  'core.reason.video_bitrate_unsupported': 'Video, bu cihazın okuyabileceğinden fazla veri içeriyor.',
  'core.reason.video_interlaced_unsupported': 'Bu cihaz interlaced video oynatmaz.',
  'core.reason.screen_no_hdr': 'Bu ekran HDR göstermez.',
  'core.reason.screen_hdr_format_unsupported': 'Bu ekran {source} göstermez.',
  'core.reason.sound_version_unsupported': 'Bu cihaz bu {codec} ses sürümünü oynatmaz.',
  'core.reason.sound_channels_unsupported': 'Sesin {source} kanalı var. Bu cihaz en fazla {device} oynatır.',
  'core.reason.sound_sample_rate_unsupported': 'Bu cihaz {source} Hz sesi oynatmaz.',
  'core.reason.sound_bit_depth_unsupported': 'Bu cihaz {source} bit sesi oynatmaz.',
  'core.reason.output_passthrough_unsupported': 'Hoparlörünüz veya alıcınız {source} sesini kabul etmiyor.',
  'core.reason.output_channels_unsupported': 'Ses çıkışınız en fazla {device} kanalı kabul eder.',
  'core.reason.output_sample_rate_unsupported': 'Ses çıkışınız {source} Hz kabul etmiyor.',
  'core.reason.video_property_unsupported': 'Bu cihaz bu videoyu oynatmaz ({property}).',
  'core.reason.screen_property_unsupported': 'Bu ekran bu videoyu gösteremez ({property}).',
  'core.reason.sound_property_unsupported': 'Bu cihaz bu sesi oynatmaz ({property}).',
  'core.reason.output_property_unsupported': 'Ses çıkışınız bu sesi kabul etmiyor ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Bu oynatıcı bu tür dosyada {codec} oynatmaz.',
  'core.reason.video_combination_unsupported': 'Bu boyut ve bu kare hızı birlikte bu cihaz için fazla.',
  'core.reason.sound_combination_unsupported': 'Bu cihaz bu sesi bu biçimde oynatmaz.',

  // Nedenler: bu cihazda ölçüldü
  'core.reason.measured_decode_error': 'Bu sürüm bu cihazda durdu.',
  'core.reason.measured_black_picture': 'Bu sürüm bu cihazda görüntü vermedi.',
  'core.reason.measured_no_sound': 'Bu sürüm bu cihazda ses vermedi.',

  // Nedenler: şu an
  'core.reason.device_hot': 'Cihaz bu kalite için çok sıcak.',
  'core.reason.device_busy': 'Cihaz bu kalite için çok meşgul.',
  'core.reason.power_saving': 'Güç tasarrufu açık.',
  'core.reason.low_memory': 'Cihazın belleği az.',
  'core.reason.decoders_in_use': 'Başka bir uygulama video oynatıyor.',
  'core.reason.screen_hdcp_missing': 'Kablo veya ekran korumalı videoya izin vermiyor.',
  'core.reason.turned_off_by_user': 'Bu seçenek ayarlarda kapalı.',
  'core.reason.output_in_use': 'Başka bir uygulama ses çıkışını kullanıyor.',
  'core.reason.line_too_slow': 'Bağlantınız bu sürüm için çok yavaş.',

  // Nedenler: zaten çalışanlar
  'core.reason.system_says_smooth': 'İyi oynatılıyor.',
  'core.reason.system_says_yes': 'Açılabilir.',
  'core.reason.system_says_rough': 'Oynatılıyor, ama takılabilir.',
  'core.reason.no_decoder_chip': 'Video çipi olmadan oynatılıyor, bu yüzden takılabilir.',
  'core.reason.measured_smooth': 'Daha önce bu cihazda iyi oynatıldı.',
  'core.reason.measured_dropped_frames': 'Daha önce bu cihazda takıldı.',
  'core.reason.screen_shows_range': 'Ekran olduğu gibi gösteriyor.',
  'core.reason.screen_shows_base_range': 'Ekran bu HDR videoyu ek veriler olmadan gösteriyor.',
  'core.reason.screen_range_mapped': 'HDR normal renk olarak gösteriliyor.',
  'core.reason.output_plays': 'Ses çalıyor.',
  'core.reason.output_passthrough': 'Ses alıcınıza değiştirilmeden gidiyor.',
  'core.reason.output_bit_perfect': 'Ses hiç değiştirilmiyor.',
  'core.reason.output_resampled': 'Ses başka bir örnekleme hızına çevriliyor.',
  'core.reason.output_downmixed': 'Surround daha az kanalla çalınıyor.',
  'core.reason.line_fits': 'Bağlantınız yeterince hızlı.',

  // Nedenler: bilinmiyor
  'core.reason.system_no_answer': 'Cihaz yanıt vermedi. Deniyoruz.',
  'core.reason.system_unreliable': 'Cihazın yanıtına güvenilemez. Deniyoruz.',
  'core.reason.source_value_missing': 'Bu dosya hakkında bir bilgi eksik. Deniyoruz.',
  'core.reason.line_not_measured': 'Bağlantı henüz ölçülmedi.',

  // Nedenler: sunucu ve dosya
  'core.reason.network_unreachable': 'Sunucuya ulaşılamıyor.',
  'core.reason.source_missing': 'Bu dosya şu anda sunucuda yok.',
  'core.reason.source_corrupt': 'Bu dosya bozuk.',
  'core.reason.source_protected': 'Bu dosya kopyalamaya karşı korumalı.',
  'core.reason.access_denied': 'Buna erişiminiz yok.',
  'core.reason.server_error': 'Sunucuda bir sorun var.',
  'core.reason.server_busy': 'Sunucu başka izleyicilerle meşgul.',
  'core.reason.server_cannot_make': 'Bu sunucu başka bir sürüm oluşturamıyor.',
  'core.reason.offer_stale': 'Dosya değişti.',
  'core.reason.stopped_by_user': 'Durduruldu.',
  'core.reason.engine_failed': 'Oynatıcı başlatılamıyor.',
  'core.reason.unexplained_error': 'Bu burada oynatılamıyor.',
  'core.reason.nothing_left': 'Bunun hiçbir sürümü burada oynatılmıyor: {reason}.',
};

export default trTranslations;
