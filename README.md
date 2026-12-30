# Pomodoro Timer for CrossPoint

[![GitHub Release](https://img.shields.io/github/v/release/partrita/crosspoint-pomodoro)](https://github.com/partrita/crosspoint-pomodoro/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![crosspoint-plugin](https://img.shields.io/badge/topic-crosspoint--plugin-blue)](https://github.com/topics/crosspoint-plugin)

**English** | [한국어](README_ko.md)

A Pomodoro timer plugin for CrossPoint e-readers — **Xteink X3, X4, X4 Pro**.
25 minutes of focus, 5 minutes of rest, a 15-minute long break every 4 sessions.

Works as a browser WebUI plugin (`plugin.js`): open the plugin page in your phone or computer
browser and keep it open while the timer runs. No firmware rebuild, no account, no network calls.

## Install via Plugin Hub

The plugin is published on CrossPoint Plugin Hub. On the reader:
**Settings → Connectivity → Plugins** → **Plugins** on the home screen → install **Pomodoro Timer**.

## Manual install (SD card)

Copy the `pomodoro.crosspoint-plugin/` folder to your SD card as one of:

- `/.crosspoint/plugins/pomodoro/` (highest priority)
- `/plugins/pomodoro/`

Then enable **Settings → Connectivity → Plugins** and open **Plugins** from the home screen.

## Behavior

| Phase | Duration |
| --- | --- |
| Focus | 25 min |
| Short break | 5 min |
| Long break (after every 4th focus) | 15 min |

- Start / Pause / Reset / Skip, with a high-contrast on-screen banner and tab-title alert when a phase ends (no audio — e-readers have no speakers).
- Deadlines use the device clock (`Date.now()`), so browser throttling does not drift.
- State is saved in `localStorage` and restored when the page reloads.
- High-contrast, black-and-white layout suited to e-ink screens.
- DOM updates use `textContent` only; no `innerHTML`, no external scripts, no network requests.

## Development

```bash
node --check pomodoro.crosspoint-plugin/plugin.js
node --test tests/*.mjs
```

The installable payload is `pomodoro.crosspoint-plugin/`; tests and docs stay outside it per
the [Plugin Hub contract](https://github.com/crosspoint-reader/crosspoint-plugin-hub/blob/main/PLUGIN_HUB_CONTRACT.md).

## License

MIT — see [LICENSE](LICENSE).
