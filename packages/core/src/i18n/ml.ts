// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Malayalam core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'ml',
 *   translations: {
 *     ...defaultTranslations,
 *     ml: mlTranslations,
 *   },
 * });
 */
export const mlTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'ഇന്റർനെറ്റ് കണക്ഷൻ ഇല്ല.',
  'core.network.timeout': 'സെർവർ മറുപടി നൽകാൻ ഏറെ സമയമെടുക്കുന്നു.',
  'core.network.serverError': 'സെർവർ പ്രശ്നങ്ങൾ ഉണ്ട്. കുറച്ച് സമയത്ത് വീണ്ടും ശ്രമിക്കുക.',
  'core.network.notFound': 'ആ സামഗ്രി കണ്ടെത്താൻ കഴിഞ്ഞില്ല.',
  'core.network.rateLimited': 'വളരെയധികം അഭ്യർത്ഥനകൾ. കാരുണ്യം കാട്ടിയ് കുറയ്ക്കുക.',

  // Auth
  'core.auth.unauthenticated': 'വീണ്ടും സൈൻ ഇൻ ചെയ്യുക.',
  'core.auth.forbidden': 'നിങ്ങളുടെ അക്കൌണ്ടിന് ഈ സാമഗ്രിയിലേക്കുള്ള പ്രവേശനമില്ല.',
  'core.auth.refreshFailed': 'നിങ്ങളുടെ സെഷൻ പുതുക്കാൻ കഴിഞ്ഞില്ല. വീണ്ടും സൈൻ ഇൻ ചെയ്യുക.',

  // Browser policy
  'core.policy.autoplayBlocked': 'പ്ലേബാക്ക് ആരംഭിക്കാൻ എവിടെയെങ്കിലും ടാപ്പ് അല്ലെങ്കിൽ ക്ലിക്ക് ചെയ്യുക.',
  'core.policy.userGestureRequired': 'ഓഡിയോ സജ്ജമാക്കാൻ ടാപ്പ് ചെയ്യുക.',
  'core.policy.pipDenied': 'ഈ സന്ദർഭത്തിൽ ചിത്രത്തിന്റെ ചിത്രം അനുവദിച്ചിട്ടില്ല.',
  'core.policy.fullscreenDenied': 'ഈ സന്ദർഭത്തിൽ പൂർണ്ണ സ്ക്രീൻ അനുവദിച്ചിട്ടില്ല.',
  'core.policy.wakeLockDenied': 'പ്ലേബാക്കിന്റെ സമയത്ത് സ്ക്രീൻ മങ്ങിയിരിക്കാം.',

  // Media
  'core.media.unsupported': 'ഈ ഉപകരണത്തിന് ഈ ഫോർമാറ്റ് പ്ലേ ചെയ്യാൻ കഴിയില്ല.',

  'core.player.problem': 'പ്ലേയറിന് ഒരു പ്രശ്നമുണ്ട്.',
  'core.subtitles.unavailable': 'സബ്ടൈറ്റിലുകൾ ലഭ്യമല്ല.',
  'core.cast.stopped': 'കാസ്റ്റിങ് നിലച്ചു.',
  'core.cast.unavailable': 'കാസ്റ്റ് ചെയ്യാൻ കഴിയുന്നില്ല.',
  'core.cast.requestFailed': 'കാസ്റ്റ് ഉപകരണത്തിന് ഈ അഭ്യർഥന പൂർത്തിയാക്കാൻ കഴിയില്ല.',
  'core.lyrics.unavailable': 'പാട്ടിന്റെ വരികൾ ലഭ്യമല്ല.',
  'core.policy.outputPickUnavailable': 'ഈ ഉപകരണത്തിൽ ശബ്ദ ഔട്ട്പുട്ട് മാറ്റാൻ കഴിയില്ല.',
  'core.policy.audioOutputBlocked': 'ഓഡിയോ ഔട്ട്‌പുട്ട് മാറ്റുന്നത് തടഞ്ഞു.',
  'core.policy.audioOutputPermissionDenied': 'ഈ ഓഡിയോ ഔട്ട്‌പുട്ട് ഉപയോഗിക്കാൻ അനുമതി ലഭിച്ചില്ല.',
  'core.policy.audioOutputGone': 'ഈ ഓഡിയോ ഔട്ട്‌പുട്ട് ഇനി ലഭ്യമല്ല.',
  'core.policy.audioOutputFailed': 'ഓഡിയോ ഔട്ട്‌പുട്ട് മാറ്റാനായില്ല.',
  'core.policy.audioOutputTimeout': 'ഓഡിയോ ഔട്ട്‌പുട്ട് സമയത്ത് പ്രതികരിച്ചില്ല.',
  'core.media.video': 'ഈ ഉപകരണത്തിന് ഈ വീഡിയോ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.media.screen': 'ഈ സ്ക്രീനിന് ഈ വീഡിയോ കാണിക്കാൻ കഴിയില്ല.',
  'core.media.sound': 'ഈ ഉപകരണത്തിന് ഈ ഓഡിയോ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.media.output': 'നിങ്ങളുടെ ഓഡിയോ ഔട്ട്പുട്ട് ഈ ഓഡിയോ സ്വീകരിക്കില്ല.',
  'core.media.decodeFailed': 'പ്ലേബാക്ക് പരാജയപ്പെട്ടു — അടുത്ത ലഭ്യ ഉറവിലേക്കുള്ള സ്വിച്ച്.',
  'core.media.allDecodeFailed': 'ഇത് ഇവിടെ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',

  // DRM
  'core.drm.outputProtection': 'നിങ്ങളുടെ ഡിസ്പ്ലേ ഈ സാമഗ്രിയുടെ സുരക്ഷാ ആവശ്യകതകൾ പൂരിപ്പിക്കുന്നില്ല.',
  'core.drm.licenseFailed': 'ഈ സാമഗ്രിയുടെ ലൈസൻസ് ലഭിക്കാൻ കഴിഞ്ഞില്ല.',
  'core.drm.keySystemUnsupported': 'ഈ ഉപകരണത്തിന് സംരക്ഷിത ഫയലുകൾ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',

  // State / dev
  'core.state.queueEmpty': 'ക്യൂവിൽ ഒന്നും ഇല്ല.',
  'core.state.notReady': 'പ്ലേയർ ഇതുവരെ തയ്യാറാണ്.',

  // A11y announcements
  'core.a11y.playing': '{title} പ്ലേബാക്ക്',
  'core.a11y.paused': 'നിർത്തി',
  'core.a11y.stopped': 'നിർത്തി',
  'core.a11y.seeking': '{time} തിരയുന്നു',
  'core.a11y.trackChange': 'ഇപ്പോൾ {title} പ്ലേബാക്ക് ചെയ്യുന്നു',
  'core.a11y.error': 'പ്ലേബാക്കിനിടയിൽ ഒരു പിശക് സംഭവിച്ചു',
  'core.a11y.muted': 'നിശ്ശബ്ദം',
  'core.a11y.unmuted': 'ശബ്ദം ഓൺ',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'പ്ലേബാക്ക് നിർത്തിയിരിക്കുന്നു — മറ്റൊരു ടാബ് ഇപ്പോൾ പ്ലേബാക്ക് ചെയ്യുന്നു.',
  'plugin.media-session.unsupported': 'OS മീഡിയ നിയന്ത്രണങ്ങൾ ഈ ബ്രൗസറിൽ ലഭ്യമല്ല.',

  'core.reason.video_codec_missing': 'ഈ ഉപകരണത്തിന് {codec} വീഡിയോ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.reason.sound_codec_missing': 'ഈ ഉപകരണത്തിന് {codec} ഓഡിയോ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.reason.container_unsupported': 'ഈ പ്ലെയർ {source} ഫയലുകൾ തുറക്കില്ല.',
  'core.reason.video_profile_unsupported': 'ഈ ഉപകരണം ഈ തരം {codec} പ്ലേ ചെയ്യില്ല.',
  'core.reason.video_chroma_unsupported': 'ഈ ഉപകരണത്തിന് {source} വർണ്ണ വിശദാംശങ്ങൾ കാണിക്കാൻ കഴിയില്ല.',
  'core.reason.video_bit_depth_unsupported': 'വീഡിയോ {source}-ബിറ്റ് ആണ്. ഈ ഉപകരണം {device}-ബിറ്റ് വരെ പ്ലേ ചെയ്യും.',
  'core.reason.video_hdr_format_unsupported': 'ഈ ഉപകരണത്തിന് HDR പതിപ്പ് {source} പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.reason.video_size_unsupported': 'ചിത്രം ഈ ഉപകരണത്തിന് വളരെ വലുതാണ്.',
  'core.reason.video_frame_rate_unsupported': 'വീഡിയോയിൽ സെക്കൻഡിൽ {source} ഫ്രെയിമുകളുണ്ട്. ഈ ഉപകരണം {device} വരെ പ്ലേ ചെയ്യും.',
  'core.reason.video_level_unsupported': 'ഈ വീഡിയോ ഈ ഉപകരണത്തിന് വളരെ ഭാരമുള്ളതാണ്.',
  'core.reason.video_bitrate_unsupported': 'ഈ ഉപകരണത്തിന് വായിക്കാൻ കഴിയുന്നതിലും കൂടുതൽ ഡാറ്റ വീഡിയോയിലുണ്ട്.',
  'core.reason.video_interlaced_unsupported': 'ഈ ഉപകരണത്തിന് ഇന്റർലേസ്ഡ് വീഡിയോ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.reason.screen_no_hdr': 'ഈ സ്ക്രീൻ HDR കാണിക്കില്ല.',
  'core.reason.screen_hdr_format_unsupported': 'ഈ സ്ക്രീനിന് {source} കാണിക്കാൻ കഴിയില്ല.',
  'core.reason.sound_version_unsupported': 'ഈ ഉപകരണത്തിന് ഈ പതിപ്പിലുള്ള {codec} ഓഡിയോ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.reason.sound_channels_unsupported': 'ഓഡിയോയിൽ {source} ചാനലുകളുണ്ട്. ഈ ഉപകരണം {device} ചാനൽ വരെ പ്ലേ ചെയ്യും.',
  'core.reason.sound_sample_rate_unsupported': 'ഈ ഉപകരണത്തിന് {source} Hz ഓഡിയോ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.reason.sound_bit_depth_unsupported': 'ഈ ഉപകരണത്തിന് {source}-ബിറ്റ് ഓഡിയോ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.reason.output_passthrough_unsupported': 'നിങ്ങളുടെ സ്പീക്കറോ റിസീവറോ {source} ഓഡിയോ സ്വീകരിക്കില്ല.',
  'core.reason.output_channels_unsupported': 'നിങ്ങളുടെ ഓഡിയോ ഔട്ട്പുട്ട് {device} ചാനൽ വരെ സ്വീകരിക്കും.',
  'core.reason.output_sample_rate_unsupported': 'നിങ്ങളുടെ ഓഡിയോ ഔട്ട്പുട്ട് {source} Hz സ്വീകരിക്കില്ല.',
  'core.reason.video_property_unsupported': 'ഈ ഉപകരണത്തിന് ഈ വീഡിയോ പ്ലേ ചെയ്യാൻ കഴിയില്ല ({property}).',
  'core.reason.screen_property_unsupported': 'ഈ സ്ക്രീനിന് ഈ വീഡിയോ കാണിക്കാൻ കഴിയില്ല ({property}).',
  'core.reason.sound_property_unsupported': 'ഈ ഉപകരണത്തിന് ഈ ഓഡിയോ പ്ലേ ചെയ്യാൻ കഴിയില്ല ({property}).',
  'core.reason.output_property_unsupported': 'നിങ്ങളുടെ ഓഡിയോ ഔട്ട്പുട്ട് ഈ ഓഡിയോ സ്വീകരിക്കില്ല ({property}).',
  'core.reason.container_codec_pair_unsupported': 'ഈ പ്ലെയർ ഈ തരം ഫയലിൽ {codec} പ്ലേ ചെയ്യില്ല.',
  'core.reason.video_combination_unsupported': 'ഈ വലിപ്പവും ഫ്രെയിം നിരക്കും ചേർന്ന് ഈ ഉപകരണത്തിന് വളരെ കൂടുതലാണ്.',
  'core.reason.sound_combination_unsupported': 'ഈ ഉപകരണത്തിന് ഈ ഓഡിയോ ഈ രൂപത്തിൽ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.reason.measured_decode_error': 'ഈ പതിപ്പ് ഈ ഉപകരണത്തിൽ നിന്നുപോയി.',
  'core.reason.measured_black_picture': 'ഈ പതിപ്പ് ഈ ഉപകരണത്തിൽ ചിത്രം കാണിച്ചില്ല.',
  'core.reason.measured_no_sound': 'ഈ പതിപ്പ് ഈ ഉപകരണത്തിൽ ശബ്ദം നൽകിയില്ല.',
  'core.reason.device_hot': 'ഈ നിലവാരത്തിന് ഉപകരണം വളരെ ചൂടാണ്.',
  'core.reason.device_busy': 'ഈ നിലവാരത്തിന് ഉപകരണം വളരെ തിരക്കിലാണ്.',
  'core.reason.power_saving': 'പവർ സേവിംഗ് ഓണാണ്.',
  'core.reason.low_memory': 'ഉപകരണത്തിൽ മെമ്മറി കുറവാണ്.',
  'core.reason.decoders_in_use': 'മറ്റൊരു ആപ്പ് വീഡിയോ പ്ലേ ചെയ്യുന്നു.',
  'core.reason.screen_hdcp_missing': 'കേബിളോ സ്ക്രീനോ സംരക്ഷിത വീഡിയോ അനുവദിക്കുന്നില്ല.',
  'core.reason.turned_off_by_user': 'ക്രമീകരണങ്ങളിൽ ഇത് ഓഫാണ്.',
  'core.reason.output_in_use': 'മറ്റൊരു ആപ്പ് ഓഡിയോ ഔട്ട്പുട്ട് ഉപയോഗിക്കുന്നു.',
  'core.reason.line_too_slow': 'ഈ പതിപ്പിന് നിങ്ങളുടെ കണക്ഷൻ വളരെ മന്ദഗതിയിലാണ്.',
  'core.reason.system_says_smooth': 'നന്നായി പ്ലേ ചെയ്യുന്നു.',
  'core.reason.system_says_yes': 'തുറക്കാം.',
  'core.reason.system_says_rough': 'പ്ലേ ചെയ്യുന്നു, പക്ഷേ ഇടയ്ക്ക് മുടങ്ങാം.',
  'core.reason.no_decoder_chip': 'വീഡിയോ ചിപ്പില്ലാതെ പ്ലേ ചെയ്യുന്നു, അതിനാൽ മുടങ്ങാം.',
  'core.reason.measured_smooth': 'മുമ്പ് ഈ ഉപകരണത്തിൽ നന്നായി പ്ലേ ചെയ്തിരുന്നു.',
  'core.reason.measured_dropped_frames': 'മുമ്പ് ഈ ഉപകരണത്തിൽ മുടങ്ങിയിരുന്നു.',
  'core.reason.screen_shows_range': 'സ്ക്രീൻ അത് ഉള്ളതുപോലെ കാണിക്കുന്നു.',
  'core.reason.screen_shows_base_range': 'ഈ HDR വീഡിയോ അധിക ഡാറ്റ ഇല്ലാതെ സ്ക്രീൻ കാണിക്കുന്നു.',
  'core.reason.screen_range_mapped': 'HDR സാധാരണ നിറങ്ങളായി കാണിക്കുന്നു.',
  'core.reason.output_plays': 'ഓഡിയോ പ്ലേ ആകുന്നു.',
  'core.reason.output_passthrough': 'ഓഡിയോ മാറ്റമില്ലാതെ നിങ്ങളുടെ റിസീവറിലേക്ക് പോകുന്നു.',
  'core.reason.output_bit_perfect': 'ഓഡിയോ ഒട്ടും മാറ്റുന്നില്ല.',
  'core.reason.output_resampled': 'ഓഡിയോ മറ്റൊരു സാമ്പിൾ നിരക്കിലേക്ക് മാറ്റുന്നു.',
  'core.reason.output_downmixed': 'സറൗണ്ട് കുറച്ച് ചാനലുകളിൽ പ്ലേ ചെയ്യുന്നു.',
  'core.reason.line_fits': 'നിങ്ങളുടെ കണക്ഷൻ വേണ്ടത്ര വേഗമുള്ളതാണ്.',
  'core.reason.system_no_answer': 'ഉപകരണം മറുപടി നൽകിയില്ല. ഞങ്ങൾ വീണ്ടും ശ്രമിക്കുന്നു.',
  'core.reason.system_unreliable': 'ഉപകരണത്തിന്റെ മറുപടി വിശ്വസിക്കാനാകില്ല. ഞങ്ങൾ വീണ്ടും ശ്രമിക്കുന്നു.',
  'core.reason.source_value_missing': 'ഈ ഫയലിനെക്കുറിച്ചുള്ള ഒരു വിവരം കാണുന്നില്ല. ഞങ്ങൾ വീണ്ടും ശ്രമിക്കുന്നു.',
  'core.reason.line_not_measured': 'കണക്ഷൻ ഇതുവരെ അളന്നിട്ടില്ല.',
  'core.reason.network_unreachable': 'സെർവറിൽ എത്താൻ കഴിയില്ല.',
  'core.reason.source_missing': 'ഈ ഫയൽ ഇപ്പോൾ സെർവറിലില്ല.',
  'core.reason.source_corrupt': 'ഈ ഫയൽ കേടായതാണ്.',
  'core.reason.source_protected': 'ഈ ഫയൽ പകർത്തുന്നതിൽ നിന്ന് സംരക്ഷിച്ചിരിക്കുന്നു.',
  'core.reason.access_denied': 'ഇതിലേക്ക് നിങ്ങൾക്ക് പ്രവേശനമില്ല.',
  'core.reason.server_error': 'സെർവറിന് ഒരു പ്രശ്നമുണ്ട്.',
  'core.reason.server_busy': 'സെർവർ മറ്റ് കാഴ്ചക്കാരുമായി തിരക്കിലാണ്.',
  'core.reason.server_cannot_make': 'ഈ സെർവറിന് മറ്റൊരു പതിപ്പ് ഉണ്ടാക്കാൻ കഴിയില്ല.',
  'core.reason.offer_stale': 'ഫയൽ മാറി.',
  'core.reason.stopped_by_user': 'നിർത്തി.',
  'core.reason.engine_failed': 'പ്ലേയർ ആരംഭിക്കുന്നില്ല.',
  'core.reason.unexplained_error': 'ഇത് ഇവിടെ പ്ലേ ചെയ്യാൻ കഴിയില്ല.',
  'core.reason.nothing_left': 'ഈ ഉള്ളടക്കത്തിന്റെ ഒരു പതിപ്പും ഇവിടെ പ്ലേ ചെയ്യില്ല: {reason}.',
};

export default mlTranslations;
