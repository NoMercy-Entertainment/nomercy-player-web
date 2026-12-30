// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Greek core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'el',
 *   translations: {
 *     ...defaultTranslations,
 *     el: elTranslations,
 *   },
 * });
 */
export const elTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Χωρίς σύνδεση διαδικτύου.',
  'core.network.timeout': 'Ο διακομιστής αργεί πολύ να απαντήσει.',
  'core.network.serverError': 'Ο διακομιστής αντιμετωπίζει προβλήματα. Δοκιμάστε ξανά σε λίγο.',
  'core.network.notFound': 'Δεν ήταν δυνατή η εύρεση αυτού του περιεχομένου.',
  'core.network.rateLimited': 'Πολλά αιτήματα. Παρακαλώ επιβραδύνετε.',

  // Auth
  'core.auth.unauthenticated': 'Συνδεθείτε ξανά.',
  'core.auth.forbidden': 'Ο λογαριασμός σας δεν έχει πρόσβαση σε αυτό το περιεχόμενο.',
  'core.auth.refreshFailed': 'Δεν ήταν δυνατή η ανανέωση της συνεδρίας σας. Συνδεθείτε ξανά.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Αγγίξτε ή κάντε κλικ οπουδήποτε για να ξεκινήσετε την αναπαραγωγή.',
  'core.policy.userGestureRequired': 'Αγγίξτε για ενεργοποίηση ήχου.',
  'core.policy.pipDenied': 'Το picture-in-picture δεν επιτρέπεται σε αυτό το πλαίσιο.',
  'core.policy.fullscreenDenied': 'Ο πλήρης οθόνη δεν επιτρέπεται σε αυτό το πλαίσιο.',
  'core.policy.wakeLockDenied': 'Η οθόνη μπορεί να σκοτεινιάσει κατά την αναπαραγωγή.',

  // Media
  'core.media.unsupported': 'Αυτή η συσκευή δεν υποστηρίζει αυτή τη μορφή.',

  'core.player.problem': 'Υπάρχει πρόβλημα με το πρόγραμμα αναπαραγωγής.',
  'core.subtitles.unavailable': 'Οι υπότιτλοι δεν είναι διαθέσιμοι.',
  'core.cast.stopped': 'Η μετάδοση σταμάτησε.',
  'core.cast.unavailable': 'Η μετάδοση σε άλλη συσκευή δεν είναι διαθέσιμη.',
  'core.cast.requestFailed': 'Η συσκευή μετάδοσης δεν μπορεί να ολοκληρώσει αυτό το αίτημα.',
  'core.lyrics.unavailable': 'Οι στίχοι δεν είναι διαθέσιμοι.',
  'core.policy.outputPickUnavailable': 'Η έξοδος ήχου δεν μπορεί να αλλάξει σε αυτή τη συσκευή.',
  'core.policy.audioOutputBlocked': 'Η αλλαγή εξόδου ήχου αποκλείστηκε.',
  'core.policy.audioOutputPermissionDenied': 'Δεν δόθηκε άδεια χρήσης αυτής της εξόδου ήχου.',
  'core.policy.audioOutputGone': 'Αυτή η έξοδος ήχου δεν είναι πλέον διαθέσιμη.',
  'core.policy.audioOutputFailed': 'Δεν ήταν δυνατή η αλλαγή εξόδου ήχου.',
  'core.policy.audioOutputTimeout': 'Η έξοδος ήχου δεν αποκρίθηκε εγκαίρως.',
  'core.media.video': 'Αυτή η συσκευή δεν αναπαράγει αυτό το βίντεο.',
  'core.media.screen': 'Αυτή η οθόνη δεν μπορεί να εμφανίσει αυτό το βίντεο.',
  'core.media.sound': 'Αυτή η συσκευή δεν αναπαράγει αυτόν τον ήχο.',
  'core.media.output': 'Η έξοδος ήχου σας δεν δέχεται αυτόν τον ήχο.',
  'core.media.decodeFailed': 'Αποτυχία αναπαραγωγής — εναλλαγή στην επόμενη διαθέσιμη πηγή.',
  'core.media.allDecodeFailed': 'Αυτό δεν μπορεί να αναπαραχθεί εδώ.',

  // DRM
  'core.drm.outputProtection': 'Η οθόνη σας δεν πληροί τις απαιτήσεις προστασίας για αυτό το περιεχόμενο.',
  'core.drm.licenseFailed': 'Δεν ήταν δυνατή η λήψη άδειας για αυτό το περιεχόμενο.',
  'core.drm.keySystemUnsupported': 'Αυτή η συσκευή δεν αναπαράγει προστατευμένα αρχεία.',

  // State / dev
  'core.state.queueEmpty': 'Δεν υπάρχει τίποτα στην ουρά.',
  'core.state.notReady': 'Ο αναπαραγωγός δεν είναι ακόμη έτοιμος.',

  // A11y announcements
  'core.a11y.playing': 'Αναπαραγωγή {title}',
  'core.a11y.paused': 'Σε παύση',
  'core.a11y.stopped': 'Διακοπή',
  'core.a11y.seeking': 'Αναζήτηση σε {time}',
  'core.a11y.trackChange': 'Τώρα αναπαράγεται {title}',
  'core.a11y.error': 'Σφάλμα κατά την αναπαραγωγή',
  'core.a11y.muted': 'Σίγαση',
  'core.a11y.unmuted': 'Ενεργοποίηση ήχου',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Η αναπαραγωγή σταμάτησε — μια άλλη καρτέλα αναπαράγεται τώρα.',
  'plugin.media-session.unsupported': 'Τα στοιχεία ελέγχου μέσων του λειτουργικού συστήματος δεν είναι διαθέσιμα σε αυτό το πρόγραμμα περιήγησης.',

  // Αιτίες: συσκευή και οθόνη
  'core.reason.video_codec_missing': 'Αυτή η συσκευή δεν μπορεί να αναπαράγει βίντεο {codec}.',
  'core.reason.sound_codec_missing': 'Αυτή η συσκευή δεν μπορεί να αναπαράγει ήχο {codec}.',
  'core.reason.container_unsupported': 'Αυτό το πρόγραμμα αναπαραγωγής δεν ανοίγει αρχεία {source}.',
  'core.reason.video_profile_unsupported': 'Αυτή η συσκευή δεν αναπαράγει αυτό το είδος {codec}.',
  'core.reason.video_chroma_unsupported': 'Αυτή η συσκευή δεν εμφανίζει τις λεπτομέρειες χρώματος {source}.',
  'core.reason.video_bit_depth_unsupported': 'Το βίντεο είναι {source}-bit. Αυτή η συσκευή αναπαράγει έως {device}-bit.',
  'core.reason.video_hdr_format_unsupported': 'Αυτή η συσκευή δεν αναπαράγει την έκδοση HDR {source}.',
  'core.reason.video_size_unsupported': 'Η εικόνα είναι πολύ μεγάλη για αυτή τη συσκευή.',
  'core.reason.video_frame_rate_unsupported': 'Το βίντεο έχει {source} καρέ το δευτερόλεπτο. Αυτή η συσκευή αναπαράγει έως {device}.',
  'core.reason.video_level_unsupported': 'Το βίντεο είναι πολύ απαιτητικό για αυτή τη συσκευή.',
  'core.reason.video_bitrate_unsupported': 'Το βίντεο περιέχει περισσότερα δεδομένα απ\' όσα μπορεί να διαβάσει αυτή η συσκευή.',
  'core.reason.video_interlaced_unsupported': 'Αυτή η συσκευή δεν αναπαράγει βίντεο interlaced.',
  'core.reason.screen_no_hdr': 'Αυτή η οθόνη δεν εμφανίζει HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Αυτή η οθόνη δεν εμφανίζει {source}.',
  'core.reason.sound_version_unsupported': 'Αυτή η συσκευή δεν αναπαράγει αυτή την έκδοση ήχου {codec}.',
  'core.reason.sound_channels_unsupported': 'Ο ήχος έχει {source} κανάλια. Αυτή η συσκευή αναπαράγει έως {device}.',
  'core.reason.sound_sample_rate_unsupported': 'Αυτή η συσκευή δεν αναπαράγει ήχο των {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'Αυτή η συσκευή δεν αναπαράγει ήχο {source}-bit.',
  'core.reason.output_passthrough_unsupported': 'Το ηχείο ή ο δέκτης σας δεν δέχεται ήχο {source}.',
  'core.reason.output_channels_unsupported': 'Η έξοδος ήχου σας δέχεται έως {device} κανάλια.',
  'core.reason.output_sample_rate_unsupported': 'Η έξοδος ήχου σας δεν δέχεται {source} Hz.',
  'core.reason.video_property_unsupported': 'Αυτή η συσκευή δεν αναπαράγει αυτό το βίντεο ({property}).',
  'core.reason.screen_property_unsupported': 'Αυτή η οθόνη δεν μπορεί να εμφανίσει αυτό το βίντεο ({property}).',
  'core.reason.sound_property_unsupported': 'Αυτή η συσκευή δεν αναπαράγει αυτόν τον ήχο ({property}).',
  'core.reason.output_property_unsupported': 'Η έξοδος ήχου σας δεν δέχεται αυτόν τον ήχο ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Αυτό το πρόγραμμα αναπαραγωγής δεν αναπαράγει {codec} σε αυτό το είδος αρχείου.',
  'core.reason.video_combination_unsupported': 'Αυτό το μέγεθος και ο ρυθμός καρέ μαζί είναι πολλά για αυτή τη συσκευή.',
  'core.reason.sound_combination_unsupported': 'Αυτή η συσκευή δεν αναπαράγει αυτόν τον ήχο σε αυτή τη μορφή.',

  // Αιτίες: μετρήθηκε σε αυτή τη συσκευή
  'core.reason.measured_decode_error': 'Αυτή η έκδοση σταμάτησε σε αυτή τη συσκευή.',
  'core.reason.measured_black_picture': 'Αυτή η έκδοση δεν έδειξε εικόνα σε αυτή τη συσκευή.',
  'core.reason.measured_no_sound': 'Αυτή η έκδοση δεν έδωσε ήχο σε αυτή τη συσκευή.',

  // Αιτίες: τώρα
  'core.reason.device_hot': 'Η συσκευή είναι πολύ ζεστή για αυτή την ποιότητα.',
  'core.reason.device_busy': 'Η συσκευή είναι πολύ απασχολημένη για αυτή την ποιότητα.',
  'core.reason.power_saving': 'Η εξοικονόμηση ενέργειας είναι ενεργή.',
  'core.reason.low_memory': 'Η συσκευή έχει λίγη μνήμη.',
  'core.reason.decoders_in_use': 'Μια άλλη εφαρμογή αναπαράγει βίντεο.',
  'core.reason.screen_hdcp_missing': 'Το καλώδιο ή η οθόνη δεν επιτρέπουν προστατευμένο βίντεο.',
  'core.reason.turned_off_by_user': 'Αυτή η επιλογή είναι απενεργοποιημένη στις ρυθμίσεις.',
  'core.reason.output_in_use': 'Μια άλλη εφαρμογή χρησιμοποιεί την έξοδο ήχου.',
  'core.reason.line_too_slow': 'Η σύνδεσή σας είναι πολύ αργή για αυτή την έκδοση.',

  // Αιτίες: τι μπορεί να παιχτεί
  'core.reason.system_says_smooth': 'Παίζει καλά.',
  'core.reason.system_says_yes': 'Μπορεί να ανοίξει.',
  'core.reason.system_says_rough': 'Παίζει, αλλά μπορεί να κολλάει.',
  'core.reason.no_decoder_chip': 'Παίζει χωρίς τσιπ βίντεο, οπότε μπορεί να κολλάει.',
  'core.reason.measured_smooth': 'Έπαιζε καλά σε αυτή τη συσκευή και πριν.',
  'core.reason.measured_dropped_frames': 'Έκολλαγε σε αυτή τη συσκευή και πριν.',
  'core.reason.screen_shows_range': 'Η οθόνη το εμφανίζει όπως είναι.',
  'core.reason.screen_shows_base_range': 'Η οθόνη εμφανίζει αυτό το βίντεο HDR χωρίς τα επιπλέον δεδομένα.',
  'core.reason.screen_range_mapped': 'Το HDR εμφανίζεται ως κανονικό χρώμα.',
  'core.reason.output_plays': 'Ο ήχος παίζει.',
  'core.reason.output_passthrough': 'Ο ήχος πηγαίνει στον δέκτη σας αμετάβλητος.',
  'core.reason.output_bit_perfect': 'Ο ήχος δεν αλλάζει καθόλου.',
  'core.reason.output_resampled': 'Ο ήχος μετατρέπεται σε άλλη συχνότητα δειγματοληψίας.',
  'core.reason.output_downmixed': 'Το surround παίζει με λιγότερα κανάλια.',
  'core.reason.line_fits': 'Η σύνδεσή σας είναι αρκετά γρήγορη.',

  // Αιτίες: άγνωστο
  'core.reason.system_no_answer': 'Η συσκευή δεν απάντησε. Δοκιμάζουμε.',
  'core.reason.system_unreliable': 'Η απάντηση της συσκευής δεν είναι αξιόπιστη. Δοκιμάζουμε.',
  'core.reason.source_value_missing': 'Λείπει ένα στοιχείο για αυτό το αρχείο. Δοκιμάζουμε.',
  'core.reason.line_not_measured': 'Η σύνδεση δεν έχει μετρηθεί ακόμα.',

  // Αιτίες: διακομιστής και αρχείο
  'core.reason.network_unreachable': 'Ο διακομιστής δεν είναι προσβάσιμος.',
  'core.reason.source_missing': 'Αυτό το αρχείο δεν υπάρχει τώρα στον διακομιστή.',
  'core.reason.source_corrupt': 'Αυτό το αρχείο είναι κατεστραμμένο.',
  'core.reason.source_protected': 'Αυτό το αρχείο προστατεύεται από αντιγραφή.',
  'core.reason.access_denied': 'Δεν έχετε πρόσβαση σε αυτό.',
  'core.reason.server_error': 'Ο διακομιστής έχει πρόβλημα.',
  'core.reason.server_busy': 'Ο διακομιστής είναι απασχολημένος με άλλους θεατές.',
  'core.reason.server_cannot_make': 'Αυτός ο διακομιστής δεν μπορεί να φτιάξει άλλη έκδοση.',
  'core.reason.offer_stale': 'Το αρχείο άλλαξε.',
  'core.reason.stopped_by_user': 'Σταμάτησε.',
  'core.reason.engine_failed': 'Το πρόγραμμα αναπαραγωγής δεν μπορεί να ξεκινήσει.',
  'core.reason.unexplained_error': 'Αυτό δεν μπορεί να αναπαραχθεί εδώ.',
  'core.reason.nothing_left': 'Καμία έκδοση αυτού δεν παίζει εδώ: {reason}.',
};

export default elTranslations;
