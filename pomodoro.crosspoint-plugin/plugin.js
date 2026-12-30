// Pomodoro Timer for CrossPoint e-readers.
// Runs in the device WebUI (no sandbox): no network calls, no innerHTML, no stored secrets.
(function (root) {
  'use strict';

  const MINUTE = 60_000;
  const DURATIONS = { focus: 25 * MINUTE, short: 5 * MINUTE, long: 15 * MINUTE };
  const LABELS = { focus: 'Focus', short: 'Short break', long: 'Long break' };
  const CYCLE = 4;
  const STORAGE_KEY = 'crosspoint.pomodoro.state.v1';

  function nextPhase(phase, completedFocus) {
    if (phase !== 'focus') return 'focus';
    return completedFocus > 0 && completedFocus % CYCLE === 0 ? 'long' : 'short';
  }

  function formatTime(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function loadState(storage) {
    try {
      const raw = storage && storage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!DURATIONS[s.phase] || !['idle', 'running', 'paused'].includes(s.status)) return null;
      if (typeof s.deadline !== 'number' || !Number.isFinite(s.deadline)) return null;
      if (!Number.isInteger(s.completedFocus) || s.completedFocus < 0) return null;
      return s;
    } catch (_) {
      return null;
    }
  }

  function saveState(storage, state) {
    try {
      if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Storage may be full or disabled; the timer still works in memory.
    }
  }

  function remainingMs(state, now) {
    return state.status === 'running' ? Math.max(0, state.deadline - now) : state.remaining;
  }

  // Applies elapsed time; returns true when a phase just finished.
  function tick(state, now) {
    if (state.status !== 'running') return false;
    if (now < state.deadline) {
      state.remaining = state.deadline - now;
      return false;
    }
    const wasFocus = state.phase === 'focus';
    state.completedFocus += wasFocus ? 1 : 0;
    state.phase = nextPhase(state.phase, state.completedFocus);
    state.remaining = DURATIONS[state.phase];
    state.deadline = 0;
    state.status = 'idle';
    return true;
  }

  function chime() {
    try {
      const Ctx = root.AudioContext || root.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const notes = [660, 880, 660];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + i * 0.18;
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
      setTimeout(() => ctx.close(), 900);
    } catch (_) {
      // Audio is optional; e-readers may have no audio output.
    }
  }

  function mount(container, api) {
    const storage = root.localStorage;
    let state = loadState(storage) || {
      phase: 'focus',
      status: 'idle',
      remaining: DURATIONS.focus,
      deadline: 0,
      completedFocus: 0,
    };

    if (state.status === 'running' && tick(state, Date.now())) chime();
    else if (state.status === 'running') state.remaining = state.deadline - Date.now();

    function el(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }

    const card = el('div', 'pomodoro');
    const phase = el('div', 'pomodoro-phase');
    const clock = el('div', 'pomodoro-clock');
    const progress = el('progress', 'pomodoro-progress');
    progress.max = 1;
    const status = el('div', 'pomodoro-status');
    const controls = el('div', 'pomodoro-controls');
    const toggle = el('button', 'pomodoro-toggle');
    const reset = el('button', 'pomodoro-reset', 'Reset');
    const skip = el('button', 'pomodoro-skip', 'Skip');
    const dots = el('div', 'pomodoro-dots');

    controls.append(toggle, reset, skip);
    card.append(phase, clock, progress, status, controls, dots);
    container.replaceChildren(card);

    const style = document.createElement('style');
    style.id = 'pomodoro-plugin-style';
    style.textContent = [
      '.pomodoro{max-width:420px;margin:1em auto;font-family:system-ui,sans-serif;color:#000;text-align:center}',
      '.pomodoro-phase{font-size:1.1rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase}',
      '.pomodoro-clock{font-size:4.5rem;font-weight:700;font-variant-numeric:tabular-nums;line-height:1.2;margin:.15em 0}',
      '.pomodoro-progress{display:block;width:100%;height:10px;accent-color:#000}',
      '.pomodoro-status{margin:.7em 0;font-size:.9rem}',
      '.pomodoro-controls{display:flex;gap:.5em;justify-content:center;margin:.8em 0}',
      '.pomodoro-controls button{min-width:5.5em;padding:.55em .8em;font-size:1rem;border:2px solid #000;background:#fff;color:#000;cursor:pointer}',
      '.pomodoro-controls button:active{background:#000;color:#fff}',
      '.pomodoro-dots{display:flex;gap:.45em;justify-content:center;margin-top:.6em}',
      '.pomodoro-dots span{width:10px;height:10px;border:1.5px solid #000;border-radius:50%}',
      '.pomodoro-dots span.done{background:#000}',
    ].join('\n');
    if (!document.getElementById('pomodoro-plugin-style')) document.head.appendChild(style);

    function render(now) {
      const left = remainingMs(state, now);
      const finished = tick(state, now);
      if (finished) {
        chime();
        state.status = 'running';
        state.deadline = now + DURATIONS[state.phase];
        state.remaining = DURATIONS[state.phase];
      }
      const remaining = remainingMs(state, now);
      const total = DURATIONS[state.phase];
      phase.textContent = LABELS[state.phase];
      clock.textContent = formatTime(remaining);
      progress.value = Math.max(0, Math.min(1, 1 - remaining / total));
      toggle.textContent = state.status === 'running' ? 'Pause' : 'Start';
      status.textContent = state.status === 'running' ? 'Focus on your book.' : state.status === 'paused' ? 'Paused' : 'Ready when you are.';
      const inCycle = state.completedFocus % CYCLE;
      dots.replaceChildren(...Array.from({ length: CYCLE }, (_, i) => el('span', i < inCycle ? 'done' : '')));
      document.title = formatTime(remaining) + ' · ' + LABELS[state.phase];
      saveState(storage, state);
      return left;
    }

    function startOrPause() {
      const now = Date.now();
      if (state.status === 'running') {
        state.remaining = Math.max(0, state.deadline - now);
        state.deadline = 0;
        state.status = 'paused';
      } else {
        state.deadline = now + state.remaining;
        state.status = 'running';
      }
      render(now);
    }

    function resetTimer() {
      state.status = 'idle';
      state.deadline = 0;
      state.remaining = DURATIONS[state.phase];
      render(Date.now());
    }

    function skipTimer() {
      const now = Date.now();
      state.status = 'running';
      state.deadline = now - 1;
      tick(state, now);
      render(now);
    }

    toggle.addEventListener('click', startOrPause);
    reset.addEventListener('click', resetTimer);
    skip.addEventListener('click', skipTimer);

    render(Date.now());
    setInterval(() => render(Date.now()), 250);
  }

  root.PomodoroCore = { DURATIONS, nextPhase, formatTime, loadState, saveState, remainingMs, tick, STORAGE_KEY };
  root.PomodoroMount = mount;

  if (typeof root.CrossPoint !== 'undefined' && typeof root.CrossPoint.registerPlugin === 'function') {
    root.CrossPoint.registerPlugin(mount);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
