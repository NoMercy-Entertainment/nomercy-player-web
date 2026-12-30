// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Chinese (Simplified) core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'zh',
 *   translations: {
 *     ...defaultTranslations,
 *     zh: zhTranslations,
 *   },
 * });
 */
export const zhTranslations: Record<string, string> = {
  // Network
  'core.network.offline': '没有互联网连接。',
  'core.network.timeout': '服务器响应时间过长。',
  'core.network.serverError': '服务器出现问题。请稍候再试。',
  'core.network.notFound': '找不到该内容。',
  'core.network.rateLimited': '请求过多。请减速。',

  // Auth
  'core.auth.unauthenticated': '请重新登录。',
  'core.auth.forbidden': '您的帐户无权访问此内容。',
  'core.auth.refreshFailed': '无法刷新您的会话。请重新登录。',

  // Browser policy
  'core.policy.autoplayBlocked': '点击或轻触任意位置即可开始播放。',
  'core.policy.userGestureRequired': '轻触以启用音频。',
  'core.policy.pipDenied': '此上下文中不允许画中画。',
  'core.policy.fullscreenDenied': '此上下文中不允许全屏。',
  'core.policy.wakeLockDenied': '播放时屏幕可能会变暗。',

  // Media
  'core.media.unsupported': '此设备无法播放这种格式。',

  'core.player.problem': '播放器出现问题。',
  'core.subtitles.unavailable': '字幕不可用。',
  'core.cast.stopped': '投屏已停止。',
  'core.cast.unavailable': '无法投屏。',
  'core.cast.requestFailed': '接收设备无法完成此请求。',
  'core.lyrics.unavailable': '歌词不可用。',
  'core.policy.outputPickUnavailable': '此设备无法更改音频输出。',
  'core.policy.audioOutputBlocked': '切换音频输出的操作被阻止。',
  'core.policy.audioOutputPermissionDenied': '使用此音频输出的权限被拒绝。',
  'core.policy.audioOutputGone': '此音频输出已不可用。',
  'core.policy.audioOutputFailed': '无法切换音频输出。',
  'core.policy.audioOutputTimeout': '音频输出未及时响应。',
  'core.media.video': '此设备无法播放这段视频。',
  'core.media.screen': '此屏幕无法显示这段视频。',
  'core.media.sound': '此设备无法播放这段音频。',
  'core.media.output': '您的音频输出不接受这段音频。',
  'core.media.decodeFailed': '播放失败 — 切换到下一个可用的来源。',
  'core.media.allDecodeFailed': '无法在这里播放。',

  // DRM
  'core.drm.outputProtection': '您的显示器不符合此内容的保护要求。',
  'core.drm.licenseFailed': '无法获得此内容的许可证。',
  'core.drm.keySystemUnsupported': '此设备无法播放受保护的文件。',

  // State / dev
  'core.state.queueEmpty': '队列中没有内容。',
  'core.state.notReady': '播放器尚未就绪。',

  // A11y announcements
  'core.a11y.playing': '播放 {title}',
  'core.a11y.paused': '已暂停',
  'core.a11y.stopped': '已停止',
  'core.a11y.seeking': '寻求 {time}',
  'core.a11y.trackChange': '现在播放 {title}',
  'core.a11y.error': '播放过程中出错',
  'core.a11y.muted': '已静音',
  'core.a11y.unmuted': '音频已启用',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': '播放已暂停 — 另一个选项卡现在正在播放。',
  'plugin.media-session.unsupported': '此浏览器中不提供操作系统媒体控件。',
  // 原因：设备与屏幕
  'core.reason.video_codec_missing': '此设备无法播放 {codec} 视频。',
  'core.reason.sound_codec_missing': '此设备无法播放 {codec} 音频。',
  'core.reason.container_unsupported': '此播放器无法打开 {source} 文件。',
  'core.reason.video_profile_unsupported': '此设备无法播放这种 {codec}。',
  'core.reason.video_chroma_unsupported': '此设备无法显示 {source} 色彩细节。',
  'core.reason.video_bit_depth_unsupported': '视频为 {source} 位。此设备最高可播放 {device} 位。',
  'core.reason.video_hdr_format_unsupported': '此设备无法播放 HDR 版本 {source}。',
  'core.reason.video_size_unsupported': '画面对此设备来说太大。',
  'core.reason.video_frame_rate_unsupported': '视频每秒有 {source} 帧。此设备最高可播放 {device}。',
  'core.reason.video_level_unsupported': '此视频对此设备来说太吃力。',
  'core.reason.video_bitrate_unsupported': '视频所含的数据比此设备能读取的还多。',
  'core.reason.video_interlaced_unsupported': '此设备无法播放隔行扫描视频。',
  'core.reason.screen_no_hdr': '此屏幕无法显示 HDR。',
  'core.reason.screen_hdr_format_unsupported': '此屏幕无法显示 {source}。',
  'core.reason.sound_version_unsupported': '此设备无法播放这个版本的 {codec} 音频。',
  'core.reason.sound_channels_unsupported': '音频有 {source} 声道。此设备最高可播放 {device}。',
  'core.reason.sound_sample_rate_unsupported': '此设备无法播放 {source} Hz 的音频。',
  'core.reason.sound_bit_depth_unsupported': '此设备无法播放 {source} 位的音频。',
  'core.reason.output_passthrough_unsupported': '您的音箱或功放不接受 {source} 音频。',
  'core.reason.output_channels_unsupported': '您的音频输出最多接受 {device} 声道。',
  'core.reason.output_sample_rate_unsupported': '您的音频输出不接受 {source} Hz。',
  'core.reason.video_property_unsupported': '此设备无法播放这段视频（{property}）。',
  'core.reason.screen_property_unsupported': '此屏幕无法显示这段视频（{property}）。',
  'core.reason.sound_property_unsupported': '此设备无法播放这段音频（{property}）。',
  'core.reason.output_property_unsupported': '您的音频输出不接受这段音频（{property}）。',
  'core.reason.container_codec_pair_unsupported': '此播放器无法在这种文件中播放 {codec}。',
  'core.reason.video_combination_unsupported': '此尺寸与帧率合在一起，对此设备来说太高了。',
  'core.reason.sound_combination_unsupported': '此设备无法以这种形式播放这段音频。',

  // 原因：在此设备上测得
  'core.reason.measured_decode_error': '此版本在此设备上停止了。',
  'core.reason.measured_black_picture': '此版本在此设备上没有显示画面。',
  'core.reason.measured_no_sound': '此版本在此设备上没有声音。',

  // 原因：目前
  'core.reason.device_hot': '此画质下设备温度太高。',
  'core.reason.device_busy': '此画质下设备太忙。',
  'core.reason.power_saving': '省电模式已开启。',
  'core.reason.low_memory': '设备内存不足。',
  'core.reason.decoders_in_use': '其他应用正在播放视频。',
  'core.reason.screen_hdcp_missing': '线缆或屏幕不允许受保护的视频。',
  'core.reason.turned_off_by_user': '此选项已在设置中关闭。',
  'core.reason.output_in_use': '其他应用正在使用音频输出。',
  'core.reason.line_too_slow': '您的网络连接对此版本来说太慢。',

  // 原因：现在可以用的
  'core.reason.system_says_smooth': '播放流畅。',
  'core.reason.system_says_yes': '可以打开。',
  'core.reason.system_says_rough': '可以播放，但可能会卡顿。',
  'core.reason.no_decoder_chip': '没有视频芯片也能播放，因此可能会卡顿。',
  'core.reason.measured_smooth': '之前在此设备上播放流畅。',
  'core.reason.measured_dropped_frames': '之前在此设备上曾经卡顿。',
  'core.reason.screen_shows_range': '屏幕会按原样显示。',
  'core.reason.screen_shows_base_range': '屏幕会显示此 HDR 视频，但不含额外数据。',
  'core.reason.screen_range_mapped': 'HDR 会以普通色彩显示。',
  'core.reason.output_plays': '音频正在播放。',
  'core.reason.output_passthrough': '音频会原封不动发送到您的功放。',
  'core.reason.output_bit_perfect': '音频完全不会被改变。',
  'core.reason.output_resampled': '音频会被转换为另一个采样率。',
  'core.reason.output_downmixed': '环绕声会以较少的声道播放。',
  'core.reason.line_fits': '您的网络连接足够快。',

  // 原因：未知
  'core.reason.system_no_answer': '设备没有回应。我们会再试一次。',
  'core.reason.system_unreliable': '无法相信设备的回应。我们会再试一次。',
  'core.reason.source_value_missing': '缺少此文件的某项信息。我们会再试一次。',
  'core.reason.line_not_measured': '尚未测量网络连接。',

  // 原因：服务器与文件
  'core.reason.network_unreachable': '无法连接到服务器。',
  'core.reason.source_missing': '此文件目前不在服务器上。',
  'core.reason.source_corrupt': '此文件已损坏。',
  'core.reason.source_protected': '此文件受到复制保护。',
  'core.reason.access_denied': '您无权访问此内容。',
  'core.reason.server_error': '服务器出现问题。',
  'core.reason.server_busy': '服务器正忙于其他观看者。',
  'core.reason.server_cannot_make': '此服务器无法制作另一个版本。',
  'core.reason.offer_stale': '文件已更改。',
  'core.reason.stopped_by_user': '已停止。',
  'core.reason.engine_failed': '无法启动播放器。',
  'core.reason.unexplained_error': '无法在这里播放。',
  'core.reason.nothing_left': '此内容没有任何版本可在此播放：{reason}。',
};

export default zhTranslations;
