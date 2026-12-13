// Central state registry. Synchronous granular notifications; no DOM dependency.

  'use strict';
  const slices = Object.create(null);
  const listeners = new Map();
  const views = new WeakMap();
  function readonly(value) {
    if (!value || typeof value !== 'object') return value;
    const proto = Object.getPrototypeOf(value);
    if (!Array.isArray(value) && proto !== Object.prototype && proto !== null) throw new TypeError('State views require plain data');
    if (views.has(value)) return views.get(value);
    const reject = () => { throw new TypeError('Read-only state view'); };
    const view = new Proxy(value, {
      get(target,key,receiver) { return readonly(Reflect.get(target,key,receiver)); },
      getOwnPropertyDescriptor(target,key) {
        const d = Reflect.getOwnPropertyDescriptor(target,key);
        if (d && 'value' in d && d.configurable) d.value = readonly(d.value);
        return d;
      },
      set:reject, deleteProperty:reject, defineProperty:reject, setPrototypeOf:reject, preventExtensions:reject
    });
    views.set(value,view); return view;
  }
  function update(name, key, value) {
    const slice = slices[name];
    if (!slice || !Object.hasOwn(slice,key)) throw new Error('Unknown state field: '+name+'.'+key);
    slice[key] = value;
  }
  let depth = 0, flushing = false;
  const pending = new Map();
  function flush() {
    if (depth || flushing) return;
    flushing = true;
    try {
      while (pending.size) {
        const changes = [...pending];
        pending.clear();
        for (const [path, change] of changes) {
          if (Object.is(change.previous, change.value)) continue;
          for (const fn of [...(listeners.get(path) || [])]) fn(readonly(change.value), readonly(change.previous));
        }
      }
    } finally { flushing = false; }
  }
  function notify(path, value, previous) {
    const existing = pending.get(path);
    pending.set(path, {value, previous: existing ? existing.previous : previous});
    flush();
  }
  // Synchronous notification batching, not rollback or an async transaction.
  function batch(fn) {
    if (typeof fn !== 'function') throw new TypeError('Batch requires a function');
    depth++;
    try { return fn(); }
    finally { depth--; flush(); }
  }
  // Component-owned subscription scope. Disposal is idempotent.
  function scope() {
    const disposers = new Set();
    let disposed = false;
    return Object.freeze({
      subscribe(name, key, fn) {
        if (disposed) throw new Error('Subscription scope disposed');
        if (typeof fn !== 'function') throw new TypeError('Subscriber must be a function');
        // Unique wrapper keeps identical callbacks independently owned.
        const unsubscribe = subscribe(name, key, (...args) => fn(...args));
        const stop = () => { unsubscribe(); disposers.delete(stop); };
        disposers.add(stop);
        return stop;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        for (const stop of [...disposers]) stop();
      }
    });
  }
  function register(name, initial) {
    if (Object.hasOwn(slices, name)) throw new Error('Duplicate state slice: '+name);
    const proxy = new Proxy(initial, {
      set(target, key, value) {
        const previous = target[key];
        if (Object.is(previous, value)) return true;
        if (!Reflect.set(target, key, value)) return false;
        notify(name+'.'+String(key), value, previous);
        return true;
      }
    });
    slices[name] = proxy;
    return proxy;
  }
  function subscribe(name, key, fn) {
    const path = name+'.'+key;
    if (!listeners.has(path)) listeners.set(path, new Set());
    if (typeof fn !== 'function') throw new TypeError('Subscriber must be a function');
    const set = listeners.get(path);
    set.add(fn);
    return () => { set.delete(fn); if (!set.size && listeners.get(path) === set) listeners.delete(path); };
  }
export const State = Object.freeze({register, subscribe, batch, scope, update, get: name => readonly(slices[name])});
