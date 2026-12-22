import { describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import { resolveDark } from './theme';

describe('resolveDark', () => {
  it('follows the system setting when nothing is saved', () => {
    expect(resolveDark(null, true)).toBe(true);
    expect(resolveDark(null, false)).toBe(false);
  });

  it('lets a saved choice win over the system setting', () => {
    expect(resolveDark('light', true)).toBe(false);
    expect(resolveDark('dark', false)).toBe(true);
  });

  it('ignores an unrecognised saved value', () => {
    expect(resolveDark('sepia', true)).toBe(true);
    expect(resolveDark('', false)).toBe(false);
  });
});

describe('index.html theme script', () => {
  it('reads the same storage key and system query as the app', () => {
    expect(indexHtml).toContain("localStorage.getItem('systemsense:theme')");
    expect(indexHtml).toContain('(prefers-color-scheme: dark)');
  });
});
