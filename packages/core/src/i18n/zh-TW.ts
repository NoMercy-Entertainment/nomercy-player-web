// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Chinese (Traditional) core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'zh-TW',
 *   translations: {
 *     ...defaultTranslations,
 *     zh-TW: zhTwTranslations,
 *   },
 * });
 */
export const zhTwTranslations: Record<string, string> = {
  // Network
  'core.network.offline': '沒有網際網路連線。',
  'core.network.timeout': '伺服器回應時間過長。',
  'core.network.serverError': '伺服器出現問題。請稍候再試。',
  'core.network.notFound': '找不到該內容。',
  'core.network.rateLimited': '請求過多。請減速。',

  // Auth
  'core.auth.unauthenticated': '請重新登入。',
  'core.auth.forbidden': '您的帳戶無權存取此內容。',
  'core.auth.refreshFailed': '無法重新整理您的工作階段。請重新登入。',

  // Browser policy
  'core.policy.autoplayBlocked': '按一下或輕觸任意位置即可開始播放。',
  'core.policy.userGestureRequired': '輕觸以啟用音訊。',
  'core.policy.pipDenied': '此內容中不允許使用子母畫面。',
  'core.policy.fullscreenDenied': '此內容中不允許全螢幕。',
  'core.policy.wakeLockDenied': '播放時螢幕可能會變暗。',

  // Media
  'core.media.unsupported': '此裝置無法播放這種格式。',

  'core.player.problem': '播放器有問題。',
  'core.subtitles.unavailable': '無法使用字幕。',
  'core.cast.stopped': '投放已停止。',
  'core.cast.unavailable': '無法投放。',
  'core.cast.requestFailed': '接收裝置無法完成這項要求。',
  'core.lyrics.unavailable': '歌詞無法使用。',
  'core.policy.outputPickUnavailable': '此裝置無法變更音訊輸出。',
  'core.policy.audioOutputBlocked': '音訊輸出切換遭到封鎖。',
  'core.policy.audioOutputPermissionDenied': '使用此音訊輸出的權限遭到拒絕。',
  'core.policy.audioOutputGone': '此音訊輸出已無法使用。',
  'core.policy.audioOutputFailed': '無法切換音訊輸出。',
  'core.policy.audioOutputTimeout': '音訊輸出未及時回應。',
  'core.media.video': '此裝置無法播放這段影片。',
  'core.media.screen': '此螢幕無法顯示這段影片。',
  'core.media.sound': '此裝置無法播放這段音訊。',
  'core.media.output': '您的音訊輸出不接受這段音訊。',
  'core.media.decodeFailed': '播放失敗 — 切換到下一個可用的來源。',
  'core.media.allDecodeFailed': '無法在這裡播放。',

  // DRM
  'core.drm.outputProtection': '您的顯示器不符合此內容的保護要求。',
  'core.drm.licenseFailed': '無法取得此內容的授權。',
  'core.drm.keySystemUnsupported': '此裝置無法播放受保護的檔案。',

  // State / dev
  'core.state.queueEmpty': '佇列中沒有項目。',
  'core.state.notReady': '播放器尚未就緒。',

  // A11y announcements
  'core.a11y.playing': '播放 {title}',
  'core.a11y.paused': '已暫停',
  'core.a11y.stopped': '已停止',
  'core.a11y.seeking': '尋求 {time}',
  'core.a11y.trackChange': '現在播放 {title}',
  'core.a11y.error': '播放期間發生錯誤',
  'core.a11y.muted': '已靜音',
  'core.a11y.unmuted': '音訊已啟用',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': '播放已暫停 — 另一個標籤現在正在播放。',
  'plugin.media-session.unsupported': '此瀏覽器中無法使用作業系統媒體控制。',
  // 原因：裝置與螢幕
  'core.reason.video_codec_missing': '此裝置無法播放 {codec} 影片。',
  'core.reason.sound_codec_missing': '此裝置無法播放 {codec} 音訊。',
  'core.reason.container_unsupported': '此播放器無法開啟 {source} 檔案。',
  'core.reason.video_profile_unsupported': '此裝置無法播放這種 {codec}。',
  'core.reason.video_chroma_unsupported': '此裝置無法顯示 {source} 色彩細節。',
  'core.reason.video_bit_depth_unsupported': '影片為 {source} 位元。此裝置最高可播放 {device} 位元。',
  'core.reason.video_hdr_format_unsupported': '此裝置無法播放 HDR 版本 {source}。',
  'core.reason.video_size_unsupported': '畫面對此裝置來說太大。',
  'core.reason.video_frame_rate_unsupported': '影片每秒有 {source} 格。此裝置最高可播放 {device}。',
  'core.reason.video_level_unsupported': '此影片對此裝置來說太吃力。',
  'core.reason.video_bitrate_unsupported': '影片所含的資料比此裝置能讀取的還多。',
  'core.reason.video_interlaced_unsupported': '此裝置無法播放交錯式影片。',
  'core.reason.screen_no_hdr': '此螢幕無法顯示 HDR。',
  'core.reason.screen_hdr_format_unsupported': '此螢幕無法顯示 {source}。',
  'core.reason.sound_version_unsupported': '此裝置無法播放這個版本的 {codec} 音訊。',
  'core.reason.sound_channels_unsupported': '音訊有 {source} 聲道。此裝置最高可播放 {device}。',
  'core.reason.sound_sample_rate_unsupported': '此裝置無法播放 {source} Hz 的音訊。',
  'core.reason.sound_bit_depth_unsupported': '此裝置無法播放 {source} 位元的音訊。',
  'core.reason.output_passthrough_unsupported': '您的喇叭或接收器不接受 {source} 音訊。',
  'core.reason.output_channels_unsupported': '您的音訊輸出最多接受 {device} 聲道。',
  'core.reason.output_sample_rate_unsupported': '您的音訊輸出不接受 {source} Hz。',
  'core.reason.video_property_unsupported': '此裝置無法播放這段影片（{property}）。',
  'core.reason.screen_property_unsupported': '此螢幕無法顯示這段影片（{property}）。',
  'core.reason.sound_property_unsupported': '此裝置無法播放這段音訊（{property}）。',
  'core.reason.output_property_unsupported': '您的音訊輸出不接受這段音訊（{property}）。',
  'core.reason.container_codec_pair_unsupported': '此播放器無法在這種檔案中播放 {codec}。',
  'core.reason.video_combination_unsupported': '此尺寸與影格率合在一起，對此裝置來說太高了。',
  'core.reason.sound_combination_unsupported': '此裝置無法以這種形式播放這段音訊。',

  // 原因：在此裝置上測得
  'core.reason.measured_decode_error': '此版本在此裝置上停止了。',
  'core.reason.measured_black_picture': '此版本在此裝置上沒有顯示畫面。',
  'core.reason.measured_no_sound': '此版本在此裝置上沒有聲音。',

  // 原因：目前
  'core.reason.device_hot': '此品質下裝置溫度太高。',
  'core.reason.device_busy': '此品質下裝置太忙碌。',
  'core.reason.power_saving': '省電模式已開啟。',
  'core.reason.low_memory': '裝置記憶體不足。',
  'core.reason.decoders_in_use': '其他應用程式正在播放影片。',
  'core.reason.screen_hdcp_missing': '線材或螢幕不允許受保護的影片。',
  'core.reason.turned_off_by_user': '這個選項在設定中已關閉。',
  'core.reason.output_in_use': '其他應用程式正在使用音訊輸出。',
  'core.reason.line_too_slow': '您的連線對此版本來說太慢。',

  // 原因：現在可以用的
  'core.reason.system_says_smooth': '播放順暢。',
  'core.reason.system_says_yes': '可以開啟。',
  'core.reason.system_says_rough': '可以播放，但可能會卡頓。',
  'core.reason.no_decoder_chip': '沒有影片晶片也能播放，因此可能會卡頓。',
  'core.reason.measured_smooth': '之前在此裝置上播放順暢。',
  'core.reason.measured_dropped_frames': '之前在此裝置上曾經卡頓。',
  'core.reason.screen_shows_range': '螢幕會按原樣顯示。',
  'core.reason.screen_shows_base_range': '螢幕會顯示此 HDR 影片，但不含額外資料。',
  'core.reason.screen_range_mapped': 'HDR 會以一般色彩顯示。',
  'core.reason.output_plays': '音訊正在播放。',
  'core.reason.output_passthrough': '音訊會原封不動送到您的接收器。',
  'core.reason.output_bit_perfect': '音訊完全不會被改變。',
  'core.reason.output_resampled': '音訊會被轉換為另一個取樣率。',
  'core.reason.output_downmixed': '環繞音效會以較少的聲道播放。',
  'core.reason.line_fits': '您的連線夠快。',

  // 原因：未知
  'core.reason.system_no_answer': '裝置沒有回應。我們會再試一次。',
  'core.reason.system_unreliable': '無法信任裝置的回應。我們會再試一次。',
  'core.reason.source_value_missing': '缺少此檔案的某項資訊。我們會再試一次。',
  'core.reason.line_not_measured': '尚未測量連線。',

  // 原因：伺服器與檔案
  'core.reason.network_unreachable': '無法連上伺服器。',
  'core.reason.source_missing': '此檔案目前不在伺服器上。',
  'core.reason.source_corrupt': '此檔案已損壞。',
  'core.reason.source_protected': '此檔案受到複製保護。',
  'core.reason.access_denied': '您無權存取此內容。',
  'core.reason.server_error': '伺服器有問題。',
  'core.reason.server_busy': '伺服器正忙於其他觀看者。',
  'core.reason.server_cannot_make': '此伺服器無法製作另一個版本。',
  'core.reason.offer_stale': '檔案已變更。',
  'core.reason.stopped_by_user': '已停止。',
  'core.reason.engine_failed': '無法啟動播放器。',
  'core.reason.unexplained_error': '無法在這裡播放。',
  'core.reason.nothing_left': '此內容沒有任何版本可在此播放：{reason}。',
};

export default zhTwTranslations;
