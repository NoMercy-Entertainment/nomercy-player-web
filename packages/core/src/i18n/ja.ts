// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Japanese core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ja',
 *   translations: {
 *     ...defaultTranslations,
 *     ja: jaTranslations,
 *   },
 * });
 */
export const jaTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'インターネット接続がありません。',
  'core.network.timeout': 'サーバーの応答に時間がかかりすぎています。',
  'core.network.serverError': 'サーバーに問題があります。しばらくしてからもう一度お試しください。',
  'core.network.notFound': 'そのコンテンツが見つかりません。',
  'core.network.rateLimited': 'リクエストが多すぎます。スローダウンしてください。',

  // Auth
  'core.auth.unauthenticated': 'もう一度ログインしてください。',
  'core.auth.forbidden': 'アカウントにこのコンテンツへのアクセス権がありません。',
  'core.auth.refreshFailed': 'セッションを更新できませんでした。再度サインインしてください。',

  // Browser policy
  'core.policy.autoplayBlocked': '再生を開始するには、どこかをタップまたはクリックしてください。',
  'core.policy.userGestureRequired': 'タップして音声を有効にします。',
  'core.policy.pipDenied': 'このコンテキストでは、ピクチャインピクチャは許可されていません。',
  'core.policy.fullscreenDenied': 'このコンテキストではフルスクリーンは許可されていません。',
  'core.policy.wakeLockDenied': '再生中に画面が暗くなる可能性があります。',

  // Media
  'core.media.unsupported': 'このデバイスではこの形式を再生できません。',

  'core.player.problem': 'プレーヤーに問題があります。',
  'core.subtitles.unavailable': '字幕を利用できません。',
  'core.cast.stopped': 'キャストが停止しました。',
  'core.cast.unavailable': 'キャストを利用できません。',
  'core.cast.requestFailed': 'キャスト先のデバイスがこのリクエストを完了できません。',
  'core.lyrics.unavailable': '歌詞を利用できません。',
  'core.policy.outputPickUnavailable': 'このデバイスでは音声出力を変更できません。',
  'core.policy.audioOutputBlocked': '音声出力の変更がブロックされました。',
  'core.policy.audioOutputPermissionDenied': 'この音声出力の使用が許可されませんでした。',
  'core.policy.audioOutputGone': 'この音声出力はもう使えません。',
  'core.policy.audioOutputFailed': '音声出力を変更できませんでした。',
  'core.policy.audioOutputTimeout': '音声出力から時間内に応答がありませんでした。',
  'core.media.video': 'このデバイスは、この動画を再生できません。',
  'core.media.screen': 'このスクリーンは、この動画を表示できません。',
  'core.media.sound': 'このデバイスは、この音声を再生できません。',
  'core.media.output': 'お使いの音声出力は、この音声を受け付けません。',
  'core.media.decodeFailed': '再生に失敗しました — 次の利用可能なソースに切り替わります。',
  'core.media.allDecodeFailed': 'ここでは再生できません。',

  // DRM
  'core.drm.outputProtection': 'ディスプレイはこのコンテンツの保護要件を満たしていません。',
  'core.drm.licenseFailed': 'このコンテンツのライセンスを取得できませんでした。',
  'core.drm.keySystemUnsupported': 'このデバイスでは保護されたファイルを再生できません。',

  // State / dev
  'core.state.queueEmpty': 'キューには何もありません。',
  'core.state.notReady': 'プレーヤーはまだ準備ができていません。',

  // A11y announcements
  'core.a11y.playing': '{title}を再生中',
  'core.a11y.paused': '一時停止',
  'core.a11y.stopped': '停止',
  'core.a11y.seeking': '{time}をシーク中',
  'core.a11y.trackChange': '現在{title}を再生中',
  'core.a11y.error': '再生中にエラーが発生しました',
  'core.a11y.muted': 'ミュート',
  'core.a11y.unmuted': 'ミュート解除',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': '再生が一時停止されました — 別のタブが再生されています。',
  'plugin.media-session.unsupported': 'OSメディアコントロールはこのブラウザで利用できません。',

  'core.reason.video_codec_missing': 'このデバイスは{codec}のビデオを再生できません。',
  'core.reason.sound_codec_missing': 'このデバイスは{codec}の音声を再生できません。',
  'core.reason.container_unsupported': 'このプレーヤーは{source}ファイルを開けません。',
  'core.reason.video_profile_unsupported': 'このデバイスは、この種類の{codec}を再生できません。',
  'core.reason.video_chroma_unsupported': 'このデバイスは{source}の色の情報を表示できません。',
  'core.reason.video_bit_depth_unsupported': 'この動画は{source}ビットです。このデバイスは{device}ビットまで再生します。',
  'core.reason.video_hdr_format_unsupported': 'このデバイスはHDRバージョン{source}を再生できません。',
  'core.reason.video_size_unsupported': '映像が大きすぎて、このデバイスでは表示できません。',
  'core.reason.video_frame_rate_unsupported': 'この動画は毎秒{source}フレームです。このデバイスは{device}まで再生します。',
  'core.reason.video_level_unsupported': 'この動画はこのデバイスには負荷が大きすぎます。',
  'core.reason.video_bitrate_unsupported': 'この動画は、このデバイスが読み込める量より多くのデータを含んでいます。',
  'core.reason.video_interlaced_unsupported': 'このデバイスはインターレース映像を再生できません。',
  'core.reason.screen_no_hdr': 'このスクリーンはHDRを表示できません。',
  'core.reason.screen_hdr_format_unsupported': 'このスクリーンは{source}を表示できません。',
  'core.reason.sound_version_unsupported': 'このデバイスは、この{codec}音声のバージョンを再生できません。',
  'core.reason.sound_channels_unsupported': '音声は{source}チャンネルです。このデバイスは{device}チャンネルまで再生します。',
  'core.reason.sound_sample_rate_unsupported': 'このデバイスは{source} Hzの音声を再生できません。',
  'core.reason.sound_bit_depth_unsupported': 'このデバイスは{source}ビットの音声を再生できません。',
  'core.reason.output_passthrough_unsupported': 'お使いのスピーカーまたはレシーバーは{source}の音声を受け付けません。',
  'core.reason.output_channels_unsupported': 'お使いの音声出力は{device}チャンネルまで対応しています。',
  'core.reason.output_sample_rate_unsupported': 'お使いの音声出力は{source} Hzを受け付けません。',
  'core.reason.video_property_unsupported': 'このデバイスは、この動画（{property}）を再生できません。',
  'core.reason.screen_property_unsupported': 'このスクリーンは、この動画（{property}）を表示できません。',
  'core.reason.sound_property_unsupported': 'このデバイスは、この音声（{property}）を再生できません。',
  'core.reason.output_property_unsupported': 'お使いの音声出力は、この音声（{property}）を受け付けません。',
  'core.reason.container_codec_pair_unsupported': 'このプレーヤーは、この種類のファイルの{codec}を再生できません。',
  'core.reason.video_combination_unsupported': 'この解像度とフレームレートの組み合わせは、このデバイスには重すぎます。',
  'core.reason.sound_combination_unsupported': 'このデバイスは、この形式のこの音声を再生できません。',
  'core.reason.measured_decode_error': 'このバージョンは、このデバイスで停止しました。',
  'core.reason.measured_black_picture': 'このバージョンは、このデバイスで映像が表示されませんでした。',
  'core.reason.measured_no_sound': 'このバージョンは、このデバイスで音が出ませんでした。',
  'core.reason.device_hot': 'このデバイスは、この画質には熱くなりすぎています。',
  'core.reason.device_busy': 'このデバイスは、この画質には忙しすぎます。',
  'core.reason.power_saving': '省電力モードがオンです。',
  'core.reason.low_memory': 'このデバイスはメモリが不足しています。',
  'core.reason.decoders_in_use': '別のアプリが動画を再生しています。',
  'core.reason.screen_hdcp_missing': 'ケーブルまたはスクリーンが、保護された映像を許可していません。',
  'core.reason.turned_off_by_user': '設定でオフになっています。',
  'core.reason.output_in_use': '別のアプリが音声出力を使用しています。',
  'core.reason.line_too_slow': 'お使いの接続は、このバージョンには遅すぎます。',
  'core.reason.system_says_smooth': '問題なく再生できます。',
  'core.reason.system_says_yes': '開くことができます。',
  'core.reason.system_says_rough': '再生できますが、カクつくことがあります。',
  'core.reason.no_decoder_chip': 'ビデオチップなしで再生するため、カクつくことがあります。',
  'core.reason.measured_smooth': '以前、このデバイスで問題なく再生できました。',
  'core.reason.measured_dropped_frames': '以前、このデバイスでカクつきがありました。',
  'core.reason.screen_shows_range': 'スクリーンはそのまま表示します。',
  'core.reason.screen_shows_base_range': 'スクリーンは、このHDR動画を追加データなしで表示します。',
  'core.reason.screen_range_mapped': 'HDRは通常の色として表示されます。',
  'core.reason.output_plays': '音声が再生されます。',
  'core.reason.output_passthrough': '音声は変換されず、レシーバーに送られます。',
  'core.reason.output_bit_perfect': '音声は一切変更されません。',
  'core.reason.output_resampled': '音声は別のサンプルレートに変換されます。',
  'core.reason.output_downmixed': 'サラウンドは、より少ないチャンネルで再生されます。',
  'core.reason.line_fits': 'お使いの接続は十分な速度です。',
  'core.reason.system_no_answer': 'デバイスから応答がありませんでした。再試行します。',
  'core.reason.system_unreliable': 'デバイスの応答は信頼できません。再試行します。',
  'core.reason.source_value_missing': 'このファイルに関する情報が不足しています。再試行します。',
  'core.reason.line_not_measured': '接続はまだ測定されていません。',
  'core.reason.network_unreachable': 'サーバーに接続できません。',
  'core.reason.source_missing': 'このファイルは現在サーバーにありません。',
  'core.reason.source_corrupt': 'このファイルは破損しています。',
  'core.reason.source_protected': 'このファイルはコピーが保護されています。',
  'core.reason.access_denied': 'これにアクセスする権限がありません。',
  'core.reason.server_error': 'サーバーに問題があります。',
  'core.reason.server_busy': 'サーバーは他の視聴者で混み合っています。',
  'core.reason.server_cannot_make': 'このサーバーは別のバージョンを作成できません。',
  'core.reason.offer_stale': 'ファイルが変更されました。',
  'core.reason.stopped_by_user': '停止しました。',
  'core.reason.engine_failed': 'プレーヤーを起動できません。',
  'core.reason.unexplained_error': 'ここでは再生できません。',
  'core.reason.nothing_left': 'ここで再生できるバージョンがありません: {reason}。',
};

export default jaTranslations;
