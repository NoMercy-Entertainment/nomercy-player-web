# Cross-origin ASS timing

Run from `packages/video-player` with the core package built and the matching
libass worker staged. The probe runs in Playwright. Only the test page loads it.
It starts a second loopback server and closes it after each case.

Provide six-second clips named `e2e/media/{h264,hevc,av1}/sample.mp4` and
`stream.m3u8` with their segments in the same directory. Use an authorised
video excerpt to reproduce a visible problem. Keep private media out of Git.
For a synthetic comparison the following Bash commands generate a moving
pattern. Use a fresh media directory. FFmpeg needs the specified encoders.

```bash
for codec in h264 hevc av1
do
  case "$codec" in
    h264) options=(-c:v libx264 -preset veryfast) ;;
    hevc) options=(-c:v libx265 -preset ultrafast -x265-params pools=1:frame-threads=1 -tag:v hvc1) ;;
    av1) options=(-c:v libaom-av1 -cpu-used 8 -row-mt 1) ;;
  esac
  dir="e2e/media/$codec"
  mkdir -p "$dir"
  ffmpeg -nostdin -n -f lavfi -i testsrc2=size=640x360:rate=24:duration=6 \
    -pix_fmt yuv420p -g 24 -bf 0 "${options[@]}" -threads 2 -movflags +faststart "$dir/sample.mp4"
  ffmpeg -nostdin -n -i "$dir/sample.mp4" -c copy -f hls -hls_segment_type fmp4 \
    -hls_time 1 -hls_playlist_type vod "$dir/stream.m3u8"
done
ASS_TIMING=h264,hevc,av1 yarn run -T playwright test e2e/ass-latency.spec.ts \
  --browser=chromium --workers=1 --retries=0 --reporter=list
```

Repeat with Firefox and WebKit. Record unsupported codecs separately and
include the tested browser version and platform. Set `ASS_TIMING` to a
comma-separated list of the codecs under test. Without this variable the
normal Playwright suite does not start the measurement.

Each completed case writes `timing.json` in its Playwright output directory.
Keep the files before running another suite. The probe records browser frame
callbacks, gaps in presentedFrames, the media time, expected display time
and the end of the matching mask draw. The ASS cue moves for six seconds.

Observation starts before selecting the track. A callback can refer to a
mask already painted while paused. The probe records `reused` with its original
draw time only if a nonempty mask for that exact media time is still present.
Clearing or resizing the surface invalidates it. Reused callbacks count toward
coverage. Only new draws count toward `changed` and the delay statistics.

For each callback, compare `callbackMs` (browser timestamp) with `expectedMs`.
The interval from `renderStartMs` to `paintedMs` includes the renderer call
and mask draw. A reused mask can predate the callback.

The delay in milliseconds is paintedMs minus expectedMs. Positive values
count toward late, and values greater than the median animation frame interval
count toward beyondRefresh. Both the p95 and maximum are signed delays.
The test fails on missing mask results or any update beyond one refresh.
Sequence gaps are reported separately because those frames have no callback
timestamp to match. A failed load is not a timing result.

This measures JavaScript draw completion. It cannot determine when pixels
actually reached a monitor. Pair a suspected visible fault with an external
recording, the browser, codec, delivery format and per-frame output.
