// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Telugu core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'te',
 *   translations: {
 *     ...defaultTranslations,
 *     te: teTranslations,
 *   },
 * });
 */
export const teTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'ఇంటర్నెట్ సంযోగం లేదు.',
  'core.network.timeout': 'సర్వర్ స్పందించడానికి చాలా సమయం తీసుకుంటోంది.',
  'core.network.serverError': 'సర్వర్‌కు సమస్యలు ఉన్నాయి. క్షణం సమయానికి మళ్ళీ ప్రయత్నించండి.',
  'core.network.notFound': 'ఆ కంటెంట్‌ను కనుగొనలేము.',
  'core.network.rateLimited': 'చాలా అభ్యర్థనలు. దయచేసి నెమ్మదించండి.',

  // Auth
  'core.auth.unauthenticated': 'మళ్లీ సైన్ ఇన్ చేయండి.',
  'core.auth.forbidden': 'మీ ఖాతకు ఈ కంటెంట్‌కు ప్రాప్యత లేదు.',
  'core.auth.refreshFailed': 'మీ సెషన్‌ను రిఫ్రెష్ చేయలేము. మళ్ళీ సైన్ ఇన్ చేయండి.',

  // Browser policy
  'core.policy.autoplayBlocked': 'ప్లేబ్యాక్‌ను ప్రారంభించడానికి ఎక్కడైనా ట్యాప్ లేదా క్లిక్ చేయండి.',
  'core.policy.userGestureRequired': 'ఆడియో ప్రారంభించడానికి ట్యాప్ చేయండి.',
  'core.policy.pipDenied': 'ఈ సందర్భంలో చిత్ర-ఇన్-చిత్ర అనుమతించబడదు.',
  'core.policy.fullscreenDenied': 'ఈ సందర్భంలో పూర్ణ స్క్రీన్ అనుమతించబడదు.',
  'core.policy.wakeLockDenied': 'ప్లేబ్యాక్ సమయంలో స్క్రీన్ మందం చేయవచ్చు.',

  // Media
  'core.media.unsupported': 'ఈ పరికరం ఈ ఫార్మాట్‌ను ప్లే చేయదు.',

  'core.player.problem': 'ప్లేయర్‌లో సమస్య ఉంది.',
  'core.subtitles.unavailable': 'ఉపశీర్షికలు అందుబాటులో లేవు.',
  'core.cast.stopped': 'కాస్టింగ్ ఆగిపోయింది.',
  'core.cast.unavailable': 'కాస్ట్ చేయడం సాధ్యం కాదు.',
  'core.cast.requestFailed': 'కాస్ట్ పరికరం ఈ అభ్యర్థనను పూర్తి చేయలేదు.',
  'core.lyrics.unavailable': 'పాట సాహిత్యం అందుబాటులో లేదు.',
  'core.policy.outputPickUnavailable': 'ఈ పరికరంలో సౌండ్ అవుట్‌పుట్‌ను మార్చలేరు.',
  'core.policy.audioOutputBlocked': 'ఆడియో అవుట్‌పుట్ మార్పు నిరోధించబడింది.',
  'core.policy.audioOutputPermissionDenied': 'ఈ ఆడియో అవుట్‌పుట్ వాడటానికి అనుమతి నిరాకరించబడింది.',
  'core.policy.audioOutputGone': 'ఈ ఆడియో అవుట్‌పుట్ ఇక అందుబాటులో లేదు.',
  'core.policy.audioOutputFailed': 'ఆడియో అవుట్‌పుట్‌ను మార్చలేకపోయాం.',
  'core.policy.audioOutputTimeout': 'ఆడియో అవుట్‌పుట్ సకాలంలో స్పందించలేదు.',
  'core.media.video': 'ఈ పరికరం ఈ వీడియోను ప్లే చేయదు.',
  'core.media.screen': 'ఈ స్క్రీన్ ఈ వీడియోను చూపించలేదు.',
  'core.media.sound': 'ఈ పరికరం ఈ ఆడియోను ప్లే చేయదు.',
  'core.media.output': 'మీ ఆడియో అవుట్‌పుట్ ఈ ఆడియోను అంగీకరించదు.',
  'core.media.decodeFailed': 'ప్లేబ్యాక్ విఫలమైంది - తదుపరి అందుబాటులో ఉన్న మూలానికి మారుతుంది.',
  'core.media.allDecodeFailed': 'దీన్ని ఇక్కడ ప్లే చేయలేరు.',

  // DRM
  'core.drm.outputProtection': 'మీ ప్రదర్శన ఈ కంటెంట్ కోసం సంరక్షణ అవసరాలను తీరుస్తుంది.',
  'core.drm.licenseFailed': 'ఈ కంటెంట్ కోసం లైసెన్స్ పొందలేకపోయాను.',
  'core.drm.keySystemUnsupported': 'ఈ పరికరం రక్షిత ఫైల్‌లను ప్లే చేయదు.',

  // State / dev
  'core.state.queueEmpty': 'క్యూలో ఏమీ లేదు.',
  'core.state.notReady': 'ప్లేయర్ ఇంకా సిద్ధంగా లేదు.',

  // A11y announcements
  'core.a11y.playing': '{title} ప్లే చేస్తుంది',
  'core.a11y.paused': 'పాజ్ చేసిన',
  'core.a11y.stopped': 'ఆపివేసిన',
  'core.a11y.seeking': '{time}కు వెతకడం',
  'core.a11y.trackChange': 'ఇప్పుడు {title} ప్లే చేస్తుంది',
  'core.a11y.error': 'ప్లేబ్యాక్ సమయంలో ఎర్రర్ సంభవించింది',
  'core.a11y.muted': 'మ్యూట్ చేసిన',
  'core.a11y.unmuted': 'ఆడియో ఆన్',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'ప్లేబ్యాక్ పాజ్ చేయబడింది - మరొక ట్యాబ్ ఇప్పుడు ప్లే చేస్తుంది.',
  'plugin.media-session.unsupported': 'OS మీడియా నియంత్రణలు ఈ బ్రౌజర్‌లో అందుబాటులో లేవు.',

  // కారణాలు: పరికరం మరియు స్క్రీన్
  'core.reason.video_codec_missing': 'ఈ పరికరం {codec} వీడియోను ప్లే చేయలేదు.',
  'core.reason.sound_codec_missing': 'ఈ పరికరం {codec} ఆడియోను ప్లే చేయలేదు.',
  'core.reason.container_unsupported': 'ఈ ప్లేయర్ {source} ఫైళ్లను తెరవదు.',
  'core.reason.video_profile_unsupported': 'ఈ పరికరం ఈ రకమైన {codec}ని ప్లే చేయదు.',
  'core.reason.video_chroma_unsupported': 'ఈ పరికరం {source} రంగు వివరాలను చూపదు.',
  'core.reason.video_bit_depth_unsupported': 'వీడియో {source}-బిట్. ఈ పరికరం {device}-బిట్ వరకు ప్లే చేస్తుంది.',
  'core.reason.video_hdr_format_unsupported': 'ఈ పరికరం HDR వెర్షన్ {source}ని ప్లే చేయదు.',
  'core.reason.video_size_unsupported': 'ఈ పరికరానికి చిత్రం చాలా పెద్దది.',
  'core.reason.video_frame_rate_unsupported': 'వీడియోలో సెకనుకు {source} ఫ్రేమ్‌లు ఉన్నాయి. ఈ పరికరం {device} వరకు ప్లే చేస్తుంది.',
  'core.reason.video_level_unsupported': 'ఈ పరికరానికి వీడియో చాలా భారంగా ఉంది.',
  'core.reason.video_bitrate_unsupported': 'వీడియోలో ఈ పరికరం చదవగలిగే దానికంటే ఎక్కువ డేటా ఉంది.',
  'core.reason.video_interlaced_unsupported': 'ఈ పరికరం ఇంటర్‌లేస్డ్ వీడియోను ప్లే చేయదు.',
  'core.reason.screen_no_hdr': 'ఈ స్క్రీన్ HDRను చూపదు.',
  'core.reason.screen_hdr_format_unsupported': 'ఈ స్క్రీన్ {source}ను చూపదు.',
  'core.reason.sound_version_unsupported': 'ఈ పరికరం ఈ {codec} ఆడియో వెర్షన్‌ను ప్లే చేయదు.',
  'core.reason.sound_channels_unsupported': 'ఆడియోలో {source} ఛానెళ్లు ఉన్నాయి. ఈ పరికరం {device} వరకు ప్లే చేస్తుంది.',
  'core.reason.sound_sample_rate_unsupported': 'ఈ పరికరం {source} Hz ఆడియోను ప్లే చేయదు.',
  'core.reason.sound_bit_depth_unsupported': 'ఈ పరికరం {source}-బిట్ ఆడియోను ప్లే చేయదు.',
  'core.reason.output_passthrough_unsupported': 'మీ స్పీకర్ లేదా రిసీవర్ {source} ఆడియోను అంగీకరించదు.',
  'core.reason.output_channels_unsupported': 'మీ ఆడియో అవుట్‌పుట్ {device} ఛానెళ్ల వరకు అంగీకరిస్తుంది.',
  'core.reason.output_sample_rate_unsupported': 'మీ ఆడియో అవుట్‌పుట్ {source} Hzని అంగీకరించదు.',
  'core.reason.video_property_unsupported': 'ఈ పరికరం ఈ వీడియోను ప్లే చేయదు ({property}).',
  'core.reason.screen_property_unsupported': 'ఈ స్క్రీన్ ఈ వీడియోను చూపించలేదు ({property}).',
  'core.reason.sound_property_unsupported': 'ఈ పరికరం ఈ ఆడియోను ప్లే చేయదు ({property}).',
  'core.reason.output_property_unsupported': 'మీ ఆడియో అవుట్‌పుట్ ఈ ఆడియోను అంగీకరించదు ({property}).',
  'core.reason.container_codec_pair_unsupported': 'ఈ ప్లేయర్ ఈ రకమైన ఫైల్‌లో {codec}ను ప్లే చేయదు.',
  'core.reason.video_combination_unsupported': 'ఈ పరిమాణం, ఈ ఫ్రేమ్ రేటు కలిపి ఈ పరికరానికి చాలా ఎక్కువ.',
  'core.reason.sound_combination_unsupported': 'ఈ పరికరం ఈ ఆడియోను ఈ రూపంలో ప్లే చేయదు.',

  // కారణాలు: ఈ పరికరంలో కొలవబడింది
  'core.reason.measured_decode_error': 'ఈ వెర్షన్ ఈ పరికరంలో ఆగిపోయింది.',
  'core.reason.measured_black_picture': 'ఈ వెర్షన్ ఈ పరికరంలో చిత్రాన్ని చూపలేదు.',
  'core.reason.measured_no_sound': 'ఈ వెర్షన్ ఈ పరికరంలో ఆడియో ఇవ్వలేదు.',

  // కారణాలు: ఇప్పుడు
  'core.reason.device_hot': 'ఈ నాణ్యతకు పరికరం చాలా వేడిగా ఉంది.',
  'core.reason.device_busy': 'ఈ నాణ్యతకు పరికరం చాలా బిజీగా ఉంది.',
  'core.reason.power_saving': 'పవర్ సేవింగ్ ఆన్‌లో ఉంది.',
  'core.reason.low_memory': 'పరికరంలో మెమరీ తక్కువగా ఉంది.',
  'core.reason.decoders_in_use': 'మరో యాప్ వీడియోను ప్లే చేస్తోంది.',
  'core.reason.screen_hdcp_missing': 'కేబుల్ లేదా స్క్రీన్ రక్షిత వీడియోను అనుమతించవు.',
  'core.reason.turned_off_by_user': 'సెట్టింగ్‌లలో ఇది ఆఫ్‌లో ఉంది.',
  'core.reason.output_in_use': 'మరో యాప్ ఆడియో అవుట్‌పుట్‌ను ఉపయోగిస్తోంది.',
  'core.reason.line_too_slow': 'ఈ వెర్షన్‌కు మీ కనెక్షన్ చాలా నెమ్మదిగా ఉంది.',

  // కారణాలు: ఇప్పటికే పనిచేసేది
  'core.reason.system_says_smooth': 'బాగా ప్లే అవుతుంది.',
  'core.reason.system_says_yes': 'తెరవవచ్చు.',
  'core.reason.system_says_rough': 'ప్లే అవుతుంది, కానీ తడబడవచ్చు.',
  'core.reason.no_decoder_chip': 'వీడియో చిప్ లేకుండా ప్లే అవుతుంది, కాబట్టి తడబడవచ్చు.',
  'core.reason.measured_smooth': 'ఇంతకు ముందు ఈ పరికరంలో బాగా ప్లే అయింది.',
  'core.reason.measured_dropped_frames': 'ఇంతకు ముందు ఈ పరికరంలో తడబడింది.',
  'core.reason.screen_shows_range': 'స్క్రీన్ ఉన్నట్లుగానే చూపుతుంది.',
  'core.reason.screen_shows_base_range': 'అదనపు డేటా లేకుండా స్క్రీన్ ఈ HDR వీడియోను చూపుతుంది.',
  'core.reason.screen_range_mapped': 'HDR సాధారణ రంగుగా చూపబడుతుంది.',
  'core.reason.output_plays': 'ఆడియో ప్లే అవుతోంది.',
  'core.reason.output_passthrough': 'ఆడియో మారకుండా మీ రిసీవర్‌కు వెళ్తుంది.',
  'core.reason.output_bit_perfect': 'ఆడియో అసలు మార్చబడలేదు.',
  'core.reason.output_resampled': 'ఆడియో వేరే నమూనా రేటుకు మార్చబడుతుంది.',
  'core.reason.output_downmixed': 'సరౌండ్ తక్కువ ఛానెళ్లతో ప్లే అవుతుంది.',
  'core.reason.line_fits': 'మీ కనెక్షన్ తగినంత వేగంగా ఉంది.',

  // కారణాలు: తెలియదు
  'core.reason.system_no_answer': 'పరికరం స్పందించలేదు. ప్రయత్నిస్తున్నాం.',
  'core.reason.system_unreliable': 'పరికరం ఇచ్చిన సమాధానం నమ్మదగినది కాదు. ప్రయత్నిస్తున్నాం.',
  'core.reason.source_value_missing': 'ఈ ఫైల్ గురించి ఒక సమాచారం లేదు. ప్రయత్నిస్తున్నాం.',
  'core.reason.line_not_measured': 'కనెక్షన్ ఇంకా కొలవబడలేదు.',

  // కారణాలు: సర్వర్ మరియు ఫైల్
  'core.reason.network_unreachable': 'సర్వర్‌ను చేరలేము.',
  'core.reason.source_missing': 'ఈ ఫైల్ ఇప్పుడు సర్వర్‌లో లేదు.',
  'core.reason.source_corrupt': 'ఈ ఫైల్ పాడైంది.',
  'core.reason.source_protected': 'ఈ ఫైల్ కాపీ చేయకుండా రక్షించబడింది.',
  'core.reason.access_denied': 'దీనికి మీకు ప్రాప్యత లేదు.',
  'core.reason.server_error': 'సర్వర్‌లో సమస్య ఉంది.',
  'core.reason.server_busy': 'సర్వర్ ఇతర వీక్షకులతో బిజీగా ఉంది.',
  'core.reason.server_cannot_make': 'ఈ సర్వర్ మరో వెర్షన్‌ను తయారు చేయలేదు.',
  'core.reason.offer_stale': 'ఫైల్ మారింది.',
  'core.reason.stopped_by_user': 'ఆపివేయబడింది.',
  'core.reason.engine_failed': 'ప్లేయర్ ప్రారంభం కావడం లేదు.',
  'core.reason.unexplained_error': 'దీన్ని ఇక్కడ ప్లే చేయలేరు.',
  'core.reason.nothing_left': 'దీని ఏ వెర్షన్ కూడా ఇక్కడ ప్లే అవ్వదు: {reason}.',
};

export default teTranslations;
