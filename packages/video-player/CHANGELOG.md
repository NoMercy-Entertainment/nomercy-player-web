# Changelog — @nomercy-entertainment/nomercy-video-player

## [Unreleased]

- Live transcoding waits for the buffer ahead of the start time chosen by `load` or a `beforeLoad` listener.

- "Previous chapter" goes to the chapter before up to 3 seconds into a chapter, and restarts it later. The published 2.16.4 used 10 seconds for the method and the `shift+p` key, and 1 for the desktop button.
- Buttons, arrows, double taps and labels follow core’s live `seekStep` (10 seconds, previously 5 for TV arrows in 2.16.4) unless overridden. In `plugin.desktop-ui`, use `{seconds}` in `tooltip.seekBack`, `tooltip.seekForward` and the new `shortcuts.seekBoth` (modifiers) and `shortcuts.seekAhead` (number keys). Drop the old numbered shortcut texts and `shortcuts.seekBackForward`.
- Desktop controls show the translated cause of a playback problem.
- A rejected stream names its video or audio format when the playlist identifies it.

### Changed

- `playSegment()` no longer needs `onEnd`. Without it the segment ends with `'advance'`, as on the native apps.

### Fixed

- An audio track you pick while the title is still opening stays. Before, the player could go back to the file's default track.
- Mobile seek indicators are centered vertically on the video.
- When touch zones are enabled, only their grid handles taps on the video surface.
- Invalid resume and start positions are ignored.
- The seek bar waits for a timeline before seeking.
- The seek bar shows newly buffered video while playback is paused.
- A server outage during playback keeps its network retry window without a decoder error cutting it short.
- Native live streams with no finite duration show Live and draw seek progress across the available window.
- The DRM plugin reports an empty license through its key error event before passing it to the browser.
- Automatic HLS quality can hold the picture through a short slowdown. After a drop it can download part of the buffer again to show a sharper picture sooner. It waits at least 24 seconds between replacements at the same height and skips them on reported metered connections and with Data Saver on.
- An episode menu that you open before the list has arrived now opens at the season that is playing once the list is there.
- A picture that stands while nothing more is asked of the server no longer stays silent. After a few seconds you get the warning `core:media/stalled`, and after 45 seconds the source ends with that code and the reason `source_corrupt`. This also holds in the last half second of a title.
- A stream piece that leaves a hole in the buffer opens the stream once more at your place, so a piece without a keyframe no longer stops the picture. A slow line does not open it again.
- A title you pick before the player is ready starts at its saved place, unless you give `startAt`.
- `playState()` is no longer `playing` after a title ended. No `pause` event comes for it.
- Missing pieces that end a stream no longer cut off the good picture before them. You get the warning when the piece is refused, the picture plays on, and the item fails with `core:stream/media-absent` when the playhead gets to the gap. This also covers a stream whose last piece is missing, which used to stand there in silence.
- A stream that the player ended can be played and seeked again. It is watched again, and each time the playhead gets to the same gap the item fails the same way, with the picture paused there.
- The warning and the end for a standing picture also come when the last answer of the server was a 404 or 410. Before, the player waited 140 seconds.
- A chosen subtitle file that is not WebVTT gives the warning `subtitle:sidecar-parse-failed`.
- A subtitle file that does not load gives the warning `subtitle:sidecar-load-failed` with the reason. The film plays on and your choice stays.

## [2.17.0] — 2026-12-29

### Added

- Every subsystem can be replaced at `setup()`: new are `subtitleRenderer`, `chapterSource`, `thumbnailSource` and `subtitleStyleStore`, besides the fields of the core.
- Playback starts with the best variant that this device plays, and `startBitrateLimit` keeps that start small while the connection is not measured.
- An item can have an `offer`: the player takes the best source for this device, and goes on with the next one at the same place when it stops.
- After a second decode error the player goes on with another version.
- While the processor is busy, the player takes a lighter version.
- `replaceSidecarTracks()` replaces the subtitles, chapters, previews and fonts when another file of the same film plays. The event `previews` tells that the preview images changed.
- The DRM plugin tells when the cable or screen refuses protected video: `core:drm/output-not-protected`.
- `recoveryLimits` in the setup says how long the player waits and how much it gets over before it ends with a reason.
- `source:switched` tells every change of level or version that you did not pick, with `because`.
- A file the player cannot play ends with its reason and the part that failed, within a known time.
- Styled subtitles can load in time windows: only the header and the lines around the picture. A track says so with `windows`. When that fails you get `video:subtitles/windows-failed`, and the whole file is used up to 10 MiB.
- `wholeFileLimitBytes`, when you set it, holds for every whole read of a styled subtitle file. A larger one is told as `video:subtitles/too-large` with `url`, `sizeBytes` and `limitBytes`, and so is a file the device has no memory for. The film plays on.
- During a cast the item's subtitle files go along, and subtitles, the audio track and the speed work on the TV.

### Fixed

- A damaged plain file is loaded again a second further on, with a warning. It ends with `measured_decode_error` when that does not help, and no longer jumps to its end as if it played out.
- A dead line ends with `network_unreachable` after the same time each run. A slow line warns once with `line_too_slow`.
- A missing piece is tried again and then skipped with a warning. Three in a row end the source.
- A fatal hls.js error has a code of the player, such as `core:auth/forbidden` or `core:media/decode-fatal-all`, and its part. It carried the word of hls.js.
- `play()` after a new `queue(items)` loads and plays its first item.
- With `hdrOnSdr: 'refuse'`, a source that is only HDR loads nothing, and its load tells why.
- A sign-in that runs out during playback is asked for again before the source ends.
- A cut-off file ends with `source_corrupt`, and a protected file without keys with `source_protected`.
- A subtitle that the player chose by itself is no longer saved as the pick of the viewer.
- Automatic quality and the codec stay when the screen changes.
- A level that the viewer picked and that does not load gives automatic quality again.
- A live stream no longer stays paused after a decode error that hls.js recovered from. When the same picture fails again and there is no other version, the player goes past it.
- The notice about keyboard shortcuts and the `?` list show only while a key handler plugin is active and `disableControls` is off.
- A version of the offer that becomes possible after the screen, sound output or load changes is taken from the same playlist, without a new load.
- A missing piece of a source that is still being made is asked for again, not skipped.
- When the timestamps jump without the playlist saying so, the player goes on instead of holding one picture.
- When the timestamps jump back without the playlist saying so, the rest of the film stays where the playlist puts it, and a seek there plays.
- The event `source:stopped` says with `isFromStart` whether the source ever played.
- A subtitle line that the subtitle engine would refuse is left out.
- A dropped load is settled, `waiting` and `stalled` are sent, and a v1 seek is never negative.
- An episode that is cast shows its series name.

## [2.16.4] — 2026-12-28

### Fixed

- In portrait the episode menu of the desktop UI no longer covers the whole player. It is a card above the button bar, the season list and the episodes scroll apart, and the season list opens at the playing season.

## [2.16.3] — 2026-12-27

### Fixed

- The subtitle track the viewer picked stays the choice when the next item starts. Since 2.15.0 the player could save another track, another language or "off" in its place.

## [2.16.2] — 2026-12-25

### Fixed

- `preferHlsJs` also works on an iPhone with iOS 17.1 or newer, so its quality and audio lists fill. The player looked for `MediaSource` only, and an iPhone has `ManagedMediaSource`.

## [2.16.1] — 2026-12-25

### Fixed

- Choosing another quality no longer stops the video to load. The picture changes at the next fragment, and what is already loaded up to there keeps playing.

## [2.16.0] — 2026-12-25

### Added

- The desktop UI names the audio language when the viewer switches it. It stays silent when the player restores a saved language for a new item.

### Changed

- Notices in the desktop UI (volume, mute, audio language and `display-message`) sit lower, so they no longer share a line with the title. They stay centered. Loading, buffering and errors keep their place.

### Fixed

- Buffering no longer replaces a notice that is still on screen.

## [2.15.0] — 2026-12-24

### Breaking

- `AssSubtitlesPlugin` replaces `OctopusPlugin`, and `AssSubtitlesOptions` replaces `OctopusOptions`. The plugin id is `ass-subtitles`, so its events start with `plugin:ass-subtitles:`. There are no aliases. See [MIGRATION.md](MIGRATION.md#octopusplugin--asssubtitlesplugin).
- The renderer is `@nomercy-entertainment/nomercy-libass`, an optional peer. Install it only for ASS or SSA subtitles. `nomercy-subtitle-octopus` is no longer used.

### Added

- `videoRect()` has `picture` when the player crops the video: the full size of the picture around the visible part. Subtitles and signs follow it.

### Changed

- ASS and SSA keep the text size of the script. The viewer's caption size now applies to plain captions only. Use `renderer()?.setFontScale(1.5)` to change it yourself.
- A selected track shows at once in a fallback font and switches to its own fonts when they arrive.
- `lazyFileLoading`, `legacyWorkerUrl` and `debug` are accepted and ignored.
- Built on core 2.16.0.

### Fixed

- The `fullscreen` and `pip` events follow the browser. Leaving fullscreen with Escape now updates the player and its buttons.

## [2.14.0] — 2026-12-13

### Added

- `prerollAt(seconds)` and the `standbyDecoder` option. With the option on, the html5 backend decodes the first frame at `seconds` on a hidden second decoder, `isPrerolled(seconds)` turns true once it has that frame, and a seek there swaps to it. The `elementswap` backend event reports the new media element, and `videoElement` follows it. Off by default: it holds a second hardware decoder.

### Fixed

- The swap to the standby decoder keeps its decoded frame: it seeks only when the standby is more than 0.1 s away from the target. A skip that lands on a prerolled point now shows the picture at once (measured 435 ms before, 5 ms after).

### Changed

- Built on core 2.15.1: the embed plugin ignores `seek` and `volume` commands that are not a finite number.

## [2.13.0] — 2026-12-12

### Added

- `descriptionTracks()`, `setDescriptionTrack()` and the `descriptionCue` event, from core 2.15.0.

### Changed

- Built on core 2.15.0: the media session holds the lock-screen position still while the player waits for data.

## [2.12.11] — 2026-12-11

### Changed

- Built on core 2.14.1: two tabs with `TabLeaderPlugin` and `takeOverOnPlay` no longer take the lock from each other in a loop.

## [2.12.10] — 2026-12-11

### Changed

- Built on core 2.14.0: `TabLeaderPlugin` shares leadership between the players of one tab and can take over on play (`takeOverOnPlay`).

## [2.12.9] — 2026-12-06

### Fixed

- The next episode opens in the remembered audio language again (core 2.13.1). Before, when that language sat at the same track index as in the last episode, the switch was skipped and the file's default language played.

## [2.12.3] — 2026-12-02

### Fixed

- `defaultAudioLanguage` / `defaultSubtitleLanguage` "en" now selects an "eng" track (and the other way round). Before, nothing matched, the stream default played and no audio track was selected.

## [2.12.2] — 2026-12-02

### Fixed

- Released with core 2.12.0: a chapters file that never answers no longer freezes the clock at 0 after a `next()`.

## [2.12.1] — 2026-12-01

### Changed

- Released with core 2.11.1, the same core as music-player 2.12.0, so an app that uses both installs one core. No video player changes.

## [2.12.0] — 2026-11-28

### Changed

- `CastSenderPlugin` makes the receiver the only output, as music does: the local video pauses and mutes, and the player's transport, time and play state follow the receiver until the cast stops.
- Needs `@nomercy-entertainment/nomercy-player-core` 2.10.1, the same core as music-player 2.10.1.

## [2.9.3] — 2026-11-18

### Fixed

- The Twitch embed takes clicks until its stream plays, so Twitch's own prompts work, such as the "Start Watching" button on a mature-content channel. Once the stream plays, clicks pass through to the player's controls again.

## [2.9.2] — 2026-11-18

### Fixed

- The desktop UI's progress bar stays inside its track. When a live stream ends, it can report a time just past its duration, and the fill ran past the bar's right edge.

## [2.9.1] — 2026-11-18

### Changed

- Released at the trio version with core 2.9.2 (sidecar subtitles and chapters keep the `baseUrl` path). No video player changes.

## [2.9.0] — 2026-11-14

### Fixed

- The html5 backend reports when an audio track switch is applied (`reportsAudioTrackApplied`, from hls.js `AUDIO_TRACK_SWITCHED`), so `audioTrack` fires once the new track plays. Needs core 2.9.0.

### Changed

- `./plugins/twitch`: the Twitch GQL calls go through `Plugin.fetch` with `auth: false`, so they use the configured transport and abort on dispose, and the player's token still never reaches Twitch.

### Added

- `VttSpriteThumbnailSource.useFetchers(fetchers)` sets the fetchers, so a sprite server that needs auth can be reached with a token.

## [2.8.3] — 2026-11-09

### Fixed

- `videoRect` reports the painted picture, clipped to the player, in every aspect mode: `uniform`, `fill`, `exactfit` and `none`. The setters emit `videoRect` on a mode change.
- `./plugins/octopus`: the ASS canvas follows that rectangle, so subtitles stay on the picture after a resize or a mode change.

## [2.8.1] — 2026-11-09

### Changed

- Needs `@nomercy-entertainment/nomercy-player-core` 2.6.1: `pause` is emitted when the browser refuses a `play`, so the play button returns to paused after an autoplay refusal. The core also gains a native sidecar subtitle fallback.

## [2.8.0] — 2026-11-08

### Added

- `./plugins/twitch`: `TwitchPlugin` plays a Twitch channel, VOD or clip. Options: `clientId` (clip look-up) and `proxyUrl` (a live playlist proxy you run; without it live uses Twitch's embed). Events: `clip:resolved`, `channel:offline`, `channel:ended`. The plugin ships its own translations.
- `liveSync` option (`targetLatency`, `maxCatchUpRate`, `forwardBuffer`) keeps live HLS near the live edge. `live()` and the `live` event report a live stream explicitly; desktop-ui shows LIVE.
- The video backend emits `subtitleTracks`, so caption tracks that arrive late reach the `subtitles` event.

### Fixed

- The subtitles button shows the filled icon while a track is on, including when the track list changes after load.
- Closed-caption rows show as one bottom-center block.

## [2.7.0] — 2026-11-01

### Changed

- A failed load carries the HTTP status of the failed request, so `next()` can skip a missing item (404, 410), refresh once on 401 and raise `fatal` on 5xx.
- The fixed 10 s `waitForLoadedMetadata` limit is gone for every load; the media pipeline's own retry and error events decide.
- Needs `@nomercy-entertainment/nomercy-player-core` 2.6.0.

## [2.6.0] — 2026-11-01

### Added

- The next item's master playlist, nearest level playlist, default audio rendition and first segments load in the background before the hand-off, so the next episode starts from memory and falls back to the network on a miss. It skips when offline, on data saver or when the current buffer is low, and cancels on seek back, item change and dispose. `preloadSegments` sets the segment count.

### Changed

- `preloadLeadSeconds` defaults to 60 for video (was 10). The subtitle and font prefetch starts earlier with it.

### Fixed

- The ASS renderer redraws the carried selection from the `item` event, so a late media load no longer leaves the selection without a renderer.

## [2.5.0] — 2026-11-01

### Fixed

- The ASS selection carries to the next item and is redrawn after it loads; an out-of-order apply no longer replaces the newest one; a failed subtitle or font load is retried.
- ASS captions line up with the frame on screen (needs `nomercy-subtitle-octopus` 0.2.0, which locks subtitle time to the presented video frame and fits the caption canvas to its wrapper) and no longer make the video drop frames.

### Removed

- The `OctopusPlugin` renderer options `renderAhead`, `targetFps`, `renderMode`, `prescaleFactor`, `prescaleHeightLimit`, `maxRenderHeight` and `lossyRender`. The worker never read them, so removing them changes no behavior. Delete them from your options; TypeScript flags each one.

### Changed

- Needs `@nomercy-entertainment/nomercy-subtitle-octopus` `^0.2.0` and core 2.5.0. The bundled worker is `nomercy-libass-worker.js`.

## [2.4.0] — 2026-10-28

### Changed

- Media requests ask the core for their `Authorization` through an internal method, so `auth.mediaOrigins` works and `player.auth()` exposes no callable that returns the bearer. Needs core 2.4.0, which adds `mediaOrigins`.

## [2.3.0] — 2026-10-26

### Changed

- Version-only release to keep the trio at one version with core 2.3.0 and music-player 2.3.0.

## [2.2.9] — 2026-10-23

### Fixed

- The buffering and loading toast shows text instead of the raw key `plugin.desktop-ui.message.buffering` in a language that has no desktop-ui locale file (needs core 2.2.9).

## [2.2.8] — 2026-10-21

### Fixed

- The playlist's season rail lists specials (season 0) after the last season, labeled "Extras" instead of "Season 0".

## [2.2.7] — 2026-10-19

### Changed

- Pin `@nomercy-entertainment/nomercy-player-core` 2.2.7 (the trio releases at one version).

## [2.2.6] — 2026-10-18

### Fixed

- Core 2.2.6: the 50 fixes listed in the core changelog.
- DRM: MediaKeys are created and bound, and the license exchange runs.
- Captions: the ASS renderer keeps its per-item font cache across subtitle loads, resolves manifest font URLs, reports fonts that fail, and drops a load that is no longer the active request; the Subtitle Settings back arrow returns to the main menu.
- Streams: `audioTracks` is emitted when hls.js publishes its audio list; the player leaves the error state when fragments load after an outage; a custom stream source is destroyed on unload and dispose; live transcoding holds `beforeLoad` until the transcoder reaches the resume point.
- UI: breakpoint `hideAfterRank` applies to button visibility; the TV aspect-ratio toast has a duration; `hasPIP()` asks the pip controller whether it is supported.

## [2.2.5] — 2026-10-08

### Changed

- Version alignment with the trio; no code change.

## [2.2.4] — 2026-10-08

### Fixed

- Core 2.2.4: the saved volume no longer turns to 0 after a mute.
- A language-only caption pick now lands on the full track before a sign-language or forced one.
- Only the viewer's own caption pick is remembered.
- The viewer's caption size now applies to ASS tracks and redraws when it changes.

## [2.2.3] — 2026-09-25

### Added

- `disableClickToPause` in `setup()` stops a click from pausing the video.

### Fixed

- Streams added with `registerStream()` are now used for playback.
- Playlist thumbnails load from the configured image URL.
- Changing auth at runtime now applies to media requests.
- Georgia subtitles fall back to a serif font, and subtitle colors match the palette.
- One press of `?` opens the shortcuts overlay.
- Cast artwork shows the right image, and the media-key option works.
- The help key on a TV remote works.

## [2.2.2] — 2026-09-04

### Fixed

- A 404 got the full retry ladder: thirty seconds of spinner on an episode that was never encoded, ending in the generic network error. The file is not late, it is absent, and no amount of waiting changes the answer; 410 is the same answer said more firmly. Both now get no retries and their own code, `core:stream/media-absent`, so a consumer can offer the next item instead of the dead-end overlay it shows for a decode failure. The code matches `CoreErrorCodes.MEDIA_ABSENT` in the Kotlin trio.
- Georgia's subtitle-font fallback was `sans-serif`. Georgia is a serif face, so a client without it installed — Android carries none — fell back to the one font every other choice already draws, collapsing distinct options into each other.


## [2.2.1] — 2026-09-04

### Changed

- Built against `@nomercy-entertainment/nomercy-player-core@2.2.1`. A browser declining autoplay without a user gesture no longer escapes as an uncaught `NotAllowedError`, and `play()` no longer leaves the player reporting `PLAYING` over a stopped video — a UI that renders its play/pause button from state showed Pause over a video that never started.


## [2.1.10] — 2026-08-31

### Fixed

- A caption choice is a language, a variant and a format. The language memory carried the language alone, so a viewer who picked English SDH got plain English back on the next item, and a viewer who picked the `.ass` rendition got the `.vtt` of the same lines without the show's own styling. The whole descriptor is carried now and matched narrowest-first, falling back to the same language rather than to no captions when a device's list has dropped the exact variant. A bare language written by an older build still reads as a choice.

## [2.1.9] — 2026-08-31

### Changed

- The top bar's title and episode line take 75% of the width instead of 60%. A show name reached the ellipsis after four words while a third of the bar sat empty beside it; the buttons keep the quarter they need.

## [2.1.8] — 2026-08-30

### Fixed

- The playlist list still stopped 60% down the picture after 2.1.7 opened the frame. Both rails are `.sub-menu-content`, which caps at 60dvh for the popover sub-menus, and that cap decided the panel's height from the inside. Lifted for the playlist only.

## [2.1.7] — 2026-08-30

### Fixed

- The playlist menu sat in the bottom 60% of the picture with dead space above it. `.menu-content` pushes a sub-menu down with `margin-top: auto` and the pane caps at 60vh, which is right for the short popovers that belong beside the control they came from and wrong for a full-height list. The playlist runs the height of the frame now, the way the native chrome draws it.

## [2.1.6] — 2026-08-30

### Fixed

- An episode card's overview ran on one line and was cut mid-word. The card is a `<button>`, and a host page is entitled to write `button, button > * { white-space: nowrap }`; app-web does, the card inherited it, and the four-line clamp had nothing to clamp. Measured on the live site: the text laid out to 1947px inside a 461px card. The card's text pane asks for `white-space: normal` now.

## [2.1.5] — 2026-08-30

### Fixed

- An episode card's text hung over the right edge of the card. `.playlist-card-right` asked for 75% beside the thumbnail's 37.5%, which is 112.5% of the card, so the overview laid out at a width nobody could see: it never reached a wrap point inside the card and was cut mid-word on a single line instead of filling the four it clamps at. The pane takes the remainder now, which is what the native chrome's `weight(1f)` gives it.

## [2.1.4] — 2026-08-30

### Fixed

- The playlist menu covered the picture and cut its own text. A flex child's `min-width` outranks the frame's `max-width`, so the two rails' 16rem and 36rem minimums pushed the menu past its cap: at a narrower window it reached 96% of the player and each card's overview ran off the right edge mid-word instead of wrapping. The rails ask for those widths as a basis now, and the playlist caps against the player as well as in rem, so it sits at 62% beside the video the way the native chrome draws it.
- The card thumbnail is back to the 37.5% share the rest of the trio uses. 2.1.3 narrowed it to 32%, which treated the symptom rather than the frame.

## [2.1.3] — 2026-08-30

### Fixed

- The playlist menu opened at the frame's full width on every title. The seasons and episode panes each carried a minimum that together reached the 52rem cap, and a card's thumbnail is a percentage of that pane, so the episode art drew larger than any other image in the player. The content minimum is 42rem now and the thumbnail takes 32% up to 176px.

## [2.1.2] — 2026-08-29

### Fixed

- ASS/SSA subtitles rendered in the wrong face. The libass font map was keyed by the attachment's filename, so a release whose attachments are not named after their family resolved nothing and every line fell back to an arbitrary attached font. Keys now come from the font's own name table.
- The chosen audio and subtitle language is remembered and re-applied on every item, instead of the player trusting a track index and the playlist's `DEFAULT` flag — both of which differ per file, so a picked language was lost on the next episode.
- A selected track index left over from the previous item no longer ticks in the menu while the stream plays a different track.

## [2.1.0] — 2026-08-20

### Added

- Re-exports `volumeMemoryPlugin` / `VolumeMemoryPlugin` from `@nomercy-entertainment/nomercy-player-core@2.1.0`, alongside the rest of the kit's audio-graph plugins.
- New `./adapters` subpath export.

### Fixed

- A server that went away is now ridden out as an outage rather than treated as a dead file.

### Changed

- Built against `@nomercy-entertainment/nomercy-player-core@2.1.0`.

## [2.0.3] — 2026-07-31

### Fixed

- `desktop-ui`: the full-width rows ran past their parent by exactly their own padding. `top-row`, `bottom-row`, `language-button` and `playlist-menu-button` each set `width: 100%` alongside horizontal padding without `border-box`, so consumers were patching the overflow themselves.

### Changed

- Built against `@nomercy-entertainment/nomercy-player-core@2.0.3`, which carries the fix for a start item picked between `setup()` and `ready()`. A `?season=&episode=` style deep link now opens on the item it names.

## [2.0.1] — 2026-07-18

First published stable of the v2 line (2.0.0 was withdrawn before release), published under the `latest` dist-tag — a plain `npm install @nomercy-entertainment/nomercy-video-player` now resolves `2.0.1` instead of the v1 `1.2.7`. Built against the stable `@nomercy-entertainment/nomercy-player-core@^2.0.1`. The entries below shipped since `2.0.0-rc.35`; everything earlier is captured in the release-candidate history.

### Changed

- `KeyHandlerPlugin.id` renamed from `video-key-handler` to `key-handler`, matching the core base and the music player. `getPluginById('video-key-handler')` lookups and the `plugin.video-key-handler.speed` translation key move to the `key-handler` spelling; class-based `getPlugin(KeyHandlerPlugin)` callers are unaffected. `TvKeyHandlerPlugin` keeps its distinct `tv-key-handler` id.

### Added

- `./plugins/tv-key-handler` subpath export — `TvKeyHandlerPlugin` no longer requires the `./plugins` barrel.
- `VideoPreloadStrategy` now preloads chapter VTT sidecars (`tracks[].kind === 'chapters'`, category `chapter`) and font manifests (`item.fonts`, category `font`), as its docs already claimed.

### Removed

- `webvtt-parser` + `@types/webvtt-parser` dependencies — declared but never imported; the kit cue parser registry has handled VTT since 2.0.0-beta.0.

## [2.0.0-rc.35] — 2026-07-16

### Added

- `IVideoBackend.bandwidthEstimate?(): number` — an optional backend capability reporting the live stream-engine throughput estimate in bits per second. `Html5VideoBackend` implements it as a pass-through to hls.js's own EWMA `bandwidthEstimate`, returning `0` (never `undefined`/`NaN`) when no HLS instance is bound yet. Native/progressive backends simply omit the method. This is the source-side half of the fix for `bandwidth()` permanently returning `0`: paired with `@nomercy-entertainment/nomercy-player-core@^2.0.0-rc.33`, which resolves the estimate through this new capability. Purely additive — no existing method signature changes. Requires `@nomercy-entertainment/nomercy-player-core@^2.0.0-rc.33` or newer.

## [2.0.0-rc.26] — 2026-07-05

### Changed

- The `time` event now carries core rc.28's full `TimeState` snapshot (`time`, `position`, `duration`, `buffered`, `remaining`, `percentage`) instead of `{ time }` — built from the backend's fresh position via core's `_timeStateAt`, so progress bars and clocks paint straight from the payload. Existing `({ time }) => …` listeners are unaffected. This closes the asymmetry with the music player, which already shipped a five-field payload. Requires `@nomercy-entertainment/nomercy-player-core@^2.0.0-rc.28`.

## [2.0.0-rc.25] — 2026-07-04

### Added

- Translation bundles for three more plugins: `key-handler` (`plugin.video-key-handler.speed`, the playback-rate OSD), `media-session` (`plugin.media-session.season`, the OS media-controls album line, localized per locale — Staffel/シーズン/Сезон/…), and `touch-zones` (the ±seek indicators). Each ships the full locale set and registers via `translationsFromGlob`, same as the existing bundles.
- `plugin.desktop-ui.token.extras` — the season-0 title prefix ("Extras E3") is now a translated token in every desktop-ui locale file AND in the static `token-bundle.ts` seed, so it resolves like the season/episode prefixes even before the plugin's lazy bundle loads. Non-Latin locales get real translations (特典, 스페셜, إضافات, …); languages whose media UIs use "Extras" keep it.
- `backend(kind)` setter overload on `NMVideoPlayer`/`IVideoPlayer`, mirroring the music player's backend surface: disposes the current backend, creates the new one, emits `backend:changed`. Only `'html5'` has a built-in implementation; other kinds route through `backendFactory` or reject with `core:not-implemented/video-backend`.
- `subtitle-size-up` / `subtitle-size-down` are now declared members of `VideoEventMap` (the shared UI-intent pattern used by `display-message`/`back`/`close`), so key-handler subtitle size changes type-check instead of riding the untyped string escape hatch.
- `DesktopUiPlugin` claims sole ownership of the `activity` event via player-core rc.26's `activityTracking(false)` (its own state machine handles menu-open/hover pinning and scrub state), and hands the player's built-in tracker back at teardown. `NMVideoPlayer` declares the new `bumpActivity()` / `activityTracking()` surface, and `IVideoPlayer` gains T-typed `peekNext()` / `peekPrevious()` alongside the existing `item()`/`queue()` declarations. Requires `@nomercy-entertainment/nomercy-player-core@^2.0.0-rc.26`.

### Fixed

- `KeyHandlerPlugin`'s help-overlay key now calls `DesktopUiPlugin.toggleShortcuts()` directly via `player.getPlugin()` instead of hand-forging an event in the desktop-ui plugin's namespace; `TvKeyHandlerPlugin` emits its own events through the plugin's auto-namespacing `emit` instead of hand-built `plugin:tv-key-handler:*` strings. Wire-level event names are unchanged.
- The IIFE CDN bundle build works in the monorepo again: the Vite aliases that map core imports onto its live TypeScript source are now derived from core's exports map, so directory-index subpaths (`plugins/key-handler`) and remapped ones (`streams/*`) resolve exactly like the published package.
- Published tarballs now actually contain `nomercy-video-player.iife.js`: `prepublishOnly` runs `build:all`. Previously the ESM-only rebuild inside `npm publish` wiped `dist/` after CI had built the bundle, so every rc shipped without its CDN artifact.

## [2.0.0-rc.24] — 2026-07-04

### Fixed

- Inherits `nomercy-player-core` 2.0.0-rc.24's consumer volume taper (`position²`) — the −60 dB fader law made everything below ~70% slider barely audible. No video-player source change; the curve lives in the shared `MediaElementBackend`.

## [2.0.0-rc.23] — 2026-07-03

### Changed

- Dropped the duplicate `controls?: boolean` field from `VideoPlayerConfig`; it now inherits from `@nomercy-entertainment/nomercy-player-core`'s `BasePlayerConfig` (shared with the music player — same native `<video controls>` / `<audio controls>` semantics, no domain twist). No consumer-visible behavior change: the field still exists with the same type and default, and `backend()`'s `if (this.options?.controls)` handling is untouched. Requires `@nomercy-entertainment/nomercy-player-core@^2.0.0-rc.22` or newer.

## [2.0.0-rc.22] — 2026-07-02

### Breaking

- Realigned with `nomercy-player-core` rc.21's M1 Connect-plugin slice: `volume()`, `mute()`, `unmute()`, `subtitle()`, `audioTrack()`, `playbackRate()`, `repeatState()`, `shuffleState()`, and `dispose()` now return `Promise<void>` on `NMVideoPlayer` and `IVideoPlayer`, matching `IPlayer`. The published rc.21 of this package still declared the old `void` signatures, which no longer structurally satisfied `IPlayer` and broke typecheck for every `Plugin<NMVideoPlayer, ...>` consumer once core rc.21 was installed alongside it — rc.22 is the fix. Code that read state synchronously right after calling one of these must now `await` the call first; fire-and-forget callers are unaffected. Requires `@nomercy-entertainment/nomercy-player-core@^2.0.0-rc.21` or newer.

### Added

- `V1VideoCompatPlugin` (`import { V1VideoCompatPlugin } from '@nomercy-entertainment/nomercy-video-player'`) — opt-in shim attaching the full v1 method surface onto `NMVideoPlayer` via declaration merging. Every shim delegates to the real v2 API and logs one `@deprecated` warning per call. Add via `player.addPlugin(V1VideoCompatPlugin)` before `setup()`; delete the plugin once migrated.

### Fixed

- The wrapped `dispose()` override now awaits the composed cancellable dispose and only tears down the video backend + registry entry once `phase()` actually reaches `'disposed'`, instead of killing the backend (and any live HLS instance) before `beforeDispose` had a chance to run. A plugin calling `preventDefault()` on `beforeDispose` no longer loses its backend.
- Standalone CI (outside the monorepo checkout) now lints cleanly — the ESLint config imports the player rule pack from `@nomercy-entertainment/nomercy-player-core/eslint-plugin` instead of a monorepo-relative path that doesn't exist in a standalone clone.

## [2.0.0-rc.21] — 2026-07-02

### Changed

- Backend now routes through the shared core helpers (`createAuthorizationXhrSetup`, `destroyHlsInstance`, `bridgeBackendPlayState`); the player's existing play-state behavior (pause-unless-ended, reset on loadstart and emptied) is preserved via options. Internal only; no public surface change.

## [2.0.0-rc.15] — 2026-06-29

### Added

- Real-browser Playwright e2e suite (`e2e/`) covering play/pause icon swap, `.is-active` state for speed and aspect-ratio buttons, `.muted` on the volume button, and PiP icon wiring. Fixtures are generated by the NoMercy ffmpeg fork via `npm run test:e2e` (the `pretest:e2e` step builds them automatically).

### Changed

- State-button consistency: pip, subtitle, quality, and audio buttons now show the `.is-active` indicator when their state is non-default or engaged, consistent with the existing speed and aspect-ratio buttons. Previously the audio button never applied `.is-active`; that is fixed.

### Fixed

- `V1VideoCompatPlugin` now tracks duration per player instance, so multiple players on the same page no longer corrupt each other's v1 `TimeData` payloads.
- `V1VideoCompatPlugin` correctly bridges the v1 `'playlist'` event to the v2 `'queue'` event.

## [2.0.0-rc.14] — 2026-06-29

### Fixed

- `V1VideoCompatPlugin` `load()` and `addTranslations()` shims were silently skipped on construction and never installed. Both shims now register correctly.
- `V1VideoCompatPlugin` bridges the v1 `'playlist'` event to the v2 `'queue'` event so v1 consumers receive queue updates without modification.
- Real-browser e2e harness repaired and extended: fixture generation, test runner wiring, and coverage of additional player interactions.

---

## [2.0.0-rc.13] — 2026-06-28

### Changed

- Version aligned with the player trio. No code changes.

---

## [2.0.0-rc.12] — 2026-06-28

### Fixed

- Mobile tap now toggles the controls UI correctly. The pre-tap visibility is snapshotted on `pointerdown` so a tap from the hidden state shows and holds the controls instead of producing a flash-and-hide.

---

## [2.0.0-rc.11] — 2026-06-28

### Fixed

- The control auto-hide timer re-arms only on user-initiated seeks. Programmatic or relayed seeks no longer trigger the timer, eliminating overlay flicker on non-interactive seeks.

---

## [2.0.0-rc.10] — 2026-06-28

### Fixed

- Fixed the control auto-hide desync where the activity flag and the `.active` class diverged and left controls permanently hidden. `setActivity` now reconciles against the live DOM state before applying a class change.

---

## [2.0.0-rc.9] — 2026-06-28

### Changed

- `hls.js` is no longer a direct dependency of this package. The core package owns the `hls.js` dependency; video pulls it transitively. A `devDependency` entry is retained for types and test fixtures only.

---

## [2.0.0-rc.8] — 2026-06-28

### Fixed

- The published ESM build now emits `.js` extensions on all relative imports via `tsc-alias`. Raw Node ESM consumers (`node --input-type=module`, `require()` shimmed environments) no longer hit bare-specifier resolution failures.

---

## [2.0.0-rc.7] — 2026-06-28

### Changed

- Pinned `@nomercy-entertainment/nomercy-player-core` to `rc.6`.
- Lint runs with `--max-warnings 0`; all warnings in the package are resolved.

### Fixed

- Touch-zones center zone: a single tap always toggles playback regardless of controls visibility, consistent with the documented tap-zone spec.

---

## [2.0.0-rc.6] — 2026-06-14

### Fixed

- The v1-compat plugin now bridges 9 v1 public accessors (getPlaylist, getPlaylistIndex, getSeasons, getGain/setGain,
  getSubtitleFile, getChapterText, getCaptionIndexBy, getAudioTrackIndexByLanguage) that an upgrading v1 consumer
  could call. The plugin once again covers the full v1 public surface, so old
  code keeps working with only the compat plugin added.

## [2.0.0-rc.5] — 2026-06-14

### Changed

- The desktop-ui, tv-key-handler, and cast-sender plugins use a typesafe
  translation key schema: each `en.ts` exports its canonical key type, and every
  language file is full-coverage `satisfies Record<…TranslationKey, string>`
  instead of the loose `Record<string, string>`. All supported languages ship,
  scoped to each plugin's own `i18n` folder.

### Fixed

- The README and the package `homepage` point at the live docs route
  (`docs.nomercy.tv/nomercy-video-player/`) instead of the dead `/player/` path.

## [2.0.0-rc.4] — 2026-06-14

### Fixed

- The standalone build resolves the player core from `node_modules` instead of
  a sibling monorepo checkout, so `build:all` (including the IIFE bundle) runs
  in a clean CI checkout. The vite and vitest configs guard the source aliases
  behind `existsSync` and follow the core's repository rename. The stale
  tsconfig `paths` that pointed at sibling kit/octopus dist were removed.
- Every source file carries the `Apache-2.0` license header.

## [2.0.0-rc.2] — 2026-06-14

### Changed

- The base event map is generic over the item type and emits the universal
  queue-item selection event.
- v1 `getCurrentSrc` and remaining `url` reads no longer cast now that `url` is a
  base field.

### Fixed

- Desktop-ui activity handling is de-duplicated.

### Removed

- Stale `./plugins/embed`, `./plugins/message`, and `./plugins/tab-leader`
  subpath exports that pointed at unbuilt files. These kit plugins remain
  available through the `./plugins` aggregate or directly from the core package.

## [2.0.0-beta.1] — 2026-05-30

### Changed

- Dependency on `@nomercy-entertainment/nomercy-player-core` changed from `file:` local
  path to `^2.0.0-beta.0` semver range — resolves correctly from the npm registry.
- `exports` map corrected: all directory-based plugins (`drm`, `embed`, `key-handler`,
  `live-transcoding`, `media-session`, `message`, `octopus`, `skipper`, `tab-leader`,
  `touch-zones`) now point to `./dist/plugins/<name>/index.js` matching tsc output layout.
- Build pipeline clarified as tsc-only; `vite.config.ts` and `vite.config.iife.ts` marked
  as non-publish reference files.
- `contributors` email updated to GitHub noreply address.

---

## [2.0.0-beta.0] — 2026-05-16

Rebuilt on `@nomercy-entertainment/nomercy-player-core` 2.0.0. The shared player
infrastructure (transport, queue, plugin runtime, auth, i18n, lifecycle) has moved into
the kit. All public API from v1.x is retained — import names are unchanged.

### Added

- `NMVideoPlayer` rebuilt as a mixin-composed class over the kit core
- `Html5VideoBackend` adapter — encapsulates all `<video>` element + HLS.js state;
  swappable via the kit's `stream` adapter port
- HDR-aware ABR: constrains HLS.js level selection to the active display's
  dynamic-range capability; updates live when the window moves to another monitor
- Plugin subpath exports: `./plugins/cast-sender`, `./plugins/desktop-ui`,
  `./plugins/drm`, `./plugins/embed`, `./plugins/key-handler`, `./plugins/live-transcoding`,
  `./plugins/media-session`, `./plugins/message`, `./plugins/octopus`, `./plugins/skipper`,
  `./plugins/subtitle-overlay`, `./plugins/tab-leader`, `./plugins/touch-zones`
- `desktop-ui` plugin: progressive breakpoint system, container queries, vertical playlist
  menu in portrait, double-tap touch seek, chapter buttons, dialog overlay redesign,
  in-popup mute button
- `touch-zones` plugin: debounced controlsVisible state machine, double-tap seek,
  center-tap toggles playback regardless of controls state
- `tv-ui` plugin: TV remote color-button + universal media-key bindings
- `auto-advance` plugin
- `subtitle-overlay` adapter with container-relative sizing and a11y clamp
- `vtt-chapters` and `vtt-sprite` adapters
- `subtitle-style-store` adapter
- `video-backend` adapter port (`./dist/player/video-backend/`)
- HLS.js is now a peer dependency (optional) — ESM-only build, no CJS/UMD outputs
- `sideEffects: false` — full tree-shaking support

### Fixed (from 1.2.7 work, carried into 2.0.0)
- HLS: stale instance destroyed before creating a new one on stream switch
- `resolveUrl` consults `imageBasePath` for poster/cast categories
- MediaSession seeds metadata from existing current item on plugin `use()`
- `currentEpoch` serializes `current()` autoplay to prevent stale loads on rapid
  episode switches
- `load()` rejects on fatal HLS errors before metadata arrives
- Poster applied synchronously to eliminate black-frame gap on source change
- `10s` hard timeout on `waitForLoadedMetadata` to unblock stuck HLS pipelines

### Breaking Changes (v1 → v2)

**Consumer API**

- `seek(t)` renamed to `currentTime(t)` — `seek` is gone with no alias
- `speed(v)` / `speeds()` renamed to `playbackRate(v)` / `playbackRates()`
- `muted(bool)` removed — use `mute()` / `unmute()` / `toggleMute()`
- `quality(idx)` renamed to `currentQuality(idx)`
- `audioTrack(idx)` renamed to `currentAudioTrack(idx)`
- `subtitle(idx)` renamed to `currentSubtitle(idx)`
- `chapter(time)` renamed to `currentChapter()` — v2 reads from current position, no arg
- `fullscreen(v)` renamed to `fullscreenState(v)`
- `pip(v)` renamed to `pipState(v)`
- `theater(v)` renamed to `theaterState(v)`
- `aspect(v)` renamed to `aspectRatio(v)`
- `playlist()` renamed to `queue()`; `setPlaylist(items)` renamed to `queue(items)`
- `playVideo(idx)` renamed to `seekToIndex(idx)`
- `playlistItem(idx)` split into `current()` + `seekToIndex(idx)`
- `playlistIndex()` renamed to `currentIndex()`
- `state()` renamed to `playState()`
- `element()` renamed to `container` (property, no call)
- `buffer()` renamed to `bufferedRanges()`
- `fetchPlaylist(url)` renamed to `loadQueue(url, parser?)`
- `registerPlugin(name, inst)` replaced by `addPlugin(PluginClass, opts?)`
- `usePlugin(name)` removed — plugins activate automatically in `addPlugin`
- `plugin(name)` renamed to `getPluginById(id)`
- `getAccessToken()` replaced by `player.auth()?.bearerToken`
- `setAccessToken(t)` replaced by `player.auth({ bearerToken: t })`
- `localize(key)` renamed to `t(key, vars?)`
- `hasSpeeds()`, `hasQualities()`, `hasAudioTracks()`, `hasSubtitles()` removed — derive from `.length` checks
- `setEpisode(season, ep)` removed — use `queue()` + `current(item)`
- `seasons()` removed — derive from `player.queue()` grouped by `item.season`
- `skippers()` / `skip()` relocated to `SkipperPlugin`
- `gain()` / `addGainNode()` / `removeGainNode()` relocated to `AudioGraphPlugin`
- `displayMessage()` relocated to `MessagePlugin`
- `setMediaAPI()` replaced by `addPlugin(MediaSessionPlugin)`
- `playerUIPlugin` renamed to `DesktopUiPlugin`
- `setTitle()` removed — consumer concern; player must not touch `document.title`
- `float(v)` removed — consumer viewport concern
- `hls` property (raw HLS.js instance) removed — backend-internal
- `setConfig(opts)` removed — use typed methods (`auth()`, `baseUrl()`, `volume()`)

**Event renames**

- `item` event renamed to `current`
- `playlist` event renamed to `queue`
- `playlistComplete` and `complete` events renamed to `queue:exhausted`
- `subtitleChanged` renamed to `subtitle`
- `subtitles` (cue data) renamed to `subtitleCue`
- `levelsChanged` renamed to `level-switched`
- `speed` event removed — use `playbackRate` event

**Event payload shape changes**

- `play` / `pause`: `TimeData` → `ActionOptions`
- `time` / `seek` / `seeked` / `duration`: multi-field struct → `{ time: number }` or `{ duration: number }`
- `current` (was `item`): `PlaylistItem` → `{ item: T; index: number }`
- `error` / `warning`: `MediaError` / `string` → `PlayerErrorEvent`
- `volume` / `mute`: `VolumeState` object → `{ level: number }` / `{ muted: boolean }`
- `levels` / `level-switched`: raw arrays → `{ levels: QualityLevel[] }` / `{ level: number }`
- `audioTracks`: `AudioTrack[]` → `{ tracks: AudioTrack[] }`
- `subtitle` (was `subtitleChanged`): `SubtitleTrack | undefined` → `{ index: number | null }`
- `fullscreen` / `pip` / `theater` / `float`: `boolean` → `{ active: boolean }`
- `waiting` / `canplay`: `HTMLVideoElement` → `void`

**PlaylistItem field changes**

- `file: string` renamed to `url?: string` — **silent break if server emits `file` and app passes items directly to player**
- `image: string` renamed to `poster?: string`
- `duration: string` (formatted) changed to `duration?: number` (seconds) — **formatters will receive NaN**
- `description` / `year` / `uuid` / `seasonName` removed
- `progress: { time, date }` reshaped to `progress?: { timestamp, percentage }`
- `tracks[kind='skippers']` sidecar VTT format replaced by `skippers: { intro?, recap?, credits? }` structured object
- `tracks[kind='sprite']` replaced by `previewSpriteUrl?: string` top-level field

**Package / build**

- `dependencies: { "hls.js" }` removed; install `hls.js` as your own peer dependency
- `@nomercy-entertainment/media-session` removed — media session is now `plugins/media-session`
- `webvtt-parser` removed — kit cue parser registry handles VTT
- Raw `./src/*` export paths removed — all public API via `dist/` subpaths only
- CJS and UMD builds dropped — ESM only (`"type": "module"`)
- `main` field now points to `./dist/index.js` (ESM)

**Migration guide:** See [MIGRATION.md](./MIGRATION.md) for per-change detail, code examples, and downstream project notes.

---

## [1.2.7] — 2026-04-06

### Fixed
- Dependency vulnerabilities: bumped `brace-expansion`, `picomatch`, `path-to-regexp`, `yaml` (dependabot GHSA advisories)

---

## [1.2.6] — 2026-04-06

### Changed
- Rebuilt dist with `nomercy-media-session` 1.1.3

---

## [1.2.5] — 2026-04-06

### Fixed
- Rebuilt with `nomercy-media-session` 1.1.2 (ChapterInformation fallback)

---

## [1.2.4] — 2026-04-06

### Changed
- Bumped `nomercy-media-session` to `^1.1.2`

---

## [1.2.3] — 2026-04-03

### Added
- Media Session: chapter markers and MediaSession action handler cleanup integrated

---

## [1.2.2] — 2026-03-09

### Fixed
- Seven ship-blocking bugs: HLS error recovery, VTT parsing edge cases, PIP listener leaks, seek event payload shape

---

## [1.2.0] — 2026-03-08

### Added
- `toTitleCase` exported as standalone function
- Utility functions reference page added to wiki

### Removed
- `String.prototype` extensions (toTitleCase was previously monkey-patching the prototype)

---

## [1.1.0] — 2026-03-08

### Added
- `token` getter/setter for reactive access token resolution (consumers no longer need to pass a static string at setup time)

### Fixed
- `hasListeners()` now detects listeners registered with `once()`

---

## [1.0.3] — 2026-03-08

### Fixed
- Translations file fetch queued via `queueMicrotask` for correct async ordering

---

## [1.0.2] — 2026-03-08

### Fixed
- Locale files bundled into dist to avoid CORS failures when fetching from raw.githubusercontent.com

---

## [1.0.1] — 2026-03-08

### Fixed
- `createSubtitleOverlay()` now creates the `subtitleSafeZone` element
- Test coverage expanded from 491 to 631 tests

---

## [1.0.0] — 2026-03-07

Stable release. All beta.x API stabilised. Full backwards-compat shim layer for 0.x consumers retained.

### Changed
- Fonts externalized to CDN; `tailwind-merge` removed; `hls.js` externalized from ESM/CJS bundles

---

## [1.0.0-beta series] — 2026-02-28 → 2026-03-07

A series of 28 pre-releases that collectively introduced the following breaking changes relative to 0.6.x.
All breaking changes have **deprecated shims** on the 1.x prototype unless noted.

### Breaking Changes (0.6.x → 1.0.0)

**Architecture**
- Monolithic `index.ts` split into focused mixin modules (`playback`, `volume`, `display`, `subtitles`, `audio`, `quality`, `chapters`, `skippers`, `playlist`, `dom`, `translations`, `events`, `ui-state`, `core`). Public API surface unchanged; internal imports no longer valid.

**Constructor / factory**
- Package default export is now a factory function `nmplayer(id?) => NMPlayer`, not a class. `new NoMercyPlayer(opts)` no longer works. Shim: cast player already handles both shapes in VideoPlayer.vue.

**`ready` event timing** (breaking, no shim)
- `ready` now fires immediately after `init()` (player API available), not on `durationchange` (media loaded). Consumers who used `ready` to know that duration was valid must now wait for `duration` event or check `getDuration()` after a `time` event.

**Removed events** (no shim)
- `back-button` — removed. Consumer code listening to this event receives nothing.
- `absolutePositionReady` — removed.
- `overlay` — removed.
- `nextClick` — removed.
- `controls` / `showControls` / `hideControls` — **deprecated forwarders re-emit these** from the new `active` event, so existing listeners continue to work.

**Renamed events** (deprecated aliases kept)
- `captionsList` → `subtitleList`
- `captionsChanged` → `subtitleChanged`
- `captionsChanging` → `subtitleChanging`
- `dynamicControls` → `interaction`
- `displayClick` → `player-click`
- `display-message` → `message`
- `remove-message` → `message-dismiss`

**Added events**
- `complete` — fires when a single item finishes (before `playlistComplete`)
- `player-dblclick`

**Getter/setter API unification** (old names kept as deprecated shims)
- All `get*` / `set*` / `current*` prefixes removed from the public API. Methods are now dual getter/setters: e.g. `volume()` to read, `volume(50)` to write.
- Renamed: `rewindVideo(t)` → `rewind(t)`, `forwardVideo(t)` → `forward(t)`
- Caption → subtitle renaming: `getCaptionsList` → `subtitles()`, `setCurrentCaption` → `subtitle(index)`, etc.

**Index convention change for subtitle and quality** (breaking when using raw indices)
- Subtitle: `subtitle(-1)` = Off (was: `setCurrentCaption(0)` = Off; index 0 meant Off, 1+ real tracks)
- Quality: `quality(-1)` = Auto (was: Auto prepended at index 0)
- Deprecated shims `getCurrentQuality()` and `setCurrentQuality()` translate the old convention automatically.

**Methods without deprecated shims** (cast-player uses these)
- `getAudioTrack()` → use `audioTrackIndex()`
- `getSubtitleTrack()` → use `subtitleIndex()`
- `getSubtitleTracks()` → use `subtitles()`
- `setAudioTrack(id)` → use `audioTrack(index)`
- `setSubtitleTrack(id)` → use `subtitle(index)`
- `setQuality(id)` → use `quality(index)`
- `getActualQualityLabel()` → not exposed; no equivalent; quality label is in `qualityLevels()[index].label`
- `getAutoSkipChapters()` / `setAutoSkipChapters()` → not in video-player API at any version (was a UI-layer concept in old cast receiver)
- `getCurrentChapter()` with no args → shim exists but now requires `currentTime: number`; zero-arg call returns `undefined`

**`PlaylistItem` shape**
- Fields `subtitle`, `backdrop`, `resumeFromMs`, `overview` are not part of the typed `PlaylistItem` interface. These are application-level extensions that consumers add via the generic `T` parameter on `NMPlayer<T>`. The cast player's `playlistItem()` call relies on these fields being present — they will be if the playlist was loaded with items that include them, but TypeScript won't see them without the generic.

---

## [0.6.10] — baseline (cast-player pin)

Last 0.x release before the 1.0 rewrite. See git history for individual 0.x changes.
