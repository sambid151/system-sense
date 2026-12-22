import { describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import { resolveDark } from './theme';

describe('resolveDark', () => {
  it('is light when nothing is saved', () => {
    expect(resolveDark(null)).toBe(false);
  });

  it('keeps a saved choice', () => {
    expect(resolveDark('light')).toBe(false);
    expect(resolveDark('dark')).toBe(true);
  });

  it('falls back to light for an unrecognised saved value', () => {
    expect(resolveDark('sepia')).toBe(false);
    expect(resolveDark('')).toBe(false);
    expect(resolveDark('Dark')).toBe(false);
  });
});

describe('index.html theme script', () => {
  it('reads the same storage key as the app', () => {
    expect(indexHtml).toContain("localStorage.getItem('systemsense:theme')");
  });

  it('adds the dark class only for a saved dark choice and ignores the system setting', () => {
    expect(indexHtml).toContain("saved === 'dark'");
    expect(indexHtml).not.toContain('prefers-color-scheme');
    expect(indexHtml).not.toContain('matchMedia');
  });
});
