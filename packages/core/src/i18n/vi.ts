// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Vietnamese core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'vi',
 *   translations: {
 *     ...defaultTranslations,
 *     vi: viTranslations,
 *   },
 * });
 */
export const viTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Không có kết nối Internet.',
  'core.network.timeout': 'Máy chủ phản hồi quá chậm.',
  'core.network.serverError': 'Máy chủ có sự cố. Vui lòng thử lại trong giây lát.',
  'core.network.notFound': 'Không tìm thấy nội dung đó.',
  'core.network.rateLimited': 'Quá nhiều yêu cầu. Vui lòng chậm lại.',

  // Auth
  'core.auth.unauthenticated': 'Vui lòng đăng nhập lại.',
  'core.auth.forbidden': 'Tài khoản của bạn không có quyền truy cập vào nội dung này.',
  'core.auth.refreshFailed': 'Không thể làm mới phiên của bạn. Đăng nhập lại.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Chạm hoặc nhấp bất kỳ vị trí nào để bắt đầu phát lại.',
  'core.policy.userGestureRequired': 'Chạm để bật âm thanh.',
  'core.policy.pipDenied': 'Hình ảnh trong hình ảnh không được phép trong bối cảnh này.',
  'core.policy.fullscreenDenied': 'Toàn màn hình không được phép trong bối cảnh này.',
  'core.policy.wakeLockDenied': 'Màn hình có thể tắt trong quá trình phát lại.',

  // Media
  'core.media.unsupported': 'Thiết bị này không phát được định dạng này.',

  'core.player.problem': 'Trình phát gặp vấn đề.',
  'core.subtitles.unavailable': 'Không có phụ đề.',
  'core.cast.stopped': 'Đã dừng truyền sang thiết bị khác.',
  'core.cast.unavailable': 'Không thể truyền sang thiết bị khác.',
  'core.cast.requestFailed': 'Thiết bị nhận không thể hoàn tất yêu cầu này.',
  'core.lyrics.unavailable': 'Không có lời bài hát.',
  'core.policy.outputPickUnavailable': 'Không thể đổi đầu ra âm thanh trên thiết bị này.',
  'core.policy.audioOutputBlocked': 'Việc đổi đầu ra âm thanh đã bị chặn.',
  'core.policy.audioOutputPermissionDenied': 'Quyền sử dụng đầu ra âm thanh này đã bị từ chối.',
  'core.policy.audioOutputGone': 'Đầu ra âm thanh này không còn khả dụng.',
  'core.policy.audioOutputFailed': 'Không thể đổi đầu ra âm thanh.',
  'core.policy.audioOutputTimeout': 'Đầu ra âm thanh không phản hồi kịp thời.',
  'core.media.video': 'Thiết bị này không phát được video này.',
  'core.media.screen': 'Màn hình này không hiển thị được video này.',
  'core.media.sound': 'Thiết bị này không phát được âm thanh này.',
  'core.media.output': 'Đầu ra âm thanh của bạn không nhận âm thanh này.',
  'core.media.decodeFailed': 'Phát lại không thành công — chuyển sang nguồn khả dụng tiếp theo.',
  'core.media.allDecodeFailed': 'Không thể phát ở đây.',

  // DRM
  'core.drm.outputProtection': 'Màn hình của bạn không đáp ứng các yêu cầu bảo vệ cho nội dung này.',
  'core.drm.licenseFailed': 'Không thể nhận giấy phép cho nội dung này.',
  'core.drm.keySystemUnsupported': 'Thiết bị này không phát được tệp được bảo vệ.',

  // State / dev
  'core.state.queueEmpty': 'Không có gì trong hàng đợi.',
  'core.state.notReady': 'Trình phát chưa sẵn sàng.',

  // A11y announcements
  'core.a11y.playing': 'Đang phát {title}',
  'core.a11y.paused': 'Tạm dừng',
  'core.a11y.stopped': 'Đã dừng',
  'core.a11y.seeking': 'Tìm kiếm {time}',
  'core.a11y.trackChange': 'Đang phát {title}',
  'core.a11y.error': 'Đã xảy ra lỗi trong quá trình phát lại',
  'core.a11y.muted': 'Tắt tiếng',
  'core.a11y.unmuted': 'Bật âm thanh',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Phát lại tạm dừng — tab khác đang phát ngay bây giờ.',
  'plugin.media-session.unsupported': 'Điều khiển phương tiện OS không available trong trình duyệt này.',
  // Lý do: thiết bị và màn hình
  'core.reason.video_codec_missing': 'Thiết bị này không phát được video {codec}.',
  'core.reason.sound_codec_missing': 'Thiết bị này không phát được âm thanh {codec}.',
  'core.reason.container_unsupported': 'Trình phát này không mở được tệp {source}.',
  'core.reason.video_profile_unsupported': 'Thiết bị này không phát được loại {codec} này.',
  'core.reason.video_chroma_unsupported': 'Thiết bị này không hiển thị được chi tiết màu {source}.',
  'core.reason.video_bit_depth_unsupported': 'Video có độ sâu {source}-bit. Thiết bị này phát được tối đa {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Thiết bị này không phát được phiên bản HDR {source}.',
  'core.reason.video_size_unsupported': 'Hình ảnh quá lớn đối với thiết bị này.',
  'core.reason.video_frame_rate_unsupported': 'Video có {source} khung hình mỗi giây. Thiết bị này phát được tối đa {device}.',
  'core.reason.video_level_unsupported': 'Video quá nặng đối với thiết bị này.',
  'core.reason.video_bitrate_unsupported': 'Video chứa nhiều dữ liệu hơn mức thiết bị này đọc được.',
  'core.reason.video_interlaced_unsupported': 'Thiết bị này không phát được video xen kẽ.',
  'core.reason.screen_no_hdr': 'Màn hình này không hiển thị HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Màn hình này không hiển thị được {source}.',
  'core.reason.sound_version_unsupported': 'Thiết bị này không phát được phiên bản âm thanh {codec} này.',
  'core.reason.sound_channels_unsupported': 'Âm thanh có {source} kênh. Thiết bị này phát được tối đa {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Thiết bị này không phát được âm thanh {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Thiết bị này không phát được âm thanh {source}-bit.',
  'core.reason.output_passthrough_unsupported': 'Loa hoặc amply của bạn không nhận âm thanh {source}.',
  'core.reason.output_channels_unsupported': 'Đầu ra âm thanh của bạn nhận tối đa {device} kênh.',
  'core.reason.output_sample_rate_unsupported': 'Đầu ra âm thanh của bạn không nhận {source} Hz.',
  'core.reason.video_property_unsupported': 'Thiết bị này không phát được video này ({property}).',
  'core.reason.screen_property_unsupported': 'Màn hình này không hiển thị được video này ({property}).',
  'core.reason.sound_property_unsupported': 'Thiết bị này không phát được âm thanh này ({property}).',
  'core.reason.output_property_unsupported': 'Đầu ra âm thanh của bạn không nhận âm thanh này ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Trình phát này không phát được {codec} trong loại tệp này.',
  'core.reason.video_combination_unsupported': 'Kích thước và tốc độ khung hình này cộng lại là quá nhiều đối với thiết bị này.',
  'core.reason.sound_combination_unsupported': 'Thiết bị này không phát được âm thanh này ở dạng này.',

  // Lý do: đã đo trên thiết bị này
  'core.reason.measured_decode_error': 'Phiên bản này đã dừng trên thiết bị này.',
  'core.reason.measured_black_picture': 'Phiên bản này không hiển thị hình ảnh trên thiết bị này.',
  'core.reason.measured_no_sound': 'Phiên bản này không có âm thanh trên thiết bị này.',

  // Lý do: ngay bây giờ
  'core.reason.device_hot': 'Thiết bị quá nóng đối với chất lượng này.',
  'core.reason.device_busy': 'Thiết bị quá bận đối với chất lượng này.',
  'core.reason.power_saving': 'Chế độ tiết kiệm pin đang bật.',
  'core.reason.low_memory': 'Thiết bị sắp hết bộ nhớ.',
  'core.reason.decoders_in_use': 'Một ứng dụng khác đang phát video.',
  'core.reason.screen_hdcp_missing': 'Cáp hoặc màn hình không cho phép video được bảo vệ.',
  'core.reason.turned_off_by_user': 'Tùy chọn này đang tắt trong phần cài đặt.',
  'core.reason.output_in_use': 'Ứng dụng khác đang dùng đầu ra âm thanh.',
  'core.reason.line_too_slow': 'Kết nối của bạn quá chậm đối với phiên bản này.',

  // Lý do: những gì đã có thể dùng
  'core.reason.system_says_smooth': 'Phát tốt.',
  'core.reason.system_says_yes': 'Có thể mở.',
  'core.reason.system_says_rough': 'Phát được, nhưng có thể giật.',
  'core.reason.no_decoder_chip': 'Phát mà không có chip video, nên có thể giật.',
  'core.reason.measured_smooth': 'Trước đây đã phát tốt trên thiết bị này.',
  'core.reason.measured_dropped_frames': 'Trước đây đã bị giật trên thiết bị này.',
  'core.reason.screen_shows_range': 'Màn hình hiển thị đúng như nguồn.',
  'core.reason.screen_shows_base_range': 'Màn hình hiển thị video HDR này mà không có dữ liệu bổ sung.',
  'core.reason.screen_range_mapped': 'HDR được hiển thị như màu thường.',
  'core.reason.output_plays': 'Âm thanh đang phát.',
  'core.reason.output_passthrough': 'Âm thanh được gửi nguyên vẹn tới amply của bạn.',
  'core.reason.output_bit_perfect': 'Âm thanh không bị thay đổi chút nào.',
  'core.reason.output_resampled': 'Âm thanh được đổi sang tần số lấy mẫu khác.',
  'core.reason.output_downmixed': 'Âm thanh vòm được phát bằng ít kênh hơn.',
  'core.reason.line_fits': 'Kết nối của bạn đủ nhanh.',

  // Lý do: chưa rõ
  'core.reason.system_no_answer': 'Thiết bị không phản hồi. Chúng tôi sẽ thử.',
  'core.reason.system_unreliable': 'Không thể tin câu trả lời của thiết bị. Chúng tôi sẽ thử.',
  'core.reason.source_value_missing': 'Thiếu một thông tin về tệp này. Chúng tôi sẽ thử.',
  'core.reason.line_not_measured': 'Kết nối chưa được đo.',

  // Lý do: máy chủ và tệp
  'core.reason.network_unreachable': 'Không thể kết nối tới máy chủ.',
  'core.reason.source_missing': 'Tệp này hiện không có trên máy chủ.',
  'core.reason.source_corrupt': 'Tệp này bị hỏng.',
  'core.reason.source_protected': 'Tệp này được bảo vệ bản quyền sao chép.',
  'core.reason.access_denied': 'Bạn không có quyền truy cập vào mục này.',
  'core.reason.server_error': 'Máy chủ gặp vấn đề.',
  'core.reason.server_busy': 'Máy chủ đang bận phục vụ người xem khác.',
  'core.reason.server_cannot_make': 'Máy chủ này không thể tạo phiên bản khác.',
  'core.reason.offer_stale': 'Tệp đã thay đổi.',
  'core.reason.stopped_by_user': 'Đã dừng.',
  'core.reason.engine_failed': 'Trình phát không khởi động được.',
  'core.reason.unexplained_error': 'Không thể phát ở đây.',
  'core.reason.nothing_left': 'Không có phiên bản nào của nội dung này phát được ở đây: {reason}.',
};

export default viTranslations;
