// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Swedish core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'sv',
 *   translations: {
 *     ...defaultTranslations,
 *     sv: svTranslations,
 *   },
 * });
 */
export const svTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Ingen internetanslutning.',
  'core.network.timeout': 'Servern tar för lång tid på sig att svara.',
  'core.network.serverError': 'Servern har problem. Försök igen om en stund.',
  'core.network.notFound': 'Det innehållet kunde inte hittas.',
  'core.network.rateLimited': 'För många begäranden. Vänligen sakta ned.',

  // Auth
  'core.auth.unauthenticated': 'Logga in igen.',
  'core.auth.forbidden': 'Ditt konto har ingen åtkomst till detta innehål.',
  'core.auth.refreshFailed': 'Kunde inte uppdatera din session. Logga in igen.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Rör eller klicka någonstans för att starta uppspelning.',
  'core.policy.userGestureRequired': 'Rör för att aktivera ljud.',
  'core.policy.pipDenied': 'Bild-i-bild är inte tillåten i detta sammanhang.',
  'core.policy.fullscreenDenied': 'Helskärm är inte tillåten i detta sammanhang.',
  'core.policy.wakeLockDenied': 'Skärmen kan bli svagare under uppspelning.',

  // Media
  'core.media.unsupported': 'Den här enheten kan inte spela upp det här formatet.',

  'core.player.problem': 'Spelaren har ett problem.',
  'core.subtitles.unavailable': 'Undertexter är inte tillgängliga.',
  'core.cast.stopped': 'Castningen har stoppats.',
  'core.cast.unavailable': 'Det går inte att casta.',
  'core.cast.requestFailed': 'Den mottagande enheten kan inte slutföra den här begäran.',
  'core.lyrics.unavailable': 'Sångtexten är inte tillgänglig.',
  'core.policy.outputPickUnavailable': 'Ljudutgången går inte att ändra på den här enheten.',
  'core.policy.audioOutputBlocked': 'Byte av ljudutgång blockerades.',
  'core.policy.audioOutputPermissionDenied': 'Åtkomst till den här ljudutgången nekades.',
  'core.policy.audioOutputGone': 'Den här ljudutgången är inte längre tillgänglig.',
  'core.policy.audioOutputFailed': 'Det gick inte att byta ljudutgång.',
  'core.policy.audioOutputTimeout': 'Ljudutgången svarade inte i tid.',
  'core.media.video': 'Den här enheten spelar inte upp den här videon.',
  'core.media.screen': 'Den här skärmen kan inte visa den här videon.',
  'core.media.sound': 'Den här enheten spelar inte upp det här ljudet.',
  'core.media.output': 'Din ljudutgång tar inte emot det här ljudet.',
  'core.media.decodeFailed': 'Uppspelning misslyckades — växlar till nästa tillgängliga källa.',
  'core.media.allDecodeFailed': 'Detta kan inte spelas upp här.',

  // DRM
  'core.drm.outputProtection': 'Din display uppfyller inte skyddskraven för detta innehål.',
  'core.drm.licenseFailed': 'Kunde inte få en licens för detta innehål.',
  'core.drm.keySystemUnsupported': 'Den här enheten kan inte spela upp skyddade filer.',

  // State / dev
  'core.state.queueEmpty': 'Det finns inget i kön.',
  'core.state.notReady': 'Spelaren är inte klar än.',

  // A11y announcements
  'core.a11y.playing': 'Spelar {title}',
  'core.a11y.paused': 'Pausad',
  'core.a11y.stopped': 'Stoppad',
  'core.a11y.seeking': 'Söker till {time}',
  'core.a11y.trackChange': 'Spelar nu {title}',
  'core.a11y.error': 'Ett fel uppstod under uppspelning',
  'core.a11y.muted': 'Tystnad',
  'core.a11y.unmuted': 'Ljud på',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Uppspelningen pausades — en annan flik spelas nu.',
  'plugin.media-session.unsupported': 'OS-mediekontroller är inte tillgängliga i denna webbläsare.',

  // Orsaker: enhet och skärm
  'core.reason.video_codec_missing': 'Den här enheten kan inte spela upp {codec}-video.',
  'core.reason.sound_codec_missing': 'Den här enheten kan inte spela upp {codec}-ljud.',
  'core.reason.container_unsupported': 'Den här spelaren öppnar inte {source}-filer.',
  'core.reason.video_profile_unsupported': 'Den här enheten spelar inte upp den här typen av {codec}.',
  'core.reason.video_chroma_unsupported': 'Den här enheten visar inte {source}-färgdetaljer.',
  'core.reason.video_bit_depth_unsupported': 'Videon är {source}-bitars. Den här enheten spelar upp till {device}-bitars.',
  'core.reason.video_hdr_format_unsupported': 'Den här enheten spelar inte upp HDR-versionen {source}.',
  'core.reason.video_size_unsupported': 'Bilden är för stor för den här enheten.',
  'core.reason.video_frame_rate_unsupported': 'Videon har {source} bilder per sekund. Den här enheten spelar upp till {device}.',
  'core.reason.video_level_unsupported': 'Videon är för krävande för den här enheten.',
  'core.reason.video_bitrate_unsupported': 'Videon innehåller mer data än den här enheten kan läsa.',
  'core.reason.video_interlaced_unsupported': 'Den här enheten spelar inte upp interlaced-video.',
  'core.reason.screen_no_hdr': 'Den här skärmen visar inte HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Den här skärmen visar inte {source}.',
  'core.reason.sound_version_unsupported': 'Den här enheten spelar inte upp den här versionen av {codec}-ljud.',
  'core.reason.sound_channels_unsupported': 'Ljudet har {source} kanaler. Den här enheten spelar upp till {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Den här enheten spelar inte upp ljud med {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Den här enheten spelar inte upp {source}-bitars ljud.',
  'core.reason.output_passthrough_unsupported': 'Din högtalare eller receiver tar inte emot {source}-ljud.',
  'core.reason.output_channels_unsupported': 'Din ljudutgång klarar upp till {device} kanaler.',
  'core.reason.output_sample_rate_unsupported': 'Din ljudutgång klarar inte {source} Hz.',
  'core.reason.video_property_unsupported': 'Den här enheten spelar inte upp den här videon ({property}).',
  'core.reason.screen_property_unsupported': 'Den här skärmen kan inte visa den här videon ({property}).',
  'core.reason.sound_property_unsupported': 'Den här enheten spelar inte upp det här ljudet ({property}).',
  'core.reason.output_property_unsupported': 'Din ljudutgång tar inte emot det här ljudet ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Den här spelaren spelar inte upp {codec} i den här filtypen.',
  'core.reason.video_combination_unsupported': 'Den här storleken och bildhastigheten tillsammans är för mycket för den här enheten.',
  'core.reason.sound_combination_unsupported': 'Den här enheten spelar inte upp det här ljudet i den här formen.',

  // Orsaker: mätt på den här enheten
  'core.reason.measured_decode_error': 'Den här versionen stannade på den här enheten.',
  'core.reason.measured_black_picture': 'Den här versionen visade ingen bild på den här enheten.',
  'core.reason.measured_no_sound': 'Den här versionen gav inget ljud på den här enheten.',

  // Orsaker: just nu
  'core.reason.device_hot': 'Enheten är för varm för den här kvaliteten.',
  'core.reason.device_busy': 'Enheten är för upptagen för den här kvaliteten.',
  'core.reason.power_saving': 'Strömsparläge är på.',
  'core.reason.low_memory': 'Enheten har för lite minne.',
  'core.reason.decoders_in_use': 'En annan app spelar upp video.',
  'core.reason.screen_hdcp_missing': 'Kabeln eller skärmen tillåter inte skyddad video.',
  'core.reason.turned_off_by_user': 'Detta är avstängt i inställningarna.',
  'core.reason.output_in_use': 'En annan app använder ljudutgången.',
  'core.reason.line_too_slow': 'Din anslutning är för långsam för den här versionen.',

  // Orsaker: det som redan fungerar
  'core.reason.system_says_smooth': 'Spelas bra.',
  'core.reason.system_says_yes': 'Kan öppnas.',
  'core.reason.system_says_rough': 'Spelas, men kan hacka.',
  'core.reason.no_decoder_chip': 'Spelas utan videochip, så det kan hacka.',
  'core.reason.measured_smooth': 'Spelades bra på den här enheten tidigare.',
  'core.reason.measured_dropped_frames': 'Hackade på den här enheten tidigare.',
  'core.reason.screen_shows_range': 'Skärmen visar det som det är.',
  'core.reason.screen_shows_base_range': 'Skärmen visar den här HDR-videon utan den extra informationen.',
  'core.reason.screen_range_mapped': 'HDR visas som vanlig färg.',
  'core.reason.output_plays': 'Ljudet spelas.',
  'core.reason.output_passthrough': 'Ljudet går till din receiver oförändrat.',
  'core.reason.output_bit_perfect': 'Ljudet ändras inte alls.',
  'core.reason.output_resampled': 'Ljudet ändras till en annan samplingsfrekvens.',
  'core.reason.output_downmixed': 'Surround spelas med färre kanaler.',
  'core.reason.line_fits': 'Din anslutning är tillräckligt snabb.',

  // Orsaker: okänt
  'core.reason.system_no_answer': 'Enheten svarade inte. Vi försöker.',
  'core.reason.system_unreliable': 'Enhetens svar går inte att lita på. Vi försöker.',
  'core.reason.source_value_missing': 'En uppgift om den här filen saknas. Vi försöker.',
  'core.reason.line_not_measured': 'Anslutningen är inte mätt ännu.',

  // Orsaker: server och fil
  'core.reason.network_unreachable': 'Servern går inte att nå.',
  'core.reason.source_missing': 'Den här filen finns inte på servern just nu.',
  'core.reason.source_corrupt': 'Den här filen är skadad.',
  'core.reason.source_protected': 'Den här filen är kopieringsskyddad.',
  'core.reason.access_denied': 'Du har inte åtkomst till det här.',
  'core.reason.server_error': 'Servern har ett problem.',
  'core.reason.server_busy': 'Servern är upptagen med andra tittare.',
  'core.reason.server_cannot_make': 'Den här servern kan inte skapa en annan version.',
  'core.reason.offer_stale': 'Filen har ändrats.',
  'core.reason.stopped_by_user': 'Stoppad.',
  'core.reason.engine_failed': 'Spelaren kan inte starta.',
  'core.reason.unexplained_error': 'Detta kan inte spelas upp här.',
  'core.reason.nothing_left': 'Ingen version av det här spelas upp här: {reason}.',
};

export default svTranslations;
