# @nomercy-entertainment/nomercy-cast-receiver

The default Google Cast web receiver for the NoMercy player trio. One small static page, plain TypeScript and the CAF receiver SDK. No framework, no NoMercy server, no login.

- **Audio:** on a device with a display, the now-playing view (cover, title, artist, album, progress) shows by default. A TV always runs a cast receiver in front of other apps, so a dark page would only hide the TV. A sender can send the view to dark and back.
- **Video:** plays full screen through CAF's own `<cast-media-player>`.
- **Audio-only Cast devices:** supported. The receiver draws nothing there.
- **Now playing follows the sender:** a `QUEUE_UPDATE` that carries new metadata for the current item updates the view in place, with no reload. Google's Default Media Receiver ignores that message.

## Use it

Serve the built folder from any HTTPS host and register its URL in the Google Cast console (see below).

```sh
yarn workspace @nomercy-entertainment/nomercy-cast-receiver run build
# the static site is in packages/cast-receiver/dist (index.html + one small bundle)
```

Open the page with `?screen=off` to start dark instead of with the now-playing view.

Then point the sender at the registered app id. A consumer uses only the published player API:

```ts
// CastSenderPlugin options
{
  chromecastAppId: '<your receiver app id>',
  screen: false, // optional: ask for a dark screen when a session starts
}

// at runtime, on the CastSenderPlugin instance
cast.screen(true);  // now-playing view on
cast.screen(false); // back to dark
```

`screen()` is a no-op without a session, and a receiver that does not know the namespace ignores it.

## Send an episode to a connected receiver

Use the same sender plugin for each entry point. Its `entryPolicy()` returns `'pre-screen'`
for local playback and `'play'` during a transfer. For an explicit Play action, call
`await cast.playOnReceiver(seconds)` once. Zero starts at the beginning. A false result
leaves the launch local. A true result means the sender took the request. Subscribe to
`cast:error` for load failures. The video and music plugins keep the local output silent.

The sender includes the playable queue and its selected index with the request. The
receiver can select the first item by its queue ID. It does not preload the queue or
join items for gapless playback. If a language was selected, the receiver prefers its
label and codec among tracks in that language. A manifest can supply the tracks at load
completion, before the receiver starts playback.

For a custom receiver, set `serverId` on the sender and supply the receiver's
`selectServer(id)` callback. Check the ID against the signed-in viewer's authorized
servers. Return true only after activation. When the callback
returns false, the load is refused. Without the callback, the load plays as sent. Keep the optional `progress.read()` and `progress.write(place)` adapter
scoped to the viewer, server and series. The place holds a zero-based `index` and
`seconds`. Set `resume: true` on the sender to restore the saved place on initial handoff.
Call `receiver.dispose()` on unmount.

## Connect a selected route

Use `await cast.connectTo(route)` for a device integration. The adapter's optional
`wake(signal)` returns true when ready. Each of three attempts has a 1.5 second limit.
The adapter's `open(signal)` supplies a `CastConnection` with the device name, transport
controls, clock and load method. Cancel pending work on abort. Register `onExit` to
distinguish leaving playback from an episode transition. Use `sender: { userId, senderId }`
to share ownership between entry points in one page. Other users and senders keep
their own targets. Without an identity the plugin owns its route alone.

Read `cast.remoteControl()` on `cast:connected` and `cast:disconnected`. It returns
the current device name and play and pause actions, or null when disconnected.
With the Media Session plugin, the browser widget shows the device in the artist
field while casting and restores the local artist on disconnect.

## Backdrop and theme color

A playlist item (or a `MediaSessionPlugin` metadata write) may carry `backdrop` (an image URL) and `themeColor` (a plain CSS color). The sender puts both in `MediaInfo.customData` on LOAD and on the in-place follow-up. The now-playing view follows the NoMercy TV player: the backdrop fills the screen from the top, and a wash made from the color (its lightness capped at 0.3) runs down to black over it. Without a backdrop the wash is solid. A backdrop that is the same URL as the cover is shown blurred and centered, because a cover is too small and square to fill a TV sharp. A `QUEUE_UPDATE` with new values changes them in place. When a value is missing or is not a plain color, the receiver keeps its dark default.

## Metadata feed

For a mix, a radio or a stream, the sender gives the receiver timed entries. The receiver applies each entry on its own media clock, so titles keep changing while the phone sleeps. The receiver never works out tracks: the sender says where each one starts and ends.

```ts
cast.feed([
  {
    at: 0, // media seconds where the entry starts
    title: 'Song A',
    artist: 'Artist A',
    album: 'Album A',
    cover: 'https://media.example.com/a.jpg',
    backdrop: 'https://media.example.com/a-back.jpg',
    themeColor: '#aa3366',
    range: { start: 0, end: 214 }, // the progress bar draws this span
    next: { title: 'Song B', cover: 'https://media.example.com/b.jpg' }, // small "Up next" line
  },
  { at: 214, title: 'Song B', range: { start: 214, end: 390 } },
]);

cast.pushLive({ title: 'Now on air', artist: 'Host' }); // a live stream: show this entry now
```

- A missing field keeps the value from the load. Without `range` the progress bar shows the media time.
- `feed()` replaces an earlier feed. A live entry stays until the next live entry, a new feed or a load of another item. A load of another item clears both.
- Without a `themeColor` (entry, load or brand accent) the receiver samples the cover on a 16 by 16 canvas and uses the dominant color. A cover without CORS headers cannot be read: the receiver keeps its default.
- While the view is lit, the block drifts a few pixels every 30 seconds and dims after 5 minutes without a change. Both stop in the dark state. `startReceiver(cast, root, { burnIn: { driftMs, dimAfterMs, driftPx } })` tunes them, `burnIn: false` turns them off.

## Branding

Pass `brand` to the cast-sender plugin. It travels in `customData.brand` on every load. The receiver shows the name and logo small in a corner, and uses `accent` when no `themeColor` is set.

```ts
{ brand: { name: 'Example FM', logoUrl: 'https://media.example.com/logo.png', accent: '#cc5500' } }
```

## Errors

A load or play failure on the receiver goes back to the sender as `{ "type": "error", "reason": "MEDIA_SRC_NOT_SUPPORTED", "code": 311 }` (`code` is CAF's detailed error code when it has one). The cast-sender plugin emits `cast:error` with `{ error, reason }`.

## Sign-in

```ts
const receiver = startReceiver(cast, root, {
  signIn: ({ credentials }) => api.signIn(credentials),
});

receiver.requestCredentials();
```

`signIn(credentials, load)` runs for a load that carries sign-in data and for each renewal. A `false`, a throw or 30 seconds of silence refuses the load with `sign-in-failed`. `requestCredentials()` asks the senders for new data. `reportError(reason, code)` tells them about a failure of your own.

## Protocol

Standard Cast messages (LOAD, play, pause, seek, volume, stop, `QUEUE_UPDATE`) are handled by CAF. One custom namespace is added:

| Namespace | Message | Effect |
|---|---|---|
| `urn:x-cast:entertainment.nomercy.player` | `{ "type": "screen", "on": true }` | now-playing view on |
| same | `{ "type": "screen", "on": false }` | back to dark |
| same | `{ "type": "feed", "entries": [...] }` | timed metadata, see above |
| same | `{ "type": "live", "entry": {...} }` | show one entry now |
| same, receiver to sender | `{ "type": "error", "reason": "...", "code": 311 }` | a load or play failure |
| same, receiver to sender | `{ "type": "credentials" }` | asks for new sign-in data |
| same | `{ "type": "credentials", "credentials": "...", "credentialsType": "..." }` | the sender's answer |

The sender's `CAST_RECEIVER_NAMESPACE` (core, `plugins/cast-sender`) and this package's `SCREEN_NAMESPACE` are the same string. A video item always uses the full-screen player, whatever the screen flag says. An item is audio when its content type starts with `audio/` or its metadata type is a music track. Anything else goes to CAF's player.

## What a web receiver can and cannot do

Sources are the Google Cast developer docs, read on 2026-11-30.

- **Custom messages work.** A receiver listens with `context.addCustomMessageListener(namespace, handler)` and the namespace must be declared in `CastReceiverOptions.customNamespaces` before `context.start()`. [Core features: custom messages](https://developers.google.com/cast/docs/web_receiver/core_features), [CastReceiverOptions](https://developers.google.com/cast/docs/reference/web_receiver/cast.framework.CastReceiverOptions).
- **A receiver cannot switch the TV on or off.** The docs list no CEC, HDMI power or screen control for a web receiver. The page is a web page on the Cast device. It can only draw black or draw content. The TV and CEC behavior belongs to the Cast device and the TV, not to this app. What "screen on" does here is switch the now-playing view on. Whether a sleeping TV wakes for a new cast session is the Cast device's own behavior: not documented in the pages above, not controlled by this receiver. `cast.framework.system.StandbyState` only reports the platform state; it does not set it. [system reference](https://developers.google.com/cast/docs/reference/web_receiver/cast.framework.system).
- **Audio-only devices.** They show no video or graphics, so the receiver must keep graphics work small, and critical information must stay on the sender. The receiver reads `DeviceCapabilities.DISPLAY_SUPPORTED` and draws nothing when it is `false`. The device also sends the HTTP header `CAST-DEVICE-CAPABILITIES: {"display_supported":false}` when it loads the page. Never send a video stream to an audio-only device. [Audio devices](https://developers.google.com/cast/docs/audio), [system.DeviceCapabilities](https://developers.google.com/cast/docs/reference/web_receiver/cast.framework.system).
- **Weak hardware.** The view uses plain elements and static gradients with no animation or blur, and redraws progress at most once per second, as the audio-device guide advises.
- **Queue updates.** `QueueUpdateRequestData` / `MessageType.QUEUE_UPDATE` is a standard message; the receiver intercepts it to refresh the view. [Queueing](https://developers.google.com/cast/docs/web_receiver/queueing), [messages reference](https://developers.google.com/cast/docs/reference/web_receiver/cast.framework.messages).

## Cast console registration (needs the owner of the Cast developer account)

[Registration docs](https://developers.google.com/cast/docs/registration)

1. Register a **Custom Receiver** application.
2. App URL: the HTTPS URL where this built folder is served. HTTP is allowed only while the app is unpublished. It cannot be `localhost`.
3. Check **Supports casting to audio-only devices**, so the app is discovered by Google Cast for audio devices.
4. Add test devices while the app is unpublished, then publish.
5. Put the new app id in `DEFAULT_CAST_RECEIVER_APP_ID` (core, `core/mixins/cast.ts`), or pass `chromecastAppId` per app.

The library receiver is registered as app id `67363BCF`, served from `https://nomercy-entertainment.github.io/nomercy-player-web/cast-receiver/`. It is the default for `transferTo('cast')` and the cast-sender plugin. A consumer with its own receiver passes `cast.receiverApplicationId` or `chromecastAppId`; `'CC1AD845'` selects Google's Default Media Receiver.

## Develop

```sh
yarn workspace @nomercy-entertainment/nomercy-cast-receiver run test
yarn workspace @nomercy-entertainment/nomercy-cast-receiver run typecheck
```

The tests mock `cast.framework`. `src/receiver.ts` is the only file that touches the SDK.
