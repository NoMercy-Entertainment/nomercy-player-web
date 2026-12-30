// -----------------------------------------------------------------------------
//  Copyright (c) NoMercy Entertainment
//
//  Licensed under the Apache License, Version 2.0. See LICENSE for details.
//
//  SPDX-License-Identifier: Apache-2.0
// -----------------------------------------------------------------------------

/**
 * Polish core translations bundle. Mirrors every key in `en.ts`.
 *
 * Consumers load this alongside the English bundle:
 *
 * @example
 * setup({
 *   language: 'pl',
 *   translations: {
 *     ...defaultTranslations,
 *     pl: plTranslations,
 *   },
 * });
 */
export const plTranslations: Record<string, string> = {
  // Network
  'core.network.offline': 'Brak połączenia internetowego.',
  'core.network.timeout': 'Serwer zbyt długo nie odpowiada.',
  'core.network.serverError': 'Serwer ma problemy. Spróbuj ponownie za moment.',
  'core.network.notFound': 'Nie znaleziono tej zawartości.',
  'core.network.rateLimited': 'Zbyt wiele żądań. Proszę zwolnij.',

  // Auth
  'core.auth.unauthenticated': 'Zaloguj się ponownie.',
  'core.auth.forbidden': 'Twoje konto nie ma dostępu do tej zawartości.',
  'core.auth.refreshFailed': 'Nie można odświeżyć sesji. Zaloguj się ponownie.',

  // Browser policy
  'core.policy.autoplayBlocked': 'Dotknij lub kliknij gdziekolwiek, aby rozpocząć odtwarzanie.',
  'core.policy.userGestureRequired': 'Dotknij, aby włączyć dźwięk.',
  'core.policy.pipDenied': 'Obraz w obrazie nie jest dozwolony w tym kontekście.',
  'core.policy.fullscreenDenied': 'Pełny ekran nie jest dozwolony w tym kontekście.',
  'core.policy.wakeLockDenied': 'Ekran może zgasnąć podczas odtwarzania.',

  // Media
  'core.media.unsupported': 'To urządzenie nie obsługuje tego formatu.',

  'core.player.problem': 'Odtwarzacz ma problem.',
  'core.subtitles.unavailable': 'Napisy są niedostępne.',
  'core.cast.stopped': 'Przesyłanie zostało przerwane.',
  'core.cast.unavailable': 'Przesyłanie na inne urządzenie jest niedostępne.',
  'core.cast.requestFailed': 'Urządzenie odbierające nie może wykonać tego żądania.',
  'core.lyrics.unavailable': 'Tekst piosenki jest niedostępny.',
  'core.policy.outputPickUnavailable': 'Na tym urządzeniu nie można zmienić wyjścia dźwięku.',
  'core.policy.audioOutputBlocked': 'Zmiana wyjścia dźwięku została zablokowana.',
  'core.policy.audioOutputPermissionDenied': 'Odmówiono dostępu do tego wyjścia dźwięku.',
  'core.policy.audioOutputGone': 'To wyjście dźwięku nie jest już dostępne.',
  'core.policy.audioOutputFailed': 'Nie udało się zmienić wyjścia dźwięku.',
  'core.policy.audioOutputTimeout': 'Wyjście dźwięku nie odpowiedziało na czas.',
  'core.media.video': 'To urządzenie nie odtwarza tego wideo.',
  'core.media.screen': 'Ten ekran nie może pokazać tego wideo.',
  'core.media.sound': 'To urządzenie nie odtwarza tego dźwięku.',
  'core.media.output': 'Twoje wyjście dźwięku nie przyjmuje tego dźwięku.',
  'core.media.decodeFailed': 'Odtwarzanie nie powiodło się — przełączanie na następne dostępne źródło.',
  'core.media.allDecodeFailed': 'Nie można tego tutaj odtworzyć.',

  // DRM
  'core.drm.outputProtection': 'Twój wyświetlacz nie spełnia wymagań ochrony dla tej zawartości.',
  'core.drm.licenseFailed': 'Nie można uzyskać licencji na tę zawartość.',
  'core.drm.keySystemUnsupported': 'To urządzenie nie odtwarza chronionych plików.',

  // State / dev
  'core.state.queueEmpty': 'W kolejce nie ma nic.',
  'core.state.notReady': 'Odtwarzacz nie jest jeszcze gotowy.',

  // A11y announcements
  'core.a11y.playing': 'Odtwarzanie {title}',
  'core.a11y.paused': 'Wstrzymane',
  'core.a11y.stopped': 'Zatrzymane',
  'core.a11y.seeking': 'Wyszukiwanie do {time}',
  'core.a11y.trackChange': 'Teraz odtwarzam {title}',
  'core.a11y.error': 'Błąd podczas odtwarzania',
  'core.a11y.muted': 'Wyciszony',
  'core.a11y.unmuted': 'Dźwięk włączony',

  // Kit plugin lifecycle
  'plugin.tab-leader.lost': 'Odtwarzanie wstrzymane — inna karta jest teraz odtwarzana.',
  'plugin.media-session.unsupported': 'Kontrolki mediów systemu operacyjnego nie są dostępne w tej przeglądarce.',

  // Powody: urządzenie i ekran
  'core.reason.video_codec_missing': 'To urządzenie nie odtworzy wideo {codec}.',
  'core.reason.sound_codec_missing': 'To urządzenie nie odtworzy dźwięku {codec}.',
  'core.reason.container_unsupported': 'Ten odtwarzacz nie otwiera plików {source}.',
  'core.reason.video_profile_unsupported': 'To urządzenie nie odtwarza tego rodzaju {codec}.',
  'core.reason.video_chroma_unsupported': 'To urządzenie nie pokazuje szczegółów kolorów {source}.',
  'core.reason.video_bit_depth_unsupported': 'Wideo ma {source} bitów. To urządzenie odtwarza do {device} bitów.',
  'core.reason.video_hdr_format_unsupported': 'To urządzenie nie odtwarza wersji HDR {source}.',
  'core.reason.video_size_unsupported': 'Obraz jest za duży dla tego urządzenia.',
  'core.reason.video_frame_rate_unsupported': 'Wideo ma {source} klatek na sekundę. To urządzenie odtwarza do {device}.',
  'core.reason.video_level_unsupported': 'Wideo jest za wymagające dla tego urządzenia.',
  'core.reason.video_bitrate_unsupported': 'Wideo zawiera więcej danych, niż to urządzenie może odczytać.',
  'core.reason.video_interlaced_unsupported': 'To urządzenie nie odtwarza wideo z przeplotem.',
  'core.reason.screen_no_hdr': 'Ten ekran nie pokazuje HDR.',
  'core.reason.screen_hdr_format_unsupported': 'Ten ekran nie pokazuje {source}.',
  'core.reason.sound_version_unsupported': 'To urządzenie nie odtwarza tej wersji dźwięku {codec}.',
  'core.reason.sound_channels_unsupported': 'Dźwięk ma {source} kanałów. To urządzenie odtwarza do {device}.',
  'core.reason.sound_sample_rate_unsupported': 'To urządzenie nie odtwarza dźwięku o {source} Hz.',
  'core.reason.sound_bit_depth_unsupported': 'To urządzenie nie odtwarza dźwięku {source}-bitowego.',
  'core.reason.output_passthrough_unsupported': 'Twój głośnik lub amplituner nie przyjmuje dźwięku {source}.',
  'core.reason.output_channels_unsupported': 'Twoje wyjście dźwięku przyjmuje do {device} kanałów.',
  'core.reason.output_sample_rate_unsupported': 'Twoje wyjście dźwięku nie przyjmuje {source} Hz.',
  'core.reason.video_property_unsupported': 'To urządzenie nie odtwarza tego wideo ({property}).',
  'core.reason.screen_property_unsupported': 'Ten ekran nie może pokazać tego wideo ({property}).',
  'core.reason.sound_property_unsupported': 'To urządzenie nie odtwarza tego dźwięku ({property}).',
  'core.reason.output_property_unsupported': 'Twoje wyjście dźwięku nie przyjmuje tego dźwięku ({property}).',
  'core.reason.container_codec_pair_unsupported': 'Ten odtwarzacz nie odtwarza {codec} w tym rodzaju pliku.',
  'core.reason.video_combination_unsupported': 'Ten rozmiar i ta liczba klatek razem to za dużo dla tego urządzenia.',
  'core.reason.sound_combination_unsupported': 'To urządzenie nie odtwarza tego dźwięku w tej postaci.',

  // Powody: zmierzone na tym urządzeniu
  'core.reason.measured_decode_error': 'Ta wersja zatrzymała się na tym urządzeniu.',
  'core.reason.measured_black_picture': 'Ta wersja nie pokazała obrazu na tym urządzeniu.',
  'core.reason.measured_no_sound': 'Ta wersja nie dała dźwięku na tym urządzeniu.',

  // Powody: teraz
  'core.reason.device_hot': 'Urządzenie jest za gorące na tę jakość.',
  'core.reason.device_busy': 'Urządzenie jest za zajęte na tę jakość.',
  'core.reason.power_saving': 'Oszczędzanie energii jest włączone.',
  'core.reason.low_memory': 'Urządzeniu brakuje pamięci.',
  'core.reason.decoders_in_use': 'Inna aplikacja odtwarza wideo.',
  'core.reason.screen_hdcp_missing': 'Kabel lub ekran nie przepuszcza chronionego wideo.',
  'core.reason.turned_off_by_user': 'Ta opcja jest wyłączona w ustawieniach.',
  'core.reason.output_in_use': 'Inna aplikacja używa wyjścia dźwięku.',
  'core.reason.line_too_slow': 'Twoje połączenie jest za wolne dla tej wersji.',

  // Powody: co już działa
  'core.reason.system_says_smooth': 'Odtwarza się dobrze.',
  'core.reason.system_says_yes': 'Można go otworzyć.',
  'core.reason.system_says_rough': 'Odtwarza się, ale może przycinać.',
  'core.reason.no_decoder_chip': 'Odtwarza się bez układu wideo, więc może przycinać.',
  'core.reason.measured_smooth': 'Wcześniej odtwarzało się dobrze na tym urządzeniu.',
  'core.reason.measured_dropped_frames': 'Wcześniej przycinało na tym urządzeniu.',
  'core.reason.screen_shows_range': 'Ekran pokazuje to tak, jak jest.',
  'core.reason.screen_shows_base_range': 'Ekran pokazuje to wideo HDR bez dodatkowych danych.',
  'core.reason.screen_range_mapped': 'HDR jest pokazywany jako zwykły kolor.',
  'core.reason.output_plays': 'Dźwięk gra.',
  'core.reason.output_passthrough': 'Dźwięk idzie do amplitunera bez zmian.',
  'core.reason.output_bit_perfect': 'Dźwięk w ogóle nie jest zmieniany.',
  'core.reason.output_resampled': 'Dźwięk jest zmieniany na inną częstotliwość próbkowania.',
  'core.reason.output_downmixed': 'Dźwięk surround jest odtwarzany mniejszą liczbą kanałów.',
  'core.reason.line_fits': 'Twoje połączenie jest dość szybkie.',

  // Powody: nieznane
  'core.reason.system_no_answer': 'Urządzenie nie odpowiedziało. Próbujemy.',
  'core.reason.system_unreliable': 'Odpowiedź urządzenia nie jest wiarygodna. Próbujemy.',
  'core.reason.source_value_missing': 'Brakuje informacji o tym pliku. Próbujemy.',
  'core.reason.line_not_measured': 'Połączenie nie zostało jeszcze zmierzone.',

  // Powody: serwer i plik
  'core.reason.network_unreachable': 'Nie można połączyć się z serwerem.',
  'core.reason.source_missing': 'Tego pliku nie ma teraz na serwerze.',
  'core.reason.source_corrupt': 'Ten plik jest uszkodzony.',
  'core.reason.source_protected': 'Ten plik jest zabezpieczony przed kopiowaniem.',
  'core.reason.access_denied': 'Nie masz dostępu do tego.',
  'core.reason.server_error': 'Serwer ma problem.',
  'core.reason.server_busy': 'Serwer jest zajęty z innymi widzami.',
  'core.reason.server_cannot_make': 'Ten serwer nie może przygotować innej wersji.',
  'core.reason.offer_stale': 'Plik się zmienił.',
  'core.reason.stopped_by_user': 'Zatrzymano.',
  'core.reason.engine_failed': 'Nie można uruchomić odtwarzacza.',
  'core.reason.unexplained_error': 'Nie można tego tutaj odtworzyć.',
  'core.reason.nothing_left': 'Żadna wersja tego tutaj nie zagra: {reason}.',
};

export default plTranslations;
