# Changelog — @nomercy-entertainment/nomercy-cast-receiver

## [Unreleased]

## [0.1.0] — 2026-12-29

### Added

- `startReceiver` takes `signIn(credentials, load)` and returns `requestCredentials()` and `reportError(reason, code)`, the names the Android TV receiver uses. A load whose sign-in fails is refused with `sign-in-failed`.
- The receiver tells the senders that the tracks and the speed can be changed.

### Fixed

- A cast session stays right when answers are late or lost.
- The page title names no app.
