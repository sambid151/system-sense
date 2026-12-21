import { describe, expect, it } from 'vitest';
import { pickActive, scrollBehaviorFor } from './scrollSpy';

describe('pickActive', () => {
  const offset = 100;
  it('is -1 above the first section and for an empty page', () => {
    expect(pickActive([300, 900, 1500], offset, false)).toBe(-1);
    expect(pickActive([], offset, false)).toBe(-1);
  });
  it('picks the last section whose top has passed the offset', () => {
    expect(pickActive([-800, 60, 700], offset, false)).toBe(1);
    expect(pickActive([-1500, -700, 90], offset, false)).toBe(2);
  });
  it('treats a top exactly at the offset as reached', () => {
    expect(pickActive([-50, 100, 600], offset, false)).toBe(1);
  });
  it('picks the last section at the bottom of the page even if it never reached the offset', () => {
    expect(pickActive([-1200, -300, 450], offset, true)).toBe(2);
  });
});

describe('scrollBehaviorFor', () => {
  it('scrolls smoothly for a short hop', () => {
    expect(scrollBehaviorFor(900, 800, false)).toBe('smooth');
    expect(scrollBehaviorFor(-1500, 800, false)).toBe('smooth');
  });
  it('jumps instantly over a long distance', () => {
    expect(scrollBehaviorFor(9000, 800, false)).toBe('auto');
    expect(scrollBehaviorFor(-9000, 800, false)).toBe('auto');
  });
  it('always jumps instantly when the reader prefers reduced motion', () => {
    expect(scrollBehaviorFor(200, 800, true)).toBe('auto');
  });
});
