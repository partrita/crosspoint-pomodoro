import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const PAYLOAD = path.join(ROOT, 'pomodoro.crosspoint-plugin');

function loadCore() {
  const sandbox = { globalThis: {}, console, Date, Math, JSON, Number, String, Array, Object };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(PAYLOAD, 'plugin.js'), 'utf8'), sandbox);
  return sandbox.PomodoroCore;
}

test('payload follows the Plugin Hub manifest contract', () => {
  const dirs = fs.readdirSync(ROOT, { withFileTypes: true }).filter(
    (d) => d.isDirectory() && d.name.endsWith('.crosspoint-plugin')
  );
  assert.equal(dirs.length, 1);
  assert.equal(dirs[0].name, 'pomodoro.crosspoint-plugin');

  const manifest = JSON.parse(fs.readFileSync(path.join(PAYLOAD, 'manifest.json'), 'utf8'));
  assert.equal(manifest.name, 'pomodoro');
  assert.match(manifest.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.ok(manifest.files.includes('manifest.json'));
  assert.ok(manifest.files.includes('plugin.js') || manifest.files.includes('device.json'));

  for (const file of manifest.files) {
    assert.ok(!path.isAbsolute(file) && !file.includes('\\') && !file.split('/').includes('..'));
    assert.ok(fs.existsSync(path.join(PAYLOAD, file)), `missing installed file: ${file}`);
  }
  assert.equal(manifest.mount, 'settings');
});

test('phase cycle inserts a long break after the fourth focus', () => {
  const { nextPhase } = loadCore();
  assert.equal(nextPhase('focus', 1), 'short');
  assert.equal(nextPhase('focus', 3), 'short');
  assert.equal(nextPhase('focus', 4), 'long');
  assert.equal(nextPhase('focus', 8), 'long');
  assert.equal(nextPhase('short', 4), 'focus');
});

test('formatTime clamps negatives and pads', () => {
  const { formatTime } = loadCore();
  assert.equal(formatTime(0), '00:00');
  assert.equal(formatTime(-5000), '00:00');
  assert.equal(formatTime(1500), '00:02');
  assert.equal(formatTime(25 * 60_000), '25:00');
});

test('tick uses wall-clock deadline and auto-advances', () => {
  const { DURATIONS, tick, remainingMs } = loadCore();
  const state = { phase: 'focus', status: 'running', remaining: DURATIONS.focus, deadline: 1000, completedFocus: 0 };
  assert.equal(tick(state, 500), false);
  assert.equal(remainingMs(state, 500), 500);
  assert.equal(tick(state, 1000), true);
  assert.equal(state.phase, 'short');
  assert.equal(state.status, 'idle');
  assert.equal(state.completedFocus, 1);
  assert.equal(state.remaining, DURATIONS.short);
});

test('loadState rejects corrupt or unknown stored data', () => {
  const { loadState } = loadCore();
  const mem = new Map();
  const storage = { getItem: (k) => mem.get(k) ?? null };
  assert.equal(loadState(storage), null);
  mem.set('crosspoint.pomodoro.state.v1', '{bad json');
  assert.equal(loadState(storage), null);
  mem.set('crosspoint.pomodoro.state.v1', JSON.stringify({ phase: 'bogus', status: 'idle', deadline: 0, completedFocus: 0 }));
  assert.equal(loadState(storage), null);
  mem.set('crosspoint.pomodoro.state.v1', JSON.stringify({ phase: 'focus', status: 'idle', deadline: 0, completedFocus: 0 }));
  assert.deepEqual(loadState(storage), { phase: 'focus', status: 'idle', deadline: 0, completedFocus: 0 });
});

test('plugin registers with CrossPoint.registerPlugin and avoids innerHTML', () => {
  const src = fs.readFileSync(path.join(PAYLOAD, 'plugin.js'), 'utf8');
  assert.ok(!/\.innerHTML\s*=/.test(src));
  assert.ok(!/\bfetch\s*\(/.test(src));
  assert.ok(!/AudioContext/.test(src));
  assert.ok(src.includes('pomodoro-banner'));
  const sandbox = { globalThis: {}, console, Date, Math, JSON, Number, String, Array, Object };
  sandbox.globalThis = sandbox;
  let registered = null;
  sandbox.CrossPoint = { registerPlugin: (fn) => { registered = fn; } };
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  assert.equal(typeof registered, 'function');
});

test('phase completion shows a visible banner instead of playing audio', () => {
  const src = fs.readFileSync(path.join(PAYLOAD, 'plugin.js'), 'utf8');
  let now = 1_000_000;
  function makeEl(tag) {
    return {
      tagName: tag, className: '', textContent: '', value: 0, max: 0, children: [], listeners: {},
      append(...n) { this.children.push(...n); },
      appendChild(n) { this.children.push(n); },
      replaceChildren(...n) { this.children = n; },
      addEventListener(name, fn) { (this.listeners[name] ||= []).push(fn); },
    };
  }
  const head = makeEl('head');
  const container = makeEl('div');
  const mem = new Map();
  const sandbox = {
    document: {
      createElement: makeEl,
      getElementById: (id) => head.children.find((n) => n.id === id) ?? null,
      head, title: '',
    },
    localStorage: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) },
    Date: { now: () => now },
    Math, JSON, Number, String, Array, Object,
    setInterval: (fn) => { sandbox.tickFn = fn; return 1; }, setTimeout: () => 1, console,
  };
  sandbox.globalThis = sandbox;
  sandbox.CrossPoint = { registerPlugin: (fn) => { sandbox.mounted = fn; } };
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);

  sandbox.mounted(container, { name: 'pomodoro' });
  const card = container.children[0];
  const banner = card.children[0];
  assert.equal(banner.className, 'pomodoro-banner');

  const toggle = card.children[5].children[0];
  toggle.listeners.click.forEach((fn) => fn());
  now += 25 * 60_000;
  sandbox.tickFn();
  assert.match(banner.className, /show/);
  assert.match(banner.textContent, /Focus complete/);
  assert.match(sandbox.document.title, /^! /);

  toggle.listeners.click.forEach((fn) => fn());
  sandbox.tickFn();
  assert.equal(banner.className, 'pomodoro-banner');
});
