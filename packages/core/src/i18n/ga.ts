// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Irish core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ga',
 *   translations: {
 *     ...defaultTranslations,
 *     ga: gaTranslations,
 *   },
 * });
 */
export const gaTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Gan nasc idirlín.',
  'core.network.timeout': 'Tá an freastalaí ró-mhall ag freagairt.',
  'core.network.serverError': 'Tá fadhbanna ag an bhfreastalaí. Déan iarracht arís i ngan fhios.',
  'core.network.notFound': 'Níorbh fhéidir an ábhar sin a aimsiú.',
  'core.network.rateLimited': 'An iomarca iarratas. Moilleoidh tú le do thoil.',

  // Auth
  'core.auth.unauthenticated': 'Sínigh isteach arís.',
  'core.auth.forbidden': 'Níl rochtain ag do chuntas ar an ábhar seo.',
  'core.auth.refreshFailed': 'Níorbh fhéidir do sheisiún a athnuachan. Logáil isteach arís.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Tadhlaigh nó cliceáil in áit ar bith chun an t-imirt a thosú.',
  'core.policy.userGestureRequired': 'Tadhlaigh chun fuaim a chumasú.',
  'core.policy.pipDenied': 'Níl Pictiúr i bPictiúr ceadaithe sa chomhthéacs seo.',
  'core.policy.fullscreenDenied': 'Níl scáileán iomlán ceadaithe sa chomhthéacs seo.',
  'core.policy.wakeLockDenied': 'D\'fhéadfadh an scáileán a dhubh le linn imirt.',

  // Media
  'core.media.unsupported': 'Ní féidir leis an ngléas seo an fhormáid seo a sheinm.',

  'core.player.problem': 'Tá fadhb leis an seinnteoir.',
  'core.subtitles.unavailable': 'Níl fotheidil ar fáil.',
  'core.cast.stopped': 'Tá deireadh leis an gcraoladh.',
  'core.cast.unavailable': 'Ní féidir craoladh chuig gléas eile.',
  'core.cast.requestFailed': 'Ní féidir leis an ngléas glactha an t-iarratas seo a chur i gcrích.',
  'core.lyrics.unavailable': 'Níl focail an amhráin ar fáil.',
  'core.policy.outputPickUnavailable': 'Ní féidir an t-aschur fuaime a athrú ar an ngléas seo.',
  'core.policy.audioOutputBlocked': 'Cuireadh bac ar athrú an aschuir fuaime.',
  'core.policy.audioOutputPermissionDenied': 'Diúltaíodh cead an t-aschur fuaime seo a úsáid.',
  'core.policy.audioOutputGone': 'Níl an t-aschur fuaime seo ar fáil a thuilleadh.',
  'core.policy.audioOutputFailed': 'Níorbh fhéidir an t-aschur fuaime a athrú.',
  'core.policy.audioOutputTimeout': 'Níor fhreagair an t-aschur fuaime in am.',
  'core.media.video': 'Ní imríonn an gléas seo an físeán seo.',
  'core.media.screen': 'Ní féidir leis an scáileán seo an físeán seo a thaispeáint.',
  'core.media.sound': 'Ní imríonn an gléas seo an fhuaim seo.',
  'core.media.output': 'Ní ghlacann d\'aschur fuaime leis an bhfuaim seo.',
  'core.media.decodeFailed': 'Theip ar imirt — ag athrú go foinse eile ar fáil.',
  'core.media.allDecodeFailed': 'Ní féidir é seo a sheinm anseo.',

  // DRM
  'core.drm.outputProtection': 'Ní bhíonn do thaispeáint go n-oireann na ceanglais chosanta don ábhar seo.',
  'core.drm.licenseFailed': 'Níorbh fhéidir ceadúnas a fháil don ábhar seo.',
  'core.drm.keySystemUnsupported': 'Ní féidir leis an ngléas seo comhaid chosanta a sheinm.',

  // State / dev
  'core.state.queueEmpty': 'Níl aon rud san fhila.',
  'core.state.notReady': 'Níl an t-imreoir réidh go fóill.',

  // A11y announcements
  'core.a11y.playing': 'Ag imirt {title}',
  'core.a11y.paused': 'Fospriobtha',
  'core.a11y.stopped': 'Stopta',
  'core.a11y.seeking': 'Ag cuardach go {time}',
  'core.a11y.trackChange': 'Ag imirt {title} anois',
  'core.a11y.error': 'Gur tharla earráid le linn imirt',
  'core.a11y.muted': 'Gan fhuaim',
  'core.a11y.unmuted': 'Guth ar',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Imirt fospriobtha — tá táb eile á imirt anois.',
  'plugin.media-session.unsupported': 'Níl rialúchán meáin an Ghréasáin ar fáil sa bhrabhsálaí seo.',

  // Cúiseanna: gléas agus scáileán
  'core.reason.video_codec_missing': 'Ní féidir leis an ngléas seo físeán {codec} a imirt.',
  'core.reason.sound_codec_missing': 'Ní féidir leis an ngléas seo fuaim {codec} a imirt.',
  'core.reason.container_unsupported': 'Ní oscaileann an seinnteoir seo comhaid {source}.',
  'core.reason.video_profile_unsupported': 'Ní imríonn an gléas seo an cineál {codec} seo.',
  'core.reason.video_chroma_unsupported': 'Ní thaispeánann an gléas seo mionsonraí datha {source}.',
  'core.reason.video_bit_depth_unsupported': 'Tá an físeán {source}-ghiotán. Imríonn an gléas seo suas le {device}-ghiotán.',
  'core.reason.video_hdr_format_unsupported': 'Ní imríonn an gléas seo leagan HDR {source}.',
  'core.reason.video_size_unsupported': 'Tá an pictiúr ró-mhór don ghléas seo.',
  'core.reason.video_frame_rate_unsupported': 'Tá {source} fráma sa soicind ag an bhfíseán. Imríonn an gléas seo suas le {device}.',
  'core.reason.video_level_unsupported': 'Tá an físeán ró-throm don ghléas seo.',
  'core.reason.video_bitrate_unsupported': 'Tá níos mó sonraí sa bhfíseán ná mar is féidir leis an ngléas seo a léamh.',
  'core.reason.video_interlaced_unsupported': 'Ní imríonn an gléas seo físeán idirlínte.',
  'core.reason.screen_no_hdr': 'Ní thaispeánann an scáileán seo HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Ní thaispeánann an scáileán seo {source}.',
  'core.reason.sound_version_unsupported': 'Ní imríonn an gléas seo an leagan seo de fhuaim {codec}.',
  'core.reason.sound_channels_unsupported': 'Tá {source} cainéal sa fhuaim. Imríonn an gléas seo suas le {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Ní imríonn an gléas seo fuaim ag {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Ní imríonn an gléas seo fuaim {source}-ghiotán.',
  'core.reason.output_passthrough_unsupported': 'Ní ghlacann do chainteoir nó do ghlacadóir fuaim {source}.',
  'core.reason.output_channels_unsupported': 'Glacann d\'aschur fuaime suas le {device} cainéal.',
  'core.reason.output_sample_rate_unsupported': 'Ní ghlacann d\'aschur fuaime {source} Hz.',
  'core.reason.video_property_unsupported': 'Ní imríonn an gléas seo an físeán seo ({property}).',
  'core.reason.screen_property_unsupported': 'Ní féidir leis an scáileán seo an físeán seo a thaispeáint ({property}).',
  'core.reason.sound_property_unsupported': 'Ní imríonn an gléas seo an fhuaim seo ({property}).',
  'core.reason.output_property_unsupported': 'Ní ghlacann d\'aschur fuaime leis an bhfuaim seo ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Ní imríonn an seinnteoir seo {codec} sa chineál comhaid seo.',
  'core.reason.video_combination_unsupported': 'Tá an méid seo agus an ráta fráma seo le chéile ró-mhór don ghléas seo.',
  'core.reason.sound_combination_unsupported': 'Ní imríonn an gléas seo an fhuaim seo sa fhoirm seo.',

  // Cúiseanna: tomhaiste ar an ngléas seo
  'core.reason.measured_decode_error': 'Stop an leagan seo ar an ngléas seo.',
  'core.reason.measured_black_picture': 'Níor thaispeáin an leagan seo pictiúr ar an ngléas seo.',
  'core.reason.measured_no_sound': 'Níor thug an leagan seo fuaim ar an ngléas seo.',

  // Cúiseanna: anois
  'core.reason.device_hot': 'Tá an gléas ró-te don cháilíocht seo.',
  'core.reason.device_busy': 'Tá an gléas ró-ghnóthach don cháilíocht seo.',
  'core.reason.power_saving': 'Tá sábháil cumhachta ar siúl.',
  'core.reason.low_memory': 'Tá cuimhne an ghléis íseal.',
  'core.reason.decoders_in_use': 'Tá aip eile ag seinm físeáin.',
  'core.reason.screen_hdcp_missing': 'Ní cheadaíonn an cábla nó an scáileán físeán cosanta.',
  'core.reason.turned_off_by_user': 'Tá sé seo múchta sna socruithe.',
  'core.reason.output_in_use': 'Tá an t-aschur fuaime in úsáid ag aip eile.',
  'core.reason.line_too_slow': 'Tá do nasc ró-mhall don leagan seo.',

  // Cúiseanna: cad is féidir
  'core.reason.system_says_smooth': 'Imríonn sé go maith.',
  'core.reason.system_says_yes': 'Is féidir é a oscailt.',
  'core.reason.system_says_rough': 'Imríonn sé, ach d\'fhéadfadh stad is tosú arís a bheith ann.',
  'core.reason.no_decoder_chip': 'Imríonn sé gan sliseog físe, mar sin d\'fhéadfadh stad is tosú arís a bheith ann.',
  'core.reason.measured_smooth': 'D\'imir sé go maith ar an ngléas seo roimhe seo.',
  'core.reason.measured_dropped_frames': 'Stad sé is thosaigh sé arís ar an ngléas seo roimhe seo.',
  'core.reason.screen_shows_range': 'Taispeánann an scáileán é mar atá sé.',
  'core.reason.screen_shows_base_range': 'Taispeánann an scáileán an físeán HDR seo gan na sonraí breise.',
  'core.reason.screen_range_mapped': 'Taispeántar HDR mar dhath gnáth.',
  'core.reason.output_plays': 'Imríonn an fhuaim.',
  'core.reason.output_passthrough': 'Téann an fhuaim chuig do ghlacadóir gan athrú.',
  'core.reason.output_bit_perfect': 'Ní athraítear an fhuaim ar chor ar bith.',
  'core.reason.output_resampled': 'Athraítear an fhuaim go ráta samplaithe eile.',
  'core.reason.output_downmixed': 'Imrítear surround le níos lú cainéal.',
  'core.reason.line_fits': 'Tá do nasc sciobtha go leor.',

  // Cúiseanna: anaithnid
  'core.reason.system_no_answer': 'Níor fhreagair an gléas. Táimid ag triail arís.',
  'core.reason.system_unreliable': 'Ní féidir brath ar fhreagra an ghléis. Táimid ag triail arís.',
  'core.reason.source_value_missing': 'Tá eolas ar iarraidh faoin gcomhad seo. Táimid ag triail arís.',
  'core.reason.line_not_measured': 'Níor tomhaiseadh an nasc fós.',

  // Cúiseanna: freastalaí agus comhad
  'core.reason.network_unreachable': 'Ní féidir teacht ar an bhfreastalaí.',
  'core.reason.source_missing': 'Níl an comhad seo ar an bhfreastalaí anois.',
  'core.reason.source_corrupt': 'Tá an comhad seo truaillithe.',
  'core.reason.source_protected': 'Tá an comhad seo cosanta ó chóipeáil.',
  'core.reason.access_denied': 'Níl rochtain agat air seo.',
  'core.reason.server_error': 'Tá fadhb leis an bhfreastalaí.',
  'core.reason.server_busy': 'Tá an freastalaí gnóthach le féachainteoirí eile.',
  'core.reason.server_cannot_make': 'Ní féidir leis an bhfreastalaí seo leagan eile a dhéanamh.',
  'core.reason.offer_stale': 'Athraíodh an comhad.',
  'core.reason.stopped_by_user': 'Stoptha.',
  'core.reason.engine_failed': 'Ní féidir leis an seinnteoir tosú.',
  'core.reason.unexplained_error': 'Ní féidir é seo a sheinm anseo.',
  'core.reason.nothing_left': 'Ní imríonn leagan ar bith de seo anseo: {reason}.',
};

export default gaTranslations;
