// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Afrikaans core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'af',
 *   translations: {
 *     ...defaultTranslations,
 *     af: afTranslations,
 *   },
 * });
 */
export const afTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Geen internetverbinding.',
  'core.network.timeout': 'Die bediener neem te lank om te antwoord.',
  'core.network.serverError': 'Die bediener het probleme. Probeer oor \'n oomblik weer.',
  'core.network.notFound': 'Daardie inhoud kon nie gevind word nie.',
  'core.network.rateLimited': 'Te veel versoeke. Vertraag asseblief.',

  // Auth
  'core.auth.unauthenticated': 'Meld weer aan.',
  'core.auth.forbidden': 'Jou rekening het geen toegang tot hierdie inhoud nie.',
  'core.auth.refreshFailed': 'Kon nie jou sessie verfris nie. Teken weer aan.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Tik of klik enige plek om afspeling te begin.',
  'core.policy.userGestureRequired': 'Tik om klank in te skakel.',
  'core.policy.pipDenied': 'Prent-in-prent is nie in hierdie konteks toegelaat nie.',
  'core.policy.fullscreenDenied': 'Volskerm is nie in hierdie konteks toegelaat nie.',
  'core.policy.wakeLockDenied': 'Die skerm kan tydens afspeling verduister.',

  // Media
  'core.media.unsupported': 'Hierdie toestel kan nie hierdie formaat speel nie.',

  'core.player.problem': 'Die speler het \'n probleem.',
  'core.subtitles.unavailable': 'Onderskrifte is nie beskikbaar nie.',
  'core.cast.stopped': 'Uitsaai het gestop.',
  'core.cast.unavailable': 'Uitsaai is nie beskikbaar nie.',
  'core.cast.requestFailed': 'Die uitsaaitoestel kan nie hierdie versoek voltooi nie.',
  'core.lyrics.unavailable': 'Liedjietekste is nie beskikbaar nie.',
  'core.policy.outputPickUnavailable': 'Die klankuitset kan nie op hierdie toestel verander word nie.',
  'core.policy.audioOutputBlocked': 'Die verandering van klankuitvoer is geblokkeer.',
  'core.policy.audioOutputPermissionDenied': 'Toestemming om dié klankuitvoer te gebruik is geweier.',
  'core.policy.audioOutputGone': 'Dié klankuitvoer is nie meer beskikbaar nie.',
  'core.policy.audioOutputFailed': 'Die klankuitvoer kon nie verander word nie.',
  'core.policy.audioOutputTimeout': 'Die klankuitvoer het nie betyds gereageer nie.',
  'core.media.video': 'Hierdie toestel speel nie hierdie video nie.',
  'core.media.screen': 'Hierdie skerm kan nie hierdie video wys nie.',
  'core.media.sound': 'Hierdie toestel speel nie hierdie klank nie.',
  'core.media.output': 'Jou klankuitset neem nie hierdie klank aan nie.',
  'core.media.decodeFailed': 'Afspeling het misluk — skakel oor na die volgende beskikbare bron.',
  'core.media.allDecodeFailed': 'Dit kan nie hier speel nie.',

  // DRM
  'core.drm.outputProtection': 'Jou vertoon voldoen nie aan die beskermingsvereistes vir hierdie inhoud nie.',
  'core.drm.licenseFailed': 'Kon nie \'n lisensie vir hierdie inhoud kry nie.',
  'core.drm.keySystemUnsupported': 'Hierdie toestel kan nie beskermde lêers speel nie.',

  // State / dev
  'core.state.queueEmpty': 'Daar is niks in die tou nie.',
  'core.state.notReady': 'Die speler is nog nie gereed nie.',

  // A11y announcements
  'core.a11y.playing': '{title} word gespeel',
  'core.a11y.paused': 'Gepauzeerd',
  'core.a11y.stopped': 'Gestop',
  'core.a11y.seeking': 'Soek na {time}',
  'core.a11y.trackChange': 'Speel nou {title}',
  'core.a11y.error': 'Fout het tydens afspeling voorgekom',
  'core.a11y.muted': 'Stom',
  'core.a11y.unmuted': 'Klank aan',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Afspeling gepauzeerd — \'n ander oortjie speel nou.',
  'plugin.media-session.unsupported': 'OS-mediabediening is nie in hierdie blaaier beskikbaar nie.',

  // Redes: toestel en skerm
  'core.reason.video_codec_missing': 'Hierdie toestel kan nie {codec}-video speel nie.',
  'core.reason.sound_codec_missing': 'Hierdie toestel kan nie {codec}-klank speel nie.',
  'core.reason.container_unsupported': 'Hierdie speler maak nie {source}-lêers oop nie.',
  'core.reason.video_profile_unsupported': 'Hierdie toestel speel nie hierdie soort {codec} nie.',
  'core.reason.video_chroma_unsupported': 'Hierdie toestel wys nie {source}-kleurdetail nie.',
  'core.reason.video_bit_depth_unsupported': 'Die video is {source}-bit. Hierdie toestel speel tot {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Hierdie toestel speel nie HDR-weergawe {source} nie.',
  'core.reason.video_size_unsupported': 'Die beeld is te groot vir hierdie toestel.',
  'core.reason.video_frame_rate_unsupported': 'Die video het {source} raampies per sekonde. Hierdie toestel speel tot {device}.',
  'core.reason.video_level_unsupported': 'Die video is te swaar vir hierdie toestel.',
  'core.reason.video_bitrate_unsupported': 'Die video bevat meer data as wat hierdie toestel kan lees.',
  'core.reason.video_interlaced_unsupported': 'Hierdie toestel speel nie interlaced video nie.',
  'core.reason.screen_no_hdr': 'Hierdie skerm wys nie HDR nie.',
  'core.reason.screen_hdr_format_unsupported': 'Hierdie skerm wys nie {source} nie.',
  'core.reason.sound_version_unsupported': 'Hierdie toestel speel nie hierdie weergawe van {codec}-klank nie.',
  'core.reason.sound_channels_unsupported': 'Die klank het {source} kanale. Hierdie toestel speel tot {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Hierdie toestel speel nie {source} Hz-klank nie.',
  'core.reason.sound_bit_depth_unsupported': 'Hierdie toestel speel nie {source}-bit klank nie.',
  'core.reason.output_passthrough_unsupported': 'Jou luidspreker of ontvanger neem nie {source}-klank aan nie.',
  'core.reason.output_channels_unsupported': 'Jou klankuitset neem tot {device} kanale.',
  'core.reason.output_sample_rate_unsupported': 'Jou klankuitset neem nie {source} Hz aan nie.',
  'core.reason.video_property_unsupported': 'Hierdie toestel speel nie hierdie video nie ({property}).',
  'core.reason.screen_property_unsupported': 'Hierdie skerm kan nie hierdie video wys nie ({property}).',
  'core.reason.sound_property_unsupported': 'Hierdie toestel speel nie hierdie klank nie ({property}).',
  'core.reason.output_property_unsupported': 'Jou klankuitset neem nie hierdie klank aan nie ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Hierdie speler speel nie {codec} in hierdie soort lêer nie.',
  'core.reason.video_combination_unsupported': 'Hierdie grootte en raamspoed saam is te veel vir hierdie toestel.',
  'core.reason.sound_combination_unsupported': 'Hierdie toestel speel nie hierdie klank in hierdie vorm nie.',

  // Redes: gemeet op hierdie toestel
  'core.reason.measured_decode_error': 'Hierdie weergawe het op hierdie toestel gestop.',
  'core.reason.measured_black_picture': 'Hierdie weergawe het geen beeld op hierdie toestel gewys nie.',
  'core.reason.measured_no_sound': 'Hierdie weergawe het geen klank op hierdie toestel gegee nie.',

  // Redes: nou net
  'core.reason.device_hot': 'Die toestel is te warm vir hierdie gehalte.',
  'core.reason.device_busy': 'Die toestel is te besig vir hierdie gehalte.',
  'core.reason.power_saving': 'Kragbesparing is aan.',
  'core.reason.low_memory': 'Die toestel het min geheue.',
  'core.reason.decoders_in_use': 'Nog \'n toepassing speel video.',
  'core.reason.screen_hdcp_missing': 'Die kabel of skerm laat beskermde video nie toe nie.',
  'core.reason.turned_off_by_user': 'Dit is in die instellings afgeskakel.',
  'core.reason.output_in_use': 'Nog \'n app gebruik die klankuitset.',
  'core.reason.line_too_slow': 'Jou verbinding is te stadig vir hierdie weergawe.',

  // Redes: wat wel kan
  'core.reason.system_says_smooth': 'Speel goed.',
  'core.reason.system_says_yes': 'Kan oopgemaak word.',
  'core.reason.system_says_rough': 'Speel, maar kan hak.',
  'core.reason.no_decoder_chip': 'Speel sonder video-skyfie, so dit kan hak.',
  'core.reason.measured_smooth': 'Het vroeër goed op hierdie toestel gespeel.',
  'core.reason.measured_dropped_frames': 'Het vroeër op hierdie toestel gehak.',
  'core.reason.screen_shows_range': 'Die skerm wys dit soos dit is.',
  'core.reason.screen_shows_base_range': 'Die skerm wys hierdie HDR-video sonder die ekstra data.',
  'core.reason.screen_range_mapped': 'HDR word as gewone kleur gewys.',
  'core.reason.output_plays': 'Die klank speel.',
  'core.reason.output_passthrough': 'Die klank gaan onveranderd na jou ontvanger.',
  'core.reason.output_bit_perfect': 'Die klank word glad nie verander nie.',
  'core.reason.output_resampled': 'Die klank word na \'n ander monsterfrekwensie omgeskakel.',
  'core.reason.output_downmixed': 'Surround speel met minder kanale.',
  'core.reason.line_fits': 'Jou verbinding is vinnig genoeg.',

  // Redes: onbekend
  'core.reason.system_no_answer': 'Die toestel het geen antwoord gegee nie. Ons probeer dit.',
  'core.reason.system_unreliable': 'Die toestel se antwoord kan nie vertrou word nie. Ons probeer dit.',
  'core.reason.source_value_missing': 'Iets oor hierdie lêer ontbreek. Ons probeer dit.',
  'core.reason.line_not_measured': 'Die verbinding is nog nie gemeet nie.',

  // Redes: bediener en lêer
  'core.reason.network_unreachable': 'Die bediener kan nie bereik word nie.',
  'core.reason.source_missing': 'Hierdie lêer is nou nie op die bediener nie.',
  'core.reason.source_corrupt': 'Hierdie lêer is beskadig.',
  'core.reason.source_protected': 'Hierdie lêer is teen kopiëring beskerm.',
  'core.reason.access_denied': 'Jy het geen toegang hiertoe nie.',
  'core.reason.server_error': 'Die bediener het \'n probleem.',
  'core.reason.server_busy': 'Die bediener is besig met ander kykers.',
  'core.reason.server_cannot_make': 'Hierdie bediener kan nie nog \'n weergawe maak nie.',
  'core.reason.offer_stale': 'Die lêer het verander.',
  'core.reason.stopped_by_user': 'Gestop.',
  'core.reason.engine_failed': 'Die speler kan nie begin nie.',
  'core.reason.unexplained_error': 'Dit kan nie hier speel nie.',
  'core.reason.nothing_left': 'Geen weergawe hiervan speel hier nie: {reason}.',
};

export default afTranslations;
