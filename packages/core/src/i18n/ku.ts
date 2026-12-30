// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Kurdish core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ku',
 *   translations: {
 *     ...defaultTranslations,
 *     ku: kuTranslations,
 *   },
 * });
 */
export const kuTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Tiştî girêdana Înternêt ne heye.',
  'core.network.timeout': 'Pêşkêşkar pir dereng bersiv dide.',
  'core.network.serverError': 'Severa xelatiyek heye. Piştî demek dîsa hewl bidin.',
  'core.network.notFound': 'Ew naverok nabe tê dîtin.',
  'core.network.rateLimited': 'Zor dayik hev. Xahişê letdê kêm bikin.',

  // Auth
  'core.auth.unauthenticated': 'Dîsa têkevin.',
  'core.auth.forbidden': 'Hesaba we ji ber vî naverokî ne hûn dihengî.',
  'core.auth.refreshFailed': 'Nikaribe dûmahî xwe nû bike. Dîsa têkevin.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Xêz an dehn li gelu dereyî bikin da ku lîstikan dest pê bike.',
  'core.policy.userGestureRequired': 'Xêz bikin da ku dengî veke.',
  'core.policy.pipDenied': 'Wêneya di wêneyê de di vî çaverî de rê nade.',
  'core.policy.fullscreenDenied': 'Perde-bi-temam di vî çaverî de rê nade.',
  'core.policy.wakeLockDenied': 'Ekran dikare di demên lîstikê de tûj bibe.',

  // Media
  'core.media.unsupported': 'Ev amûr nikare vê formatê bilîze.',

  'core.player.problem': 'Pirsgirêkek di lîstikêr de heye.',
  'core.subtitles.unavailable': 'Binnivîs berdest nînin.',
  'core.cast.stopped': 'Şandin sekinî.',
  'core.cast.unavailable': 'Şandin bo amûreke din ne berdest e.',
  'core.cast.requestFailed': 'Amûra wergir nikare vê daxwazê temam bike.',
  'core.lyrics.unavailable': 'Gotinên stranê berdest nînin.',
  'core.policy.outputPickUnavailable': 'Derketina deng li ser vê amûrê nayê guhertin.',
  'core.policy.audioOutputBlocked': 'Guhertina derketina deng hat astengkirin.',
  'core.policy.audioOutputPermissionDenied': 'Destûra bikaranîna vê derketina deng nehat dayîn.',
  'core.policy.audioOutputGone': 'Ev derketina deng êdî berdest nîne.',
  'core.policy.audioOutputFailed': 'Derketina deng nehat guhertin.',
  'core.policy.audioOutputTimeout': 'Derketina deng di wextê xwe de bersiv neda.',
  'core.media.video': 'Ev amûr vê vîdyoyê nalîze.',
  'core.media.screen': 'Ev ekran nikare vê vîdyoyê nîşan bide.',
  'core.media.sound': 'Ev amûr vî dengî nalîze.',
  'core.media.output': 'Derketina dengê we vî dengî qebûl nake.',
  'core.media.decodeFailed': 'Lîstik têk çû — veguherandin ber ber çavkaniya din.',
  'core.media.allDecodeFailed': 'Ev li vir nayê lîstin.',

  // DRM
  'core.drm.outputProtection': 'Nîşandeya te şertiyek parastinê ya vî naverokê ne pilekan.',
  'core.drm.licenseFailed': 'Lisenzeyek bo vî naverokî negirtin.',
  'core.drm.keySystemUnsupported': 'Ev amûr nikare pelên parastî bilîze.',

  // State / dev
  'core.state.queueEmpty': 'Tiştî di rêzî de ne heye.',
  'core.state.notReady': 'Vebermêj hê de madizin ne.',

  // A11y announcements
  'core.a11y.playing': 'Lîstika {title}',
  'core.a11y.paused': 'Rawestandin',
  'core.a11y.stopped': 'Rawestiya',
  'core.a11y.seeking': 'Bê vî {time}',
  'core.a11y.trackChange': 'Niha {title} lîst dibe',
  'core.a11y.error': 'Xeletî di demên lîstikê de çû',
  'core.a11y.muted': 'Bê deng',
  'core.a11y.unmuted': 'Deng t\'û',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Lîstik rawestand — taba din niha lîst dibe.',
  'plugin.media-session.unsupported': 'Kontrolên medyaya OS di vî vebgerî de hene ne.',

  'core.reason.video_codec_missing': 'Ev amûr nikare vîdyoya {codec} bilîze.',
  'core.reason.sound_codec_missing': 'Ev amûr nikare dengê {codec} bilîze.',
  'core.reason.container_unsupported': 'Ev lêdar pelên {source} venake.',
  'core.reason.video_profile_unsupported': 'Ev amûr vî celebê {codec} nalîze.',
  'core.reason.video_chroma_unsupported': 'Ev amûr hûrgiliyên rengê {source} nîşan nade.',
  'core.reason.video_bit_depth_unsupported': 'Vîdyo {source}-bît e. Ev amûr heta {device}-bît bilîze.',
  'core.reason.video_hdr_format_unsupported': 'Ev amûr guhertoya HDR {source} nalîze.',
  'core.reason.video_size_unsupported': 'Wêne ji bo vî amûrî pir mezin e.',
  'core.reason.video_frame_rate_unsupported': 'Vîdyo {source} kadroyên di çirkeyê de heye. Ev amûr heta {device} dilîze.',
  'core.reason.video_level_unsupported': 'Vîdyo ji bo vî amûrî pir giran e.',
  'core.reason.video_bitrate_unsupported': 'Vîdyo ji daneyên ku ev amûr dikare bixwîne zêdetir digire.',
  'core.reason.video_interlaced_unsupported': 'Ev amûr vîdyoya interlaced nalîze.',
  'core.reason.screen_no_hdr': 'Ev ekran HDR nîşan nade.',
  'core.reason.screen_hdr_format_unsupported': 'Ev ekran {source} nîşan nade.',
  'core.reason.sound_version_unsupported': 'Ev amûr vê guhertoya dengê {codec} nalîze.',
  'core.reason.sound_channels_unsupported': 'Deng {source} kanal e. Ev amûr heta {device} kanal dilîze.',
  'core.reason.sound_sample_rate_unsupported': 'Ev amûr dengê {source} Hz nalîze.',
  'core.reason.sound_bit_depth_unsupported': 'Ev amûr dengê {source}-bît nalîze.',
  'core.reason.output_passthrough_unsupported': 'Dengvedera we an resîver {source} qebûl nake.',
  'core.reason.output_channels_unsupported': 'Derketina dengê we heta {device} kanal qebûl dike.',
  'core.reason.output_sample_rate_unsupported': 'Derketina dengê we {source} Hz qebûl nake.',
  'core.reason.video_property_unsupported': 'Ev amûr vê vîdyoyê nalîze ({property}).',
  'core.reason.screen_property_unsupported': 'Ev ekran nikare vê vîdyoyê nîşan bide ({property}).',
  'core.reason.sound_property_unsupported': 'Ev amûr vî dengî nalîze ({property}).',
  'core.reason.output_property_unsupported': 'Derketina dengê we vî dengî qebûl nake ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Ev lêdar {codec} di vê celebê pelê de nalîze.',
  'core.reason.video_combination_unsupported': 'Ev mezinahî û rêjeya çarçoveyan bi hev re ji bo vî amûrî pir in.',
  'core.reason.sound_combination_unsupported': 'Ev amûr vî dengî bi vê şiklê nalîze.',
  'core.reason.measured_decode_error': 'Ev guhertoy li ser vî amûrî rawestiya.',
  'core.reason.measured_black_picture': 'Ev guhertoy li ser vî amûrî wêne nîşan neda.',
  'core.reason.measured_no_sound': 'Ev guhertoy li ser vî amûrî deng neda.',
  'core.reason.device_hot': 'Amûr ji bo vî kalîteyê pir germ e.',
  'core.reason.device_busy': 'Amûr ji bo vî kalîteyê pir mijûl e.',
  'core.reason.power_saving': 'Hilanîna hêzê vebûye.',
  'core.reason.low_memory': 'Amûr bîra kêm e.',
  'core.reason.decoders_in_use': 'Sepaneke din vîdyoyê dilîze.',
  'core.reason.screen_hdcp_missing': 'Kablo an ekran vîdyoya parastî nade.',
  'core.reason.turned_off_by_user': 'Ev di mîhengan de girtî ye.',
  'core.reason.output_in_use': 'Sepanek din derketina dengê bikar tîne.',
  'core.reason.line_too_slow': 'Girêdana we ji bo vê guhertoyê pir hêdî ye.',
  'core.reason.system_says_smooth': 'Baş dilîze.',
  'core.reason.system_says_yes': 'Dikare were vekirin.',
  'core.reason.system_says_rough': 'Dilîze, lê dibe ku bihêle.',
  'core.reason.no_decoder_chip': 'Bê çîpa vîdyoyê dilîze, ji ber vê yekê dibe ku bihêle.',
  'core.reason.measured_smooth': 'Berê li ser vî amûrî baş dilîst.',
  'core.reason.measured_dropped_frames': 'Berê li ser vî amûrî hêdî çû.',
  'core.reason.screen_shows_range': 'Ekran wê wekî ku heye nîşan dide.',
  'core.reason.screen_shows_base_range': 'Ekran vê vîdyoya HDR bêyî daneyên zêde nîşan dide.',
  'core.reason.screen_range_mapped': 'HDR wekî rengên asayî tê nîşandan.',
  'core.reason.output_plays': 'Deng dilîze.',
  'core.reason.output_passthrough': 'Deng bêguhertin diçe resîverê we.',
  'core.reason.output_bit_perfect': 'Deng tu carî nayê guhertin.',
  'core.reason.output_resampled': 'Deng ji bo rêjeya nimûneyê ya din tê veguhestin.',
  'core.reason.output_downmixed': 'Surround bi kanalên kêmtir dilîze.',
  'core.reason.line_fits': 'Girêdana we bi qasî têr lez e.',
  'core.reason.system_no_answer': 'Amûr bersiv neda. Em dîsa hewl didin.',
  'core.reason.system_unreliable': 'Bersiva amûrî nayê pêbawer kirin. Em dîsa hewl didin.',
  'core.reason.source_value_missing': 'Agahiyek li ser vî pelî tune ye. Em dîsa hewl didin.',
  'core.reason.line_not_measured': 'Girêdan hîn nehatiye pîvandin.',
  'core.reason.network_unreachable': 'Negihîştina serverê ne mimkun e.',
  'core.reason.source_missing': 'Ev pel niha ne li ser serverê ye.',
  'core.reason.source_corrupt': 'Ev pel xirab e.',
  'core.reason.source_protected': 'Ev pel ji kopîkirinê tê parastin.',
  'core.reason.access_denied': 'Ji bo vê gihîştin tune ye.',
  'core.reason.server_error': 'Pirsgirêkek di pêşkêşkar de heye.',
  'core.reason.server_busy': 'Server bi temaşevanên din mijûl e.',
  'core.reason.server_cannot_make': 'Ev server nikare guhertoyek din çêbike.',
  'core.reason.offer_stale': 'Pel guherî.',
  'core.reason.stopped_by_user': 'Hate sekinandin.',
  'core.reason.engine_failed': 'Lîstikêr dest pê nake.',
  'core.reason.unexplained_error': 'Ev li vir nayê lîstin.',
  'core.reason.nothing_left': 'Ji vê naverokê tu guhertoya li vir dilîze tune: {reason}.',
};

export default kuTranslations;
