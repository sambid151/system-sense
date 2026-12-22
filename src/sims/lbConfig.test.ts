/**
 * Saved load-balancer settings are read from localStorage, which anyone can edit. `servers` sizes an array and `rate`
 * sets how many requests a tick processes, so an out-of-range value must never get as far as the model.
 */
import { describe, expect, it } from 'vitest';
import { createLbState, DEFAULT_CONFIG, parseConfig, type LbConfig } from './lbModel';

const text = (value: unknown) => JSON.stringify(value);

describe('saved load balancer settings', () => {
  it('keeps valid saved settings exactly', () => {
    const saved: LbConfig = { algorithm: 'least-conn', servers: 6, rate: 80, capacity: 5, slowServer: true, healthChecks: false };
    expect(parseConfig(text(saved))).toEqual(saved);
    const low: LbConfig = { algorithm: 'two-choices', servers: 2, rate: 5, capacity: 25, slowServer: false, healthChecks: true };
    expect(parseConfig(text(low))).toEqual(low);
  });

  it('uses the defaults when nothing is saved or the text is not JSON', () => {
    expect(parseConfig(null)).toEqual(DEFAULT_CONFIG);
    expect(parseConfig('')).toEqual(DEFAULT_CONFIG);
    expect(parseConfig('{not json')).toEqual(DEFAULT_CONFIG);
    expect(parseConfig('{"servers":')).toEqual(DEFAULT_CONFIG);
  });

  it('uses the defaults when the saved value is not an object', () => {
    for (const value of ['null', '[1,2,3]', '"servers"', '7', 'true']) expect(parseConfig(value)).toEqual(DEFAULT_CONFIG);
  });

  it('fills in missing fields and keeps the ones that are there', () => {
    expect(parseConfig(text({ servers: 5 }))).toEqual({ ...DEFAULT_CONFIG, servers: 5 });
    expect(parseConfig(text({ algorithm: 'random', healthChecks: false }))).toEqual({ ...DEFAULT_CONFIG, algorithm: 'random', healthChecks: false });
  });

  it('replaces a value of the wrong type, field by field', () => {
    const wrong = { algorithm: 3, servers: '5', rate: null, capacity: [10], slowServer: 'yes', healthChecks: 0 };
    expect(parseConfig(text(wrong))).toEqual(DEFAULT_CONFIG);
    expect(parseConfig(text({ ...wrong, servers: 3 }))).toEqual({ ...DEFAULT_CONFIG, servers: 3 });
  });

  it('refuses an algorithm that is not one of the four', () => {
    expect(parseConfig(text({ algorithm: 'weighted', servers: 3 }))).toEqual({ ...DEFAULT_CONFIG, servers: 3 });
    expect(parseConfig(text({ algorithm: '__proto__' })).algorithm).toBe(DEFAULT_CONFIG.algorithm);
  });

  it('refuses server counts outside what the control allows', () => {
    for (const servers of [-1, 0, 1, 7, 100, 1.5, 2.9, -0.5]) expect(parseConfig(text({ servers })).servers).toBe(DEFAULT_CONFIG.servers);
  });

  it('refuses extremely large values, so they never size an array or set the work of a tick', () => {
    for (const huge of [1e9, 4294967295, 4294967296, 2 ** 53, Number.MAX_SAFE_INTEGER, 1e308]) {
      const config = parseConfig(text({ servers: huge, rate: huge, capacity: huge }));
      expect(config.servers).toBe(DEFAULT_CONFIG.servers);
      expect(config.rate).toBe(DEFAULT_CONFIG.rate);
      expect(config.capacity).toBe(DEFAULT_CONFIG.capacity);
      // What the lab would build from it: a handful of servers, not a billion.
      expect(createLbState(config.servers).servers.length).toBeLessThanOrEqual(6);
    }
  });

  it('turns numbers JSON cannot hold into defaults', () => {
    // 1e999 overflows to Infinity when parsed; NaN and Infinity cannot be written at all, so they arrive as null.
    const config = parseConfig('{"servers":1e999,"rate":-1e999,"capacity":null}');
    expect(config).toEqual(DEFAULT_CONFIG);
  });

  it('refuses rate and capacity outside what their controls allow', () => {
    for (const rate of [0, 4, 81, -10, 28.5]) expect(parseConfig(text({ rate })).rate).toBe(DEFAULT_CONFIG.rate);
    for (const capacity of [0, 4, 26, -3, 10.5]) expect(parseConfig(text({ capacity })).capacity).toBe(DEFAULT_CONFIG.capacity);
  });

  it('returns a fresh object each time, so the defaults cannot be changed by a caller', () => {
    const a = parseConfig(null);
    a.servers = 6;
    expect(parseConfig(null).servers).toBe(DEFAULT_CONFIG.servers);
    expect(DEFAULT_CONFIG.servers).toBe(4);
  });
});
