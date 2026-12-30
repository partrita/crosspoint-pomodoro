# Pomodoro Timer

A simple Pomodoro timer for CrossPoint e-readers — **Xteink X3, X4, X4 Pro**.

- **Focus**: 25 minutes
- **Short break**: 5 minutes
- **Long break**: 15 minutes, after every 4 focus sessions
- **Start / Pause / Reset / Skip**, with a high-contrast on-screen banner and tab-title alert when a phase ends (no audio needed — e-readers have no speakers)
- Survives a page reload while the browser page stays open

## Install

Install from Plugin Hub (`Settings → Plugins`), or manually copy `pomodoro.crosspoint-plugin/`
to `/.crosspoint/plugins/pomodoro/` (or `/plugins/pomodoro/`) on your SD card, then enable
**Settings → Connectivity → Plugins** on the reader.

Open the **Plugins** item on the home screen and select **Pomodoro Timer** in a browser
on your phone or computer. Keep the page open while the timer runs.

## Notes

The timer runs in the browser WebUI, not on the reader's MCU. It uses the device clock and
stores progress in the browser's `localStorage`; clearing browser data resets the session.
No network access, no accounts, no SD-card writes.
