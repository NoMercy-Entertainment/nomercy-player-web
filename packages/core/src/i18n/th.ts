// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Thai core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'th',
 *   translations: {
 *     ...defaultTranslations,
 *     th: thTranslations,
 *   },
 * });
 */
export const thTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'ไม่มีการเชื่อมต่ออินเทอร์เน็ต',
  'core.network.timeout': 'เซิร์ฟเวอร์ใช้เวลาตอบกลับนานเกินไป',
  'core.network.serverError': 'เซิร์ฟเวอร์มีปัญหา ลองใหม่ในไม่ช่วงนี้',
  'core.network.notFound': 'ไม่พบเนื้อหานั้น',
  'core.network.rateLimited': 'คำขอมากเกินไป โปรดช้าลง',

  // Auth
  'core.auth.unauthenticated': 'โปรดลงชื่อเข้าใช้อีกครั้ง',
  'core.auth.forbidden': 'บัญชีของคุณไม่มีสิทธิ์เข้าถึงเนื้อหานี้',
  'core.auth.refreshFailed': 'ไม่สามารถรีเฟรชเซสชันของคุณ เข้าสู่ระบบอีกครั้ง',

  // Browser policy
  'core.policy.autoplayBlocked': 'แตะหรือคลิกที่ใดก็ได้เพื่อเริ่มการเล่น',
  'core.policy.userGestureRequired': 'แตะเพื่อเปิดใช้เสียง',
  'core.policy.pipDenied': 'ไม่อนุญาตให้ใช้รูปภาพในรูปภาพในบริบทนี้',
  'core.policy.fullscreenDenied': 'ไม่อนุญาตให้ใช้เต็มหน้าจออบ',
  'core.policy.wakeLockDenied': 'หน้าจออาจมืดลงในระหว่างการเล่น',

  // Media
  'core.media.unsupported': 'อุปกรณ์นี้เล่นรูปแบบนี้ไม่ได้',

  'core.player.problem': 'เครื่องเล่นมีปัญหา',
  'core.subtitles.unavailable': 'คำบรรยายไม่พร้อมใช้งาน',
  'core.cast.stopped': 'หยุดแคสต์แล้ว',
  'core.cast.unavailable': 'แคสต์ไม่ได้',
  'core.cast.requestFailed': 'อุปกรณ์รับแคสต์ไม่สามารถดำเนินการตามคำขอนี้ได้',
  'core.lyrics.unavailable': 'ไม่มีเนื้อเพลง',
  'core.policy.outputPickUnavailable': 'เปลี่ยนเอาต์พุตเสียงบนอุปกรณ์นี้ไม่ได้',
  'core.policy.audioOutputBlocked': 'การเปลี่ยนเอาต์พุตเสียงถูกบล็อก',
  'core.policy.audioOutputPermissionDenied': 'ไม่ได้รับอนุญาตให้ใช้เอาต์พุตเสียงนี้',
  'core.policy.audioOutputGone': 'เอาต์พุตเสียงนี้ไม่พร้อมใช้งานอีกต่อไป',
  'core.policy.audioOutputFailed': 'เปลี่ยนเอาต์พุตเสียงไม่ได้',
  'core.policy.audioOutputTimeout': 'เอาต์พุตเสียงไม่ตอบสนองภายในเวลาที่กำหนด',
  'core.media.video': 'อุปกรณ์นี้ไม่เล่นวิดีโอนี้',
  'core.media.screen': 'หน้าจอนี้แสดงวิดีโอนี้ไม่ได้',
  'core.media.sound': 'อุปกรณ์นี้ไม่เล่นเสียงนี้',
  'core.media.output': 'เอาต์พุตเสียงของคุณไม่รับเสียงนี้',
  'core.media.decodeFailed': 'การเล่นล้มเหลว — การสลับไปยังแหล่งที่มาถัดไป',
  'core.media.allDecodeFailed': 'เล่นสิ่งนี้ที่นี่ไม่ได้',

  // DRM
  'core.drm.outputProtection': 'จอแสดงผลของคุณไม่เป็นไปตามข้อกำหนดการป้องกันสำหรับเนื้อหานี้',
  'core.drm.licenseFailed': 'ไม่สามารถรับใบอนุญาตสำหรับเนื้อหานี้',
  'core.drm.keySystemUnsupported': 'อุปกรณ์นี้เล่นไฟล์ที่มีการป้องกันไม่ได้',

  // State / dev
  'core.state.queueEmpty': 'ไม่มีอะไรในคิว',
  'core.state.notReady': 'ผู้เล่นยังไม่พร้อม',

  // A11y announcements
  'core.a11y.playing': 'เล่น {title}',
  'core.a11y.paused': 'หยุดชั่วคราว',
  'core.a11y.stopped': 'หยุด',
  'core.a11y.seeking': 'ค้นหา {time}',
  'core.a11y.trackChange': 'เล่น {title} ในขณะนี้',
  'core.a11y.error': 'เกิดข้อผิดพลาดระหว่างการเล่น',
  'core.a11y.muted': 'ปิดเสียง',
  'core.a11y.unmuted': 'เสียงเปิด',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'การเล่นหยุดชั่วคราว — แท็บอื่นเล่นในขณะนี้',
  'plugin.media-session.unsupported': 'ควบคุมสื่อ OS ไม่พร้อมใช้งานในเบราว์เซอร์นี้',

  // เหตุผล: อุปกรณ์และหน้าจอ
  'core.reason.video_codec_missing': 'อุปกรณ์นี้เล่นวิดีโอ {codec} ไม่ได้',
  'core.reason.sound_codec_missing': 'อุปกรณ์นี้เล่นเสียง {codec} ไม่ได้',
  'core.reason.container_unsupported': 'เครื่องเล่นนี้ไม่เปิดไฟล์ {source}',
  'core.reason.video_profile_unsupported': 'อุปกรณ์นี้ไม่เล่น {codec} ประเภทนี้',
  'core.reason.video_chroma_unsupported': 'อุปกรณ์นี้ไม่แสดงรายละเอียดสี {source}',
  'core.reason.video_bit_depth_unsupported': 'วิดีโอเป็น {source} บิต อุปกรณ์นี้เล่นได้สูงสุด {device} บิต',
  'core.reason.video_hdr_format_unsupported': 'อุปกรณ์นี้ไม่เล่นเวอร์ชัน HDR {source}',
  'core.reason.video_size_unsupported': 'ภาพใหญ่เกินไปสำหรับอุปกรณ์นี้',
  'core.reason.video_frame_rate_unsupported': 'วิดีโอมี {source} เฟรมต่อวินาที อุปกรณ์นี้เล่นได้สูงสุด {device}',
  'core.reason.video_level_unsupported': 'วิดีโอหนักเกินไปสำหรับอุปกรณ์นี้',
  'core.reason.video_bitrate_unsupported': 'วิดีโอมีข้อมูลมากกว่าที่อุปกรณ์นี้อ่านได้',
  'core.reason.video_interlaced_unsupported': 'อุปกรณ์นี้ไม่เล่นวิดีโอแบบ interlaced',
  'core.reason.screen_no_hdr': 'หน้าจอนี้ไม่แสดง HDR',
  'core.reason.screen_hdr_format_unsupported': 'หน้าจอนี้ไม่แสดง {source}',
  'core.reason.sound_version_unsupported': 'อุปกรณ์นี้ไม่เล่นเสียง {codec} เวอร์ชันนี้',
  'core.reason.sound_channels_unsupported': 'เสียงมี {source} ช่องสัญญาณ อุปกรณ์นี้เล่นได้สูงสุด {device}',
  'core.reason.sound_sample_rate_unsupported': 'อุปกรณ์นี้ไม่เล่นเสียงที่ {source} Hz',
  'core.reason.sound_bit_depth_unsupported': 'อุปกรณ์นี้ไม่เล่นเสียง {source} บิต',
  'core.reason.output_passthrough_unsupported': 'ลำโพงหรือรีซีฟเวอร์ของคุณไม่รับเสียง {source}',
  'core.reason.output_channels_unsupported': 'เอาต์พุตเสียงของคุณรับได้สูงสุด {device} ช่องสัญญาณ',
  'core.reason.output_sample_rate_unsupported': 'เอาต์พุตเสียงของคุณไม่รับ {source} Hz',
  'core.reason.video_property_unsupported': 'อุปกรณ์นี้ไม่เล่นวิดีโอนี้ ({property})',
  'core.reason.screen_property_unsupported': 'หน้าจอนี้แสดงวิดีโอนี้ไม่ได้ ({property})',
  'core.reason.sound_property_unsupported': 'อุปกรณ์นี้ไม่เล่นเสียงนี้ ({property})',
  'core.reason.output_property_unsupported': 'เอาต์พุตเสียงของคุณไม่รับเสียงนี้ ({property})',
  'core.reason.container_codec_pair_unsupported': 'เครื่องเล่นนี้ไม่เล่น {codec} ในไฟล์ประเภทนี้',
  'core.reason.video_combination_unsupported': 'ขนาดและเฟรมเรตนี้รวมกันเกินกว่าที่อุปกรณ์นี้รับได้',
  'core.reason.sound_combination_unsupported': 'อุปกรณ์นี้ไม่เล่นเสียงนี้ในรูปแบบนี้',

  // เหตุผล: วัดบนอุปกรณ์นี้
  'core.reason.measured_decode_error': 'เวอร์ชันนี้หยุดทำงานบนอุปกรณ์นี้',
  'core.reason.measured_black_picture': 'เวอร์ชันนี้ไม่แสดงภาพบนอุปกรณ์นี้',
  'core.reason.measured_no_sound': 'เวอร์ชันนี้ไม่มีเสียงบนอุปกรณ์นี้',

  // เหตุผล: ตอนนี้
  'core.reason.device_hot': 'อุปกรณ์ร้อนเกินไปสำหรับคุณภาพนี้',
  'core.reason.device_busy': 'อุปกรณ์ยุ่งเกินไปสำหรับคุณภาพนี้',
  'core.reason.power_saving': 'โหมดประหยัดพลังงานเปิดอยู่',
  'core.reason.low_memory': 'อุปกรณ์มีหน่วยความจำเหลือน้อย',
  'core.reason.decoders_in_use': 'แอปอื่นกำลังเล่นวิดีโอ',
  'core.reason.screen_hdcp_missing': 'สายหรือหน้าจอไม่อนุญาตให้เล่นวิดีโอที่มีการป้องกัน',
  'core.reason.turned_off_by_user': 'ตัวเลือกนี้ปิดอยู่ในการตั้งค่า',
  'core.reason.output_in_use': 'แอปอื่นกำลังใช้เอาต์พุตเสียง',
  'core.reason.line_too_slow': 'การเชื่อมต่อของคุณช้าเกินไปสำหรับเวอร์ชันนี้',

  // เหตุผล: ที่ใช้ได้อยู่แล้ว
  'core.reason.system_says_smooth': 'เล่นได้ดี',
  'core.reason.system_says_yes': 'เปิดได้',
  'core.reason.system_says_rough': 'เล่นได้ แต่อาจกระตุก',
  'core.reason.no_decoder_chip': 'เล่นได้โดยไม่มีชิปวิดีโอ จึงอาจกระตุก',
  'core.reason.measured_smooth': 'เคยเล่นได้ดีบนอุปกรณ์นี้',
  'core.reason.measured_dropped_frames': 'เคยกระตุกบนอุปกรณ์นี้',
  'core.reason.screen_shows_range': 'หน้าจอแสดงตามที่เป็นอยู่',
  'core.reason.screen_shows_base_range': 'หน้าจอแสดงวิดีโอ HDR นี้โดยไม่มีข้อมูลเพิ่มเติม',
  'core.reason.screen_range_mapped': 'HDR แสดงเป็นสีปกติ',
  'core.reason.output_plays': 'เสียงกำลังเล่น',
  'core.reason.output_passthrough': 'เสียงส่งไปยังรีซีฟเวอร์ของคุณโดยไม่เปลี่ยนแปลง',
  'core.reason.output_bit_perfect': 'เสียงไม่ถูกเปลี่ยนแปลงเลย',
  'core.reason.output_resampled': 'เสียงถูกแปลงเป็นอัตราสุ่มตัวอย่างอื่น',
  'core.reason.output_downmixed': 'เสียงเซอร์ราวด์ เล่นด้วยช่องสัญญาณที่น้อยลง',
  'core.reason.line_fits': 'การเชื่อมต่อของคุณเร็วพอ',

  // เหตุผล: ไม่ทราบ
  'core.reason.system_no_answer': 'อุปกรณ์ไม่ตอบสนอง กำลังลองใหม่',
  'core.reason.system_unreliable': 'คำตอบจากอุปกรณ์ไม่น่าเชื่อถือ กำลังลองใหม่',
  'core.reason.source_value_missing': 'ขาดข้อมูลเกี่ยวกับไฟล์นี้ กำลังลองใหม่',
  'core.reason.line_not_measured': 'ยังไม่ได้วัดการเชื่อมต่อ',

  // เหตุผล: เซิร์ฟเวอร์และไฟล์
  'core.reason.network_unreachable': 'เข้าถึงเซิร์ฟเวอร์ไม่ได้',
  'core.reason.source_missing': 'ตอนนี้ไม่มีไฟล์นี้บนเซิร์ฟเวอร์',
  'core.reason.source_corrupt': 'ไฟล์นี้เสียหาย',
  'core.reason.source_protected': 'ไฟล์นี้ป้องกันการคัดลอก',
  'core.reason.access_denied': 'คุณไม่มีสิทธิ์เข้าถึงสิ่งนี้',
  'core.reason.server_error': 'เซิร์ฟเวอร์มีปัญหา',
  'core.reason.server_busy': 'เซิร์ฟเวอร์กำลังยุ่งกับผู้ชมคนอื่น',
  'core.reason.server_cannot_make': 'เซิร์ฟเวอร์นี้สร้างเวอร์ชันอื่นไม่ได้',
  'core.reason.offer_stale': 'ไฟล์เปลี่ยนแปลงแล้ว',
  'core.reason.stopped_by_user': 'หยุดแล้ว',
  'core.reason.engine_failed': 'เปิดเครื่องเล่นไม่ได้',
  'core.reason.unexplained_error': 'เล่นสิ่งนี้ที่นี่ไม่ได้',
  'core.reason.nothing_left': 'ไม่มีเวอร์ชันใดของสิ่งนี้เล่นได้ที่นี่: {reason}',
};

export default thTranslations;
