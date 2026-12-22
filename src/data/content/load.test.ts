import { describe, expect, it } from 'vitest';
import { loadModuleContent } from './load';

describe('loadModuleContent', () => {
  it('shares one request between callers and returns the same content afterwards', async () => {
    const first = loadModuleContent('observability');
    const second = loadModuleContent('observability');
    expect(second).toBe(first);
    const content = await first;
    expect(Object.keys(content).length).toBeGreaterThan(0);
    expect(await loadModuleContent('observability')).toBe(content);
  });

  it('refuses a module it does not know', async () => {
    await expect(loadModuleContent('not-a-module')).rejects.toThrow('Unknown module');
  });
});
