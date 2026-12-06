const fs = require('fs');
const path = require('path');
const vm = require('vm');

const file = process.argv[2];
const code = fs.readFileSync(file, 'utf8');

function makeEl(name) {
  const el = {
    tagName: (name || 'div').toUpperCase(),
    nodeType: 1,
    style: { setProperty() {}, removeProperty() {}, getPropertyValue() { return ''; } },
    dataset: {},
    children: [],
    childNodes: [],
    parentElement: null,
    classList: { add() {}, remove() {}, contains() { return false; }, toggle() {} },
    attributes: {},
    textContent: '',
    isConnected: true,
    clientHeight: 800,
    clientWidth: 1000,
    scrollHeight: 2000,
    scrollTop: 0,
    getBoundingClientRect() {
      return { top: 0, left: 0, right: 1000, bottom: 800, width: 1000, height: 800, x: 0, y: 0 };
    },
    getAttribute() { return null; },
    setAttribute() {},
    removeAttribute() {},
    hasAttribute() { return false; },
    querySelector() { return makeEl(); },
    querySelectorAll() { return []; },
    closest() { return makeEl(); },
    contains() { return false; },
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { return c; },
    remove() {},
    insertBefore(c) { return c; },
    addEventListener() {},
    removeEventListener() {},
    focus() {},
    matches() { return false; },
    attachShadow() { return makeEl(); },
  };
  el.firstChild = null;
  el.firstElementChild = null;
  return el;
}

const doc = {
  documentElement: makeEl('html'),
  body: makeEl('body'),
  head: makeEl('head'),
  createElement: (t) => makeEl(t),
  createTextNode: (t) => ({ nodeType: 3, textContent: t }),
  createDocumentFragment: () => makeEl('fragment'),
  querySelector: () => makeEl(),
  querySelectorAll: () => [],
  getElementById: () => null,
  addEventListener() {},
  removeEventListener() {},
  readyState: 'complete',
  fonts: { ready: Promise.resolve() },
};

const win = {
  document: doc,
  location: { href: 'http://127.0.0.1/app', origin: 'http://127.0.0.1' },
  navigator: { userAgent: 'node', language: 'zh-CN', languages: ['zh-CN'] },
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent() { return true },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
  getComputedStyle: () => ({ getPropertyValue: () => '', position: 'static', overflowY: 'auto' }),
  requestAnimationFrame: (cb) => setTimeout(() => cb(0), 0),
  cancelAnimationFrame: () => {},
  setTimeout, clearTimeout, setInterval() { return 0; }, clearInterval() {},
  ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
  MutationObserver: class { observe() {} disconnect() {} },
  IntersectionObserver: class { observe() {} disconnect() {} },
  CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d; } },
  Event: class { constructor(t) { this.type = t; } },
  HTMLElement: class {},
  Element: class {},
  Node: class {},
  localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  performance: { now: () => Date.now() },
  __ModuleLoader__: {
    load(mod) {
      global.__loaded = mod;
    },
  },
};

const React = {
  createElement: (...args) => ({ type: args[0], props: args[1] || {}, children: args.slice(2) }),
  Fragment: 'Fragment',
  useState: (v) => [v, () => {}],
  useEffect: () => {},
  useMemo: (f) => f(),
  useRef: (v) => ({ current: v }),
  useCallback: (f) => f,
  Component: class { constructor(p) { this.props = p; } setState() {} forceUpdate() {} render() { return null; } },
  PureComponent: class { constructor(p) { this.props = p; } setState() {} render() { return null; } },
  Children: { map: (c, f) => (Array.isArray(c) ? c.map(f) : []), toArray: (c) => (Array.isArray(c) ? c : []) },
};
const ReactDOM = {
  createRoot: () => ({ render() {}, unmount() {} }),
  createPortal: (c) => c,
  render: () => {},
  flushSync: (f) => f(),
};

const sandbox = {
  window: win,
  document: doc,
  globalThis: null,
  console,
  setTimeout, clearTimeout, setInterval, clearInterval,
  requestAnimationFrame: win.requestAnimationFrame,
  cancelAnimationFrame: win.cancelAnimationFrame,
  getComputedStyle: win.getComputedStyle,
  matchMedia: win.matchMedia,
  ResizeObserver: win.ResizeObserver,
  MutationObserver: win.MutationObserver,
  IntersectionObserver: win.IntersectionObserver,
  localStorage: win.localStorage,
  performance: win.performance,
  React,
  ReactDOM,
  navigator: win.navigator,
  CustomEvent: win.CustomEvent,
  Event: win.Event,
  Symbol, Promise, Math, Date, JSON, Object, Array, String, Number, Boolean, Error, RegExp, Map, Set, WeakMap, WeakSet, parseInt, parseFloat, isNaN, encodeURIComponent, decodeURIComponent, Error,
};
sandbox.globalThis = sandbox;
sandbox.window.window = win;

vm.createContext(sandbox);

let failed = false;
try {
  vm.runInContext(code, sandbox, { filename: path.basename(file), timeout: 20000 });
} catch (err) {
  failed = true;
  console.log('MODULE INIT THREW:', err && err.stack ? err.stack.split('\n').slice(0, 6).join('\n') : err);
}

if (!failed) {
  if (!global.__loaded && !sandbox.__loaded) {
    console.log('module was not registered through __ModuleLoader__');
  } else {
    const mod = global.__loaded || sandbox.__loaded;
    console.log('registered id:', mod.id);
    try {
      const host = {
        apply(ctx) {
          return ctx;
        },
        inject() {
          return [];
        },
        name: 'probe',
      };
      const client = mod.factory((name) => {
        if (name === 'react') return React;
        if (name === 'react-dom') return ReactDOM;
        if (name === 'react-dom/client') return ReactDOM;
        throw new Error('unexpected require: ' + name);
      });
      console.log('factory ok, exports:', client ? Object.keys(client).join(',') : 'null');
      if (client && typeof client.apply === 'function') {
        const fakeCtx = {
          effect() { return () => {}; },
          on() { return () => {}; },
          inject() { return []; },
          logger: () => ({ info() {}, warn() {}, error() {}, debug() {} }),
          slots: { inject() { return () => {}; }, register() { return () => {}; }, provide() {} },
          setInterval,
          setTimeout,
        };
        client.apply(fakeCtx);
        console.log('apply ok');
      }
    } catch (err) {
      failed = true;
      console.log('FACTORY/APPLY THREW:', err && err.stack ? err.stack.split('\n').slice(0, 8).join('\n') : err);
    }
  }
}

process.exit(failed ? 1 : 0);

