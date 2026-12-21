import { describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import { DEFAULT_TITLE, formatTitle } from './pageTitle';

describe('formatTitle', () => {
  it('puts the page name before the site name', () => {
    expect(formatTitle('Load balancing')).toBe('Load balancing · SystemSense');
  });

  it('falls back to the site-wide title without a page name', () => {
    expect(formatTitle()).toBe(DEFAULT_TITLE);
    expect(formatTitle('')).toBe(DEFAULT_TITLE);
    expect(formatTitle('   ')).toBe(DEFAULT_TITLE);
  });

  it('matches the title in index.html', () => {
    expect(indexHtml).toContain(`<title>${DEFAULT_TITLE}</title>`);
  });
});
