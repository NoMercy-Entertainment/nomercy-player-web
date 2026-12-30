// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * French core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'fr',
 *   translations: {
 *     ...defaultTranslations,
 *     fr: frTranslations,
 *   },
 * });
 */
export const frTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Pas de connexion Internet.',
  'core.network.timeout': 'Le serveur met trop de temps à répondre.',
  'core.network.serverError': 'Le serveur a des problèmes. Réessayez dans un instant.',
  'core.network.notFound': 'Ce contenu n\'a pas pu être trouvé.',
  'core.network.rateLimited': 'Trop de demandes. Veuillez ralentir.',

  // Auth
  'core.auth.unauthenticated': 'Veuillez vous reconnecter.',
  'core.auth.forbidden': 'Votre compte n\'a pas accès à ce contenu.',
  'core.auth.refreshFailed': 'Impossible d\'actualiser votre session. Connectez-vous à nouveau.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Appuyez ou cliquez n\'importe où pour commencer la lecture.',
  'core.policy.userGestureRequired': 'Appuyez pour activer le son.',
  'core.policy.pipDenied': 'L\'image dans l\'image n\'est pas autorisée dans ce contexte.',
  'core.policy.fullscreenDenied': 'Le plein écran n\'est pas autorisé dans ce contexte.',
  'core.policy.wakeLockDenied': 'L\'écran peut s\'assombrir pendant la lecture.',

  // Media
  'core.media.unsupported': 'Cet appareil ne peut pas lire ce format.',

  'core.player.problem': 'Le lecteur a un problème.',
  'core.subtitles.unavailable': 'Les sous-titres ne sont pas disponibles.',
  'core.cast.stopped': 'La diffusion s\'est arrêtée.',
  'core.cast.unavailable': 'La diffusion vers un autre appareil est indisponible.',
  'core.cast.requestFailed': 'L\'appareil de réception ne peut pas traiter cette demande.',
  'core.lyrics.unavailable': 'Les paroles ne sont pas disponibles.',
  'core.policy.outputPickUnavailable': 'La sortie audio ne peut pas être changée sur cet appareil.',
  'core.policy.audioOutputBlocked': 'Le changement de sortie audio a été bloqué.',
  'core.policy.audioOutputPermissionDenied': 'L’accès à cette sortie audio a été refusé.',
  'core.policy.audioOutputGone': 'Cette sortie audio n’est plus disponible.',
  'core.policy.audioOutputFailed': 'Impossible de changer de sortie audio.',
  'core.policy.audioOutputTimeout': 'La sortie audio n’a pas répondu à temps.',
  'core.media.video': 'Cet appareil ne lit pas cette vidéo.',
  'core.media.screen': 'Cet écran ne peut pas afficher cette vidéo.',
  'core.media.sound': 'Cet appareil ne lit pas ce son.',
  'core.media.output': 'Votre sortie son n\'accepte pas ce son.',
  'core.media.decodeFailed': 'Échec de la lecture — passage à la source suivante disponible.',
  'core.media.allDecodeFailed': 'La lecture est impossible ici.',

  // DRM
  'core.drm.outputProtection': 'Votre écran ne répond pas aux exigences de protection pour ce contenu.',
  'core.drm.licenseFailed': 'Impossible d\'obtenir une licence pour ce contenu.',
  'core.drm.keySystemUnsupported': 'Cet appareil ne peut pas lire les fichiers protégés.',

  // State / dev
  'core.state.queueEmpty': 'Il n\'y a rien dans la queue.',
  'core.state.notReady': 'Le lecteur n\'est pas encore prêt.',

  // A11y announcements
  'core.a11y.playing': 'Lecture en cours de {title}',
  'core.a11y.paused': 'En pause',
  'core.a11y.stopped': 'Arrêté',
  'core.a11y.seeking': 'Recherche à {time}',
  'core.a11y.trackChange': 'Lecture en cours de {title}',
  'core.a11y.error': 'Une erreur s\'est produite pendant la lecture',
  'core.a11y.muted': 'Coupé',
  'core.a11y.unmuted': 'Son activé',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Lecture suspendue — un autre onglet est maintenant en lecture.',
  'plugin.media-session.unsupported': 'Les contrôles média du système d\'exploitation ne sont pas disponibles dans ce navigateur.',

  // Raisons : appareil et écran
  'core.reason.video_codec_missing': 'Cet appareil ne peut pas lire la vidéo {codec}.',
  'core.reason.sound_codec_missing': 'Cet appareil ne peut pas lire le son {codec}.',
  'core.reason.container_unsupported': 'Ce lecteur n\'ouvre pas les fichiers {source}.',
  'core.reason.video_profile_unsupported': 'Cet appareil ne lit pas ce type de {codec}.',
  'core.reason.video_chroma_unsupported': 'Cet appareil n\'affiche pas le détail de couleur {source}.',
  'core.reason.video_bit_depth_unsupported': 'La vidéo est en {source} bits. Cet appareil lit jusqu\'à {device} bits.',
  'core.reason.video_hdr_format_unsupported': 'Cet appareil ne lit pas la version HDR {source}.',
  'core.reason.video_size_unsupported': 'L\'image est trop grande pour cet appareil.',
  'core.reason.video_frame_rate_unsupported': 'La vidéo a {source} images par seconde. Cet appareil lit jusqu\'à {device}.',
  'core.reason.video_level_unsupported': 'La vidéo est trop exigeante pour cet appareil.',
  'core.reason.video_bitrate_unsupported': 'La vidéo contient plus de données que cet appareil ne peut lire.',
  'core.reason.video_interlaced_unsupported': 'Cet appareil ne lit pas la vidéo entrelacée.',
  'core.reason.screen_no_hdr': 'Cet écran n\'affiche pas le HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Cet écran n\'affiche pas {source}.',
  'core.reason.sound_version_unsupported': 'Cet appareil ne lit pas cette version du son {codec}.',
  'core.reason.sound_channels_unsupported': 'Le son a {source} canaux. Cet appareil lit jusqu\'à {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Cet appareil ne lit pas le son à {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Cet appareil ne lit pas le son en {source} bits.',
  'core.reason.output_passthrough_unsupported': 'Votre enceinte ou ampli n\'accepte pas le son {source}.',
  'core.reason.output_channels_unsupported': 'Votre sortie son accepte jusqu\'à {device} canaux.',
  'core.reason.output_sample_rate_unsupported': 'Votre sortie son n\'accepte pas {source} Hz.',
  'core.reason.video_property_unsupported': 'Cet appareil ne lit pas cette vidéo ({property}).',
  'core.reason.screen_property_unsupported': 'Cet écran ne peut pas afficher cette vidéo ({property}).',
  'core.reason.sound_property_unsupported': 'Cet appareil ne lit pas ce son ({property}).',
  'core.reason.output_property_unsupported': 'Votre sortie son n\'accepte pas ce son ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Ce lecteur ne lit pas {codec} dans ce type de fichier.',
  'core.reason.video_combination_unsupported': 'Cette taille et cette cadence d\'images ensemble sont trop pour cet appareil.',
  'core.reason.sound_combination_unsupported': 'Cet appareil ne lit pas ce son sous cette forme.',

  // Raisons : mesuré sur cet appareil
  'core.reason.measured_decode_error': 'Cette version s\'est arrêtée sur cet appareil.',
  'core.reason.measured_black_picture': 'Cette version n\'a affiché aucune image sur cet appareil.',
  'core.reason.measured_no_sound': 'Cette version n\'a donné aucun son sur cet appareil.',

  // Raisons : en ce moment
  'core.reason.device_hot': 'L\'appareil est trop chaud pour cette qualité.',
  'core.reason.device_busy': 'L\'appareil est trop occupé pour cette qualité.',
  'core.reason.power_saving': 'L\'économie d\'énergie est activée.',
  'core.reason.low_memory': 'L\'appareil manque de mémoire.',
  'core.reason.decoders_in_use': 'Une autre application lit une vidéo.',
  'core.reason.screen_hdcp_missing': 'Le câble ou l\'écran n\'autorise pas la vidéo protégée.',
  'core.reason.turned_off_by_user': 'Cette option est désactivée dans les réglages.',
  'core.reason.output_in_use': 'Une autre application emploie la sortie son.',
  'core.reason.line_too_slow': 'Votre connexion est trop lente pour cette version.',

  // Raisons : ce qui peut marcher
  'core.reason.system_says_smooth': 'Se lit bien.',
  'core.reason.system_says_yes': 'Peut s\'ouvrir.',
  'core.reason.system_says_rough': 'Se lit, mais peut saccader.',
  'core.reason.no_decoder_chip': 'Se lit sans puce vidéo, donc peut saccader.',
  'core.reason.measured_smooth': 'Se lisait bien sur cet appareil avant.',
  'core.reason.measured_dropped_frames': 'Saccadait sur cet appareil avant.',
  'core.reason.screen_shows_range': 'L\'écran l\'affiche tel qu\'il est.',
  'core.reason.screen_shows_base_range': 'L\'écran affiche cette vidéo HDR sans les données supplémentaires.',
  'core.reason.screen_range_mapped': 'Le HDR est affiché comme une couleur normale.',
  'core.reason.output_plays': 'Le son se lit.',
  'core.reason.output_passthrough': 'Le son part vers votre ampli sans être modifié.',
  'core.reason.output_bit_perfect': 'Le son n\'est pas modifié du tout.',
  'core.reason.output_resampled': 'Le son est converti à une autre fréquence d\'échantillonnage.',
  'core.reason.output_downmixed': 'Le surround se lit avec moins de canaux.',
  'core.reason.line_fits': 'Votre connexion est assez rapide.',

  // Raisons : inconnu
  'core.reason.system_no_answer': 'L\'appareil n\'a pas répondu. Nous réessayons.',
  'core.reason.system_unreliable': 'La réponse de l\'appareil n\'est pas fiable. Nous réessayons.',
  'core.reason.source_value_missing': 'Une information sur ce fichier manque. Nous réessayons.',
  'core.reason.line_not_measured': 'La connexion n\'a pas encore été mesurée.',

  // Raisons : serveur et fichier
  'core.reason.network_unreachable': 'Le serveur est injoignable.',
  'core.reason.source_missing': 'Ce fichier n\'est plus sur le serveur.',
  'core.reason.source_corrupt': 'Ce fichier est endommagé.',
  'core.reason.source_protected': 'Ce fichier est protégé contre la copie.',
  'core.reason.access_denied': 'Vous n\'avez pas accès à cela.',
  'core.reason.server_error': 'Le serveur a un problème.',
  'core.reason.server_busy': 'Le serveur est occupé avec d\'autres spectateurs.',
  'core.reason.server_cannot_make': 'Ce serveur ne peut pas créer une autre version.',
  'core.reason.offer_stale': 'Le fichier a changé.',
  'core.reason.stopped_by_user': 'Arrêté.',
  'core.reason.engine_failed': 'Le lecteur ne démarre pas.',
  'core.reason.unexplained_error': 'La lecture est impossible ici.',
  'core.reason.nothing_left': 'Aucune version de cela ne se lit ici : {reason}.',
};

export default frTranslations;
