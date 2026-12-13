// Central state registry. Synchronous granular notifications; no DOM dependency.

  'use strict';
  const slices = Object.create(null);
  const listeners = new Map();
  function register(name, initial) {
    if (Object.hasOwn(slices, name)) throw new Error('Duplicate state slice: '+name);
    const proxy = new Proxy(initial, {
      set(target, key, value) {
        const previous = target[key];
        if (Object.is(previous, value)) return true;
        if (!Reflect.set(target, key, value)) return false;
        for (const fn of listeners.get(name+'.'+String(key)) || []) fn(value, previous);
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
export const State = Object.freeze({register, subscribe, get: name => slices[name]});
