// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Welsh core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'cy',
 *   translations: {
 *     ...defaultTranslations,
 *     cy: cyTranslations,
 *   },
 * });
 */
export const cyTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Dim cysylltiad rhyngrwyd.',
  'core.network.timeout': 'Mae\'r gweinydd yn cymryd gormod o amser i ymateb.',
  'core.network.serverError': 'Mae\'r gweinydd yn cael problemau. Ceisiwch eto mewn ychydig.',
  'core.network.notFound': 'Ni ellid dod o hyd i\'r cynnwys hwnnw.',
  'core.network.rateLimited': 'Gormod o geisiadau. Arafu os gwelwch yn dda.',

  // Auth
  'core.auth.unauthenticated': 'Mewngofnodwch eto.',
  'core.auth.forbidden': 'Nid oes gan eich cyfrif fynediad i\'r cynnwys hwn.',
  'core.auth.refreshFailed': 'Ni ellid adnewyddu eich sesiwn. Mewngofnodwch eto.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Tapiwch neu cliciwch yn unrhyw le i ddechrau\'r chwaraeiad.',
  'core.policy.userGestureRequired': 'Tapiwch i alluogi sain.',
  'core.policy.pipDenied': 'Nid yw Llun mewn Llun yn cael ei ganiatáu yn y cyd-destun hwn.',
  'core.policy.fullscreenDenied': 'Nid yw sgrin lawn yn cael ei ganiatáu yn y cyd-destun hwn.',
  'core.policy.wakeLockDenied': 'Gall y sgrin ddywyll yn ystod chwaraeiad.',

  // Media
  'core.media.unsupported': 'Ni all y ddyfais hon chwarae\'r fformat hwn.',

  'core.player.problem': 'Mae problem gyda\'r chwaraewr.',
  'core.subtitles.unavailable': 'Nid oes isdeitlau ar gael.',
  'core.cast.stopped': 'Mae castio wedi dod i ben.',
  'core.cast.unavailable': 'Nid yw castio ar gael.',
  'core.cast.requestFailed': 'Ni all y ddyfais gastio gwblhau\'r cais hwn.',
  'core.lyrics.unavailable': 'Nid oes geiriau ar gael.',
  'core.policy.outputPickUnavailable': 'Ni ellir newid yr allbwn sain ar y ddyfais hon.',
  'core.policy.audioOutputBlocked': 'Cafodd y newid i’r allbwn sain ei rwystro.',
  'core.policy.audioOutputPermissionDenied': 'Gwrthodwyd caniatâd i ddefnyddio’r allbwn sain hwn.',
  'core.policy.audioOutputGone': 'Nid yw’r allbwn sain hwn ar gael mwyach.',
  'core.policy.audioOutputFailed': 'Ni ellid newid yr allbwn sain.',
  'core.policy.audioOutputTimeout': 'Ni ymatebodd yr allbwn sain mewn pryd.',
  'core.media.video': 'Nid yw\'r ddyfais hon yn chwarae\'r fideo hwn.',
  'core.media.screen': 'Ni all y sgrin hon ddangos y fideo hwn.',
  'core.media.sound': 'Nid yw\'r ddyfais hon yn chwarae\'r sain hon.',
  'core.media.output': 'Nid yw eich allbwn sain yn derbyn y sain hon.',
  'core.media.decodeFailed': 'Chwaraeiad wedi methu — newid i\'r ffynhonnell ddilynol sydd ar gael.',
  'core.media.allDecodeFailed': 'Ni ellir chwarae hwn yma.',

  // DRM
  'core.drm.outputProtection': 'Nid yw eich arddangosfa yn cyfarfod y gofynion diogelu ar gyfer y cynnwys hwn.',
  'core.drm.licenseFailed': 'Ni ellid cael trwydded ar gyfer y cynnwys hwn.',
  'core.drm.keySystemUnsupported': 'Ni all y ddyfais hon chwarae ffeiliau gwarchodedig.',

  // State / dev
  'core.state.queueEmpty': 'Nid oes dim yn y ciw.',
  'core.state.notReady': 'Nid yw\'r chwaraeydd yn barod eto.',

  // A11y announcements
  'core.a11y.playing': 'Yn chwarae {title}',
  'core.a11y.paused': 'Atalwyd',
  'core.a11y.stopped': 'Wedi stopio',
  'core.a11y.seeking': 'Yn chwilio am {time}',
  'core.a11y.trackChange': 'Yn chwarae {title} nawr',
  'core.a11y.error': 'Digwyddodd gwall yn ystod chwaraeiad',
  'core.a11y.muted': 'Distaw',
  'core.a11y.unmuted': 'Sain ymlaen',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Chwaraeiad wedi atal — tab arall yn chwarae nawr.',
  'plugin.media-session.unsupported': 'Nid yw adraddau cyfryngau\'r OS ar gael yn y porwr hwn.',

  // Rhesymau: dyfais a sgrin
  'core.reason.video_codec_missing': 'Ni all y ddyfais hon chwarae fideo {codec}.',
  'core.reason.sound_codec_missing': 'Ni all y ddyfais hon chwarae sain {codec}.',
  'core.reason.container_unsupported': 'Nid yw\'r chwaraewr hwn yn agor ffeiliau {source}.',
  'core.reason.video_profile_unsupported': 'Nid yw\'r ddyfais hon yn chwarae\'r math hwn o {codec}.',
  'core.reason.video_chroma_unsupported': 'Nid yw\'r ddyfais hon yn dangos manylion lliw {source}.',
  'core.reason.video_bit_depth_unsupported': 'Mae\'r fideo yn {source}-did. Mae\'r ddyfais yn chwarae hyd at {device}-did.',
  'core.reason.video_hdr_format_unsupported': 'Nid yw\'r ddyfais hon yn chwarae fersiwn HDR {source}.',
  'core.reason.video_size_unsupported': 'Mae\'r llun yn rhy fawr i\'r ddyfais hon.',
  'core.reason.video_frame_rate_unsupported': 'Mae gan y fideo {source} ffrâm yr eiliad. Mae\'r ddyfais yn chwarae hyd at {device}.',
  'core.reason.video_level_unsupported': 'Mae\'r fideo yn rhy feichus i\'r ddyfais hon.',
  'core.reason.video_bitrate_unsupported': 'Mae\'r fideo yn dal mwy o ddata nag y gall y ddyfais hon ei ddarllen.',
  'core.reason.video_interlaced_unsupported': 'Nid yw\'r ddyfais hon yn chwarae fideo rhyngblethedig.',
  'core.reason.screen_no_hdr': 'Nid yw\'r sgrin hon yn dangos HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Nid yw\'r sgrin hon yn dangos {source}.',
  'core.reason.sound_version_unsupported': 'Nid yw\'r ddyfais hon yn chwarae\'r fersiwn hwn o sain {codec}.',
  'core.reason.sound_channels_unsupported': 'Mae gan y sain {source} o sianelau. Mae\'r ddyfais yn chwarae hyd at {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Nid yw\'r ddyfais hon yn chwarae sain {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Nid yw\'r ddyfais hon yn chwarae sain {source}-did.',
  'core.reason.output_passthrough_unsupported': 'Nid yw eich siaradwr neu dderbynnydd yn derbyn sain {source}.',
  'core.reason.output_channels_unsupported': 'Mae eich allbwn sain yn derbyn hyd at {device} sianel.',
  'core.reason.output_sample_rate_unsupported': 'Nid yw eich allbwn sain yn derbyn {source} Hz.',
  'core.reason.video_property_unsupported': 'Nid yw\'r ddyfais hon yn chwarae\'r fideo hwn ({property}).',
  'core.reason.screen_property_unsupported': 'Ni all y sgrin hon ddangos y fideo hwn ({property}).',
  'core.reason.sound_property_unsupported': 'Nid yw\'r ddyfais hon yn chwarae\'r sain hon ({property}).',
  'core.reason.output_property_unsupported': 'Nid yw eich allbwn sain yn derbyn y sain hon ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Nid yw\'r chwaraewr hwn yn chwarae {codec} yn y math hwn o ffeil.',
  'core.reason.video_combination_unsupported': 'Mae\'r maint a\'r gyfradd ffrâm gyda\'i gilydd yn ormod i\'r ddyfais hon.',
  'core.reason.sound_combination_unsupported': 'Nid yw\'r ddyfais hon yn chwarae\'r sain hon yn y ffurf hon.',

  // Rhesymau: wedi'i fesur ar y ddyfais hon
  'core.reason.measured_decode_error': 'Stopiodd y fersiwn hwn ar y ddyfais hon.',
  'core.reason.measured_black_picture': 'Ni ddangosodd y fersiwn hwn lun ar y ddyfais hon.',
  'core.reason.measured_no_sound': 'Ni roddodd y fersiwn hwn sain ar y ddyfais hon.',

  // Rhesymau: nawr
  'core.reason.device_hot': 'Mae\'r ddyfais yn rhy boeth ar gyfer yr ansawdd hwn.',
  'core.reason.device_busy': 'Mae\'r ddyfais yn rhy brysur ar gyfer yr ansawdd hwn.',
  'core.reason.power_saving': 'Mae arbed pŵer ymlaen.',
  'core.reason.low_memory': 'Mae cof y ddyfais yn isel.',
  'core.reason.decoders_in_use': 'Mae ap arall yn chwarae fideo.',
  'core.reason.screen_hdcp_missing': 'Nid yw\'r cebl neu\'r sgrin yn caniatáu fideo gwarchodedig.',
  'core.reason.turned_off_by_user': 'Mae hwn wedi\'i ddiffodd yn y gosodiadau.',
  'core.reason.output_in_use': 'Mae ap arall yn defnyddio\'r allbwn sain.',
  'core.reason.line_too_slow': 'Mae eich cysylltiad yn rhy araf ar gyfer y fersiwn hwn.',

  // Rhesymau: beth sy'n gallu gweithio
  'core.reason.system_says_smooth': 'Mae\'n chwarae\'n dda.',
  'core.reason.system_says_yes': 'Gellir ei agor.',
  'core.reason.system_says_rough': 'Mae\'n chwarae, ond gall neidio.',
  'core.reason.no_decoder_chip': 'Mae\'n chwarae heb sglodyn fideo, felly gall neidio.',
  'core.reason.measured_smooth': 'Roedd yn chwarae\'n dda ar y ddyfais hon o\'r blaen.',
  'core.reason.measured_dropped_frames': 'Roedd yn neidio ar y ddyfais hon o\'r blaen.',
  'core.reason.screen_shows_range': 'Mae\'r sgrin yn ei dangos fel y mae.',
  'core.reason.screen_shows_base_range': 'Mae\'r sgrin yn dangos y fideo HDR hwn heb y data ychwanegol.',
  'core.reason.screen_range_mapped': 'Dangosir HDR fel lliw arferol.',
  'core.reason.output_plays': 'Mae\'r sain yn chwarae.',
  'core.reason.output_passthrough': 'Mae\'r sain yn mynd i\'ch derbynnydd heb ei newid.',
  'core.reason.output_bit_perfect': 'Nid yw\'r sain yn cael ei newid o gwbl.',
  'core.reason.output_resampled': 'Mae\'r sain yn cael ei newid i gyfradd samplu arall.',
  'core.reason.output_downmixed': 'Mae\'r surround yn cael ei chwarae gyda llai o sianelau.',
  'core.reason.line_fits': 'Mae eich cysylltiad yn ddigon cyflym.',

  // Rhesymau: anhysbys
  'core.reason.system_no_answer': 'Ni atebodd y ddyfais. Rydym yn rhoi cynnig arall arni.',
  'core.reason.system_unreliable': 'Ni ellir dibynnu ar ateb y ddyfais. Rydym yn rhoi cynnig arall arni.',
  'core.reason.source_value_missing': 'Mae gwybodaeth am y ffeil hon ar goll. Rydym yn rhoi cynnig arall arni.',
  'core.reason.line_not_measured': 'Nid yw\'r cysylltiad wedi cael ei fesur eto.',

  // Rhesymau: gweinydd a ffeil
  'core.reason.network_unreachable': 'Ni ellir cyrraedd y gweinydd.',
  'core.reason.source_missing': 'Nid yw\'r ffeil hon ar y gweinydd nawr.',
  'core.reason.source_corrupt': 'Mae\'r ffeil hon wedi\'i difrodi.',
  'core.reason.source_protected': 'Mae\'r ffeil hon wedi\'i gwarchod rhag copïo.',
  'core.reason.access_denied': 'Nid oes gennych fynediad at hyn.',
  'core.reason.server_error': 'Mae problem gyda\'r gweinydd.',
  'core.reason.server_busy': 'Mae\'r gweinydd yn brysur gyda gwylwyr eraill.',
  'core.reason.server_cannot_make': 'Ni all y gweinydd hwn wneud fersiwn arall.',
  'core.reason.offer_stale': 'Newidiodd y ffeil.',
  'core.reason.stopped_by_user': 'Wedi stopio.',
  'core.reason.engine_failed': 'Ni all y chwaraewr ddechrau.',
  'core.reason.unexplained_error': 'Ni ellir chwarae hwn yma.',
  'core.reason.nothing_left': 'Dim fersiwn o hyn yn chwarae yma: {reason}.',
};

export default cyTranslations;
