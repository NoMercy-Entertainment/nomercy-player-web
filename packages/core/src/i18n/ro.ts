// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Romanian core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ro',
 *   translations: {
 *     ...defaultTranslations,
 *     ro: roTranslations,
 *   },
 * });
 */
export const roTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Nicio conexiune la Internet.',
  'core.network.timeout': 'Serverul răspunde prea greu.',
  'core.network.serverError': 'Serverul are probleme. Încercați din nou într-un moment.',
  'core.network.notFound': 'Acel conținut nu a putut fi găsit.',
  'core.network.rateLimited': 'Prea multe cereri. Vă rog, încetiniți.',

  // Auth
  'core.auth.unauthenticated': 'Conectați-vă din nou.',
  'core.auth.forbidden': 'Contul dvs. nu are acces la acest conținut.',
  'core.auth.refreshFailed': 'Nu s-a putut reîmprospăta sesiunea. Conectați-vă din nou.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Atingeți sau faceți clic oriunde pentru a începe redarea.',
  'core.policy.userGestureRequired': 'Atingeți pentru a activa audio.',
  'core.policy.pipDenied': 'Imaginea în imagine nu este permisă în acest context.',
  'core.policy.fullscreenDenied': 'Ecran complet nu este permis în acest context.',
  'core.policy.wakeLockDenied': 'Ecranul poate să se stingă în timpul redării.',

  // Media
  'core.media.unsupported': 'Acest dispozitiv nu acceptă acest format.',

  'core.player.problem': 'Playerul are o problemă.',
  'core.subtitles.unavailable': 'Subtitrările nu sunt disponibile.',
  'core.cast.stopped': 'Transmiterea s-a oprit.',
  'core.cast.unavailable': 'Transmiterea pe alt dispozitiv nu este disponibilă.',
  'core.cast.requestFailed': 'Dispozitivul receptor nu poate finaliza această solicitare.',
  'core.lyrics.unavailable': 'Versurile nu sunt disponibile.',
  'core.policy.outputPickUnavailable': 'Ieșirea audio nu poate fi schimbată pe acest dispozitiv.',
  'core.policy.audioOutputBlocked': 'Schimbarea ieșirii audio a fost blocată.',
  'core.policy.audioOutputPermissionDenied': 'Accesul la această ieșire audio a fost refuzat.',
  'core.policy.audioOutputGone': 'Această ieșire audio nu mai este disponibilă.',
  'core.policy.audioOutputFailed': 'Nu s-a putut schimba ieșirea audio.',
  'core.policy.audioOutputTimeout': 'Ieșirea audio nu a răspuns la timp.',
  'core.media.video': 'Acest dispozitiv nu redă acest videoclip.',
  'core.media.screen': 'Acest ecran nu poate afișa acest videoclip.',
  'core.media.sound': 'Acest dispozitiv nu redă acest sunet.',
  'core.media.output': 'Ieșirea dvs. audio nu acceptă acest sunet.',
  'core.media.decodeFailed': 'Redarea a eșuat — se comută la următoarea sursă disponibilă.',
  'core.media.allDecodeFailed': 'Acest lucru nu poate fi redat aici.',

  // DRM
  'core.drm.outputProtection': 'Afișajul dvs. nu îndeplinește cerințele de protecție pentru acest conținut.',
  'core.drm.licenseFailed': 'Nu s-a putut obține o licență pentru acest conținut.',
  'core.drm.keySystemUnsupported': 'Acest dispozitiv nu poate reda fișiere protejate.',

  // State / dev
  'core.state.queueEmpty': 'Nu este nimic în coadă.',
  'core.state.notReady': 'Playerul nu este încă gata.',

  // A11y announcements
  'core.a11y.playing': 'Se redă {title}',
  'core.a11y.paused': 'Pus pe pauză',
  'core.a11y.stopped': 'Oprit',
  'core.a11y.seeking': 'Caut {time}',
  'core.a11y.trackChange': 'Se redă acum {title}',
  'core.a11y.error': 'O eroare s-a produs în timpul redării',
  'core.a11y.muted': 'Negăsit',
  'core.a11y.unmuted': 'Sunet pornit',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Redarea a fost pusă pe pauză — o altă filă se redă acum.',
  'plugin.media-session.unsupported': 'Controalele media ale SO nu sunt disponibile în acest browser.',

  // Motive: dispozitiv și ecran
  'core.reason.video_codec_missing': 'Acest dispozitiv nu poate reda video {codec}.',
  'core.reason.sound_codec_missing': 'Acest dispozitiv nu poate reda sunet {codec}.',
  'core.reason.container_unsupported': 'Acest player nu deschide fișiere {source}.',
  'core.reason.video_profile_unsupported': 'Acest dispozitiv nu redă acest fel de {codec}.',
  'core.reason.video_chroma_unsupported': 'Acest dispozitiv nu afișează detaliile de culoare {source}.',
  'core.reason.video_bit_depth_unsupported': 'Videoclipul are {source} biți. Acest dispozitiv redă până la {device} biți.',
  'core.reason.video_hdr_format_unsupported': 'Acest dispozitiv nu redă versiunea HDR {source}.',
  'core.reason.video_size_unsupported': 'Imaginea este prea mare pentru acest dispozitiv.',
  'core.reason.video_frame_rate_unsupported': 'Videoclipul are {source} cadre pe secundă. Acest dispozitiv redă până la {device}.',
  'core.reason.video_level_unsupported': 'Videoclipul este prea solicitant pentru acest dispozitiv.',
  'core.reason.video_bitrate_unsupported': 'Videoclipul conține mai multe date decât poate citi acest dispozitiv.',
  'core.reason.video_interlaced_unsupported': 'Acest dispozitiv nu redă video întrețesut.',
  'core.reason.screen_no_hdr': 'Acest ecran nu afișează HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Acest ecran nu afișează {source}.',
  'core.reason.sound_version_unsupported': 'Acest dispozitiv nu redă această versiune de sunet {codec}.',
  'core.reason.sound_channels_unsupported': 'Sunetul are {source} canale. Acest dispozitiv redă până la {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Acest dispozitiv nu redă sunet de {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Acest dispozitiv nu redă sunet de {source} biți.',
  'core.reason.output_passthrough_unsupported': 'Boxa sau receiverul dvs. nu acceptă sunet {source}.',
  'core.reason.output_channels_unsupported': 'Ieșirea dvs. audio acceptă până la {device} canale.',
  'core.reason.output_sample_rate_unsupported': 'Ieșirea dvs. audio nu acceptă {source} Hz.',
  'core.reason.video_property_unsupported': 'Acest dispozitiv nu redă acest videoclip ({property}).',
  'core.reason.screen_property_unsupported': 'Acest ecran nu poate afișa acest videoclip ({property}).',
  'core.reason.sound_property_unsupported': 'Acest dispozitiv nu redă acest sunet ({property}).',
  'core.reason.output_property_unsupported': 'Ieșirea dvs. audio nu acceptă acest sunet ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Acest player nu redă {codec} în acest fel de fișier.',
  'core.reason.video_combination_unsupported': 'Această dimensiune și această rată de cadre împreună sunt prea mult pentru acest dispozitiv.',
  'core.reason.sound_combination_unsupported': 'Acest dispozitiv nu redă acest sunet în această formă.',

  // Motive: măsurat pe acest dispozitiv
  'core.reason.measured_decode_error': 'Această versiune s-a oprit pe acest dispozitiv.',
  'core.reason.measured_black_picture': 'Această versiune nu a afișat imagine pe acest dispozitiv.',
  'core.reason.measured_no_sound': 'Această versiune nu a avut sunet pe acest dispozitiv.',

  // Motive: acum
  'core.reason.device_hot': 'Dispozitivul este prea cald pentru această calitate.',
  'core.reason.device_busy': 'Dispozitivul este prea ocupat pentru această calitate.',
  'core.reason.power_saving': 'Economisirea energiei este activată.',
  'core.reason.low_memory': 'Dispozitivul are prea puțină memorie.',
  'core.reason.decoders_in_use': 'O altă aplicație redă un videoclip.',
  'core.reason.screen_hdcp_missing': 'Cablul sau ecranul nu permit videoclipuri protejate.',
  'core.reason.turned_off_by_user': 'Această opțiune este dezactivată în setări.',
  'core.reason.output_in_use': 'O altă aplicație folosește ieșirea audio.',
  'core.reason.line_too_slow': 'Conexiunea dvs. este prea lentă pentru această versiune.',

  // Motive: ce merge deja
  'core.reason.system_says_smooth': 'Se redă bine.',
  'core.reason.system_says_yes': 'Poate fi deschis.',
  'core.reason.system_says_rough': 'Se redă, dar poate bâlbâi.',
  'core.reason.no_decoder_chip': 'Se redă fără cip video, așa că poate bâlbâi.',
  'core.reason.measured_smooth': 'S-a redat bine pe acest dispozitiv înainte.',
  'core.reason.measured_dropped_frames': 'A bâlbâit înainte pe acest dispozitiv.',
  'core.reason.screen_shows_range': 'Ecranul îl afișează așa cum este.',
  'core.reason.screen_shows_base_range': 'Ecranul afișează acest videoclip HDR fără datele suplimentare.',
  'core.reason.screen_range_mapped': 'HDR este afișat ca o culoare normală.',
  'core.reason.output_plays': 'Sunetul se redă.',
  'core.reason.output_passthrough': 'Sunetul ajunge neschimbat la receiverul dvs.',
  'core.reason.output_bit_perfect': 'Sunetul nu este deloc modificat.',
  'core.reason.output_resampled': 'Sunetul este convertit la altă rată de eșantionare.',
  'core.reason.output_downmixed': 'Surroundul se redă cu mai puține canale.',
  'core.reason.line_fits': 'Conexiunea dvs. este destul de rapidă.',

  // Motive: necunoscut
  'core.reason.system_no_answer': 'Dispozitivul nu a răspuns. Încercăm.',
  'core.reason.system_unreliable': 'Răspunsul dispozitivului nu poate fi crezut. Încercăm.',
  'core.reason.source_value_missing': 'Lipsește o informație despre acest fișier. Încercăm.',
  'core.reason.line_not_measured': 'Conexiunea nu a fost măsurată încă.',

  // Motive: server și fișier
  'core.reason.network_unreachable': 'Serverul nu poate fi contactat.',
  'core.reason.source_missing': 'Acest fișier nu se află acum pe server.',
  'core.reason.source_corrupt': 'Acest fișier este deteriorat.',
  'core.reason.source_protected': 'Acest fișier este protejat împotriva copierii.',
  'core.reason.access_denied': 'Nu aveți acces la asta.',
  'core.reason.server_error': 'Serverul are o problemă.',
  'core.reason.server_busy': 'Serverul este ocupat cu alți spectatori.',
  'core.reason.server_cannot_make': 'Acest server nu poate face altă versiune.',
  'core.reason.offer_stale': 'Fișierul s-a schimbat.',
  'core.reason.stopped_by_user': 'Oprit.',
  'core.reason.engine_failed': 'Playerul nu poate porni.',
  'core.reason.unexplained_error': 'Acest lucru nu poate fi redat aici.',
  'core.reason.nothing_left': 'Nicio versiune a acestuia nu se redă aici: {reason}.',
};

export default roTranslations;
