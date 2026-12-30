// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Korean core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ko',
 *   translations: {
 *     ...defaultTranslations,
 *     ko: koTranslations,
 *   },
 * });
 */
export const koTranslations: Record<string, string> = {
  // Network
  'core.network.offline': '인터넷 연결이 없습니다.',
  'core.network.timeout': '서버 응답이 너무 오래 걸립니다.',
  'core.network.serverError': '서버에 문제가 있습니다. 잠시 후 다시 시도하세요.',
  'core.network.notFound': '해당 콘텐츠를 찾을 수 없습니다.',
  'core.network.rateLimited': '요청이 너무 많습니다. 속도를 낮추세요.',

  // Auth
  'core.auth.unauthenticated': '다시 로그인하세요.',
  'core.auth.forbidden': '계정이 이 콘텐츠에 액세스할 수 없습니다.',
  'core.auth.refreshFailed': '세션을 새로 고칠 수 없습니다. 다시 로그인하세요.',

  // Browser policy
  'core.policy.autoplayBlocked': '재생을 시작하려면 아무데나 탭하거나 클릭하세요.',
  'core.policy.userGestureRequired': '오디오를 활성화하려면 탭하세요.',
  'core.policy.pipDenied': '이 컨텍스트에서는 화면 속 화면이 허용되지 않습니다.',
  'core.policy.fullscreenDenied': '이 컨텍스트에서는 전체 화면이 허용되지 않습니다.',
  'core.policy.wakeLockDenied': '재생 중에 화면이 어두워질 수 있습니다.',

  // Media
  'core.media.unsupported': '이 기기는 이 형식을 재생할 수 없습니다.',

  'core.player.problem': '플레이어에 문제가 있습니다.',
  'core.subtitles.unavailable': '자막을 사용할 수 없습니다.',
  'core.cast.stopped': '전송이 중단되었습니다.',
  'core.cast.unavailable': '전송을 사용할 수 없습니다.',
  'core.cast.requestFailed': '전송 대상 기기에서 이 요청을 완료할 수 없습니다.',
  'core.lyrics.unavailable': '가사를 사용할 수 없습니다.',
  'core.policy.outputPickUnavailable': '이 기기에서는 소리 출력을 변경할 수 없습니다.',
  'core.policy.audioOutputBlocked': '오디오 출력 변경이 차단되었습니다.',
  'core.policy.audioOutputPermissionDenied': '이 오디오 출력의 사용 권한이 거부되었습니다.',
  'core.policy.audioOutputGone': '이 오디오 출력은 더 이상 사용할 수 없습니다.',
  'core.policy.audioOutputFailed': '오디오 출력을 변경할 수 없습니다.',
  'core.policy.audioOutputTimeout': '오디오 출력이 제시간에 응답하지 않았습니다.',
  'core.media.video': '이 기기는 이 영상을 재생하지 않습니다.',
  'core.media.screen': '이 화면은 이 영상을 표시할 수 없습니다.',
  'core.media.sound': '이 기기는 이 오디오를 재생하지 않습니다.',
  'core.media.output': '오디오 출력이 이 오디오를 받지 않습니다.',
  'core.media.decodeFailed': '재생 실패 — 다음 사용 가능한 소스로 전환 중입니다.',
  'core.media.allDecodeFailed': '여기서는 재생할 수 없습니다.',

  // DRM
  'core.drm.outputProtection': '디스플레이가 이 콘텐츠의 보호 요구 사항을 충족하지 않습니다.',
  'core.drm.licenseFailed': '이 콘텐츠에 대한 라이선스를 얻을 수 없습니다.',
  'core.drm.keySystemUnsupported': '이 기기는 보호된 파일을 재생할 수 없습니다.',

  // State / dev
  'core.state.queueEmpty': '큐에 아무것도 없습니다.',
  'core.state.notReady': '플레이어가 아직 준비되지 않았습니다.',

  // A11y announcements
  'core.a11y.playing': '{title} 재생 중',
  'core.a11y.paused': '일시 중지됨',
  'core.a11y.stopped': '중지됨',
  'core.a11y.seeking': '{time}으로 검색 중',
  'core.a11y.trackChange': '현재 {title} 재생 중',
  'core.a11y.error': '재생 중 오류가 발생했습니다',
  'core.a11y.muted': '음소거',
  'core.a11y.unmuted': '음소거 해제',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': '재생이 일시 중지됨 — 다른 탭이 지금 재생 중입니다.',
  'plugin.media-session.unsupported': 'OS 미디어 컨트롤을 이 브라우저에서 사용할 수 없습니다.',

  'core.reason.video_codec_missing': '이 기기는 {codec} 비디오를 재생할 수 없습니다.',
  'core.reason.sound_codec_missing': '이 기기는 {codec} 오디오를 재생할 수 없습니다.',
  'core.reason.container_unsupported': '이 플레이어는 {source} 파일을 열 수 없습니다.',
  'core.reason.video_profile_unsupported': '이 기기는 이 종류의 {codec}을(를) 재생하지 않습니다.',
  'core.reason.video_chroma_unsupported': '이 기기는 {source} 색상 정보를 표시하지 않습니다.',
  'core.reason.video_bit_depth_unsupported': '영상은 {source}비트입니다. 이 기기는 최대 {device}비트까지 재생합니다.',
  'core.reason.video_hdr_format_unsupported': '이 기기는 HDR 버전 {source}을(를) 재생하지 않습니다.',
  'core.reason.video_size_unsupported': '이 기기에는 영상 크기가 너무 큽니다.',
  'core.reason.video_frame_rate_unsupported': '영상은 초당 {source} 프레임입니다. 이 기기는 최대 {device}까지 재생합니다.',
  'core.reason.video_level_unsupported': '이 기기에는 영상이 너무 무겁습니다.',
  'core.reason.video_bitrate_unsupported': '영상에 이 기기가 읽을 수 있는 양보다 많은 데이터가 들어 있습니다.',
  'core.reason.video_interlaced_unsupported': '이 기기는 인터레이스 영상을 재생하지 않습니다.',
  'core.reason.screen_no_hdr': '이 화면은 HDR을 표시하지 않습니다.',
  'core.reason.screen_hdr_format_unsupported': '이 화면은 {source}을(를) 표시하지 않습니다.',
  'core.reason.sound_version_unsupported': '이 기기는 이 버전의 {codec} 오디오를 재생하지 않습니다.',
  'core.reason.sound_channels_unsupported': '오디오는 {source}채널입니다. 이 기기는 최대 {device}채널까지 재생합니다.',
  'core.reason.sound_sample_rate_unsupported': '이 기기는 {source} Hz 오디오를 재생하지 않습니다.',
  'core.reason.sound_bit_depth_unsupported': '이 기기는 {source}비트 오디오를 재생하지 않습니다.',
  'core.reason.output_passthrough_unsupported': '스피커나 리시버가 {source} 오디오를 받지 않습니다.',
  'core.reason.output_channels_unsupported': '오디오 출력은 최대 {device}채널까지 받습니다.',
  'core.reason.output_sample_rate_unsupported': '오디오 출력이 {source} Hz를 받지 않습니다.',
  'core.reason.video_property_unsupported': '이 기기는 이 영상을 재생하지 않습니다 ({property}).',
  'core.reason.screen_property_unsupported': '이 화면은 이 영상을 표시할 수 없습니다 ({property}).',
  'core.reason.sound_property_unsupported': '이 기기는 이 오디오를 재생하지 않습니다 ({property}).',
  'core.reason.output_property_unsupported': '오디오 출력이 이 오디오를 받지 않습니다 ({property}).',
  'core.reason.container_codec_pair_unsupported': '이 플레이어는 이런 종류의 파일에서 {codec}을(를) 재생하지 않습니다.',
  'core.reason.video_combination_unsupported': '이 크기와 프레임 속도가 함께라면 이 기기에는 너무 무겁습니다.',
  'core.reason.sound_combination_unsupported': '이 기기는 이 형태의 이 오디오를 재생하지 않습니다.',
  'core.reason.measured_decode_error': '이 버전은 이 기기에서 멈췄습니다.',
  'core.reason.measured_black_picture': '이 버전은 이 기기에서 화면이 나오지 않았습니다.',
  'core.reason.measured_no_sound': '이 버전은 이 기기에서 소리가 나지 않았습니다.',
  'core.reason.device_hot': '이 품질에는 기기가 너무 뜨겁습니다.',
  'core.reason.device_busy': '이 품질에는 기기가 너무 바쁩니다.',
  'core.reason.power_saving': '절전 모드가 켜져 있습니다.',
  'core.reason.low_memory': '기기의 메모리가 부족합니다.',
  'core.reason.decoders_in_use': '다른 앱이 동영상을 재생 중입니다.',
  'core.reason.screen_hdcp_missing': '케이블 또는 화면이 보호된 영상을 허용하지 않습니다.',
  'core.reason.turned_off_by_user': '설정에서 이 기능이 꺼져 있습니다.',
  'core.reason.output_in_use': '다른 앱이 오디오 출력을 사용 중입니다.',
  'core.reason.line_too_slow': '연결이 이 버전에 비해 너무 느립니다.',
  'core.reason.system_says_smooth': '잘 재생됩니다.',
  'core.reason.system_says_yes': '열 수 있습니다.',
  'core.reason.system_says_rough': '재생되지만 끊길 수 있습니다.',
  'core.reason.no_decoder_chip': '영상 칩 없이 재생되어 끊길 수 있습니다.',
  'core.reason.measured_smooth': '이전에 이 기기에서 잘 재생되었습니다.',
  'core.reason.measured_dropped_frames': '이전에 이 기기에서 끊겼습니다.',
  'core.reason.screen_shows_range': '화면이 있는 그대로 보여줍니다.',
  'core.reason.screen_shows_base_range': '화면이 이 HDR 영상을 추가 데이터 없이 보여줍니다.',
  'core.reason.screen_range_mapped': 'HDR은 일반 색상으로 표시됩니다.',
  'core.reason.output_plays': '오디오가 재생됩니다.',
  'core.reason.output_passthrough': '오디오가 변경되지 않고 리시버로 갑니다.',
  'core.reason.output_bit_perfect': '오디오가 전혀 변경되지 않습니다.',
  'core.reason.output_resampled': '오디오가 다른 샘플 레이트로 변환됩니다.',
  'core.reason.output_downmixed': '서라운드가 더 적은 채널로 재생됩니다.',
  'core.reason.line_fits': '연결 속도가 충분히 빠릅니다.',
  'core.reason.system_no_answer': '기기가 응답하지 않았습니다. 다시 시도합니다.',
  'core.reason.system_unreliable': '기기의 응답을 믿을 수 없습니다. 다시 시도합니다.',
  'core.reason.source_value_missing': '이 파일에 대한 정보 하나가 없습니다. 다시 시도합니다.',
  'core.reason.line_not_measured': '연결이 아직 측정되지 않았습니다.',
  'core.reason.network_unreachable': '서버에 연결할 수 없습니다.',
  'core.reason.source_missing': '이 파일은 지금 서버에 없습니다.',
  'core.reason.source_corrupt': '이 파일은 손상되었습니다.',
  'core.reason.source_protected': '이 파일은 복사가 보호되어 있습니다.',
  'core.reason.access_denied': '이 항목에 대한 접근 권한이 없습니다.',
  'core.reason.server_error': '서버에 문제가 있습니다.',
  'core.reason.server_busy': '서버가 다른 시청자 때문에 바쁩니다.',
  'core.reason.server_cannot_make': '이 서버는 다른 버전을 만들 수 없습니다.',
  'core.reason.offer_stale': '파일이 바뀌었습니다.',
  'core.reason.stopped_by_user': '중지됨.',
  'core.reason.engine_failed': '플레이어를 시작할 수 없습니다.',
  'core.reason.unexplained_error': '여기서는 재생할 수 없습니다.',
  'core.reason.nothing_left': '이 콘텐츠의 어떤 버전도 여기서 재생되지 않습니다: {reason}.',
};

export default koTranslations;
