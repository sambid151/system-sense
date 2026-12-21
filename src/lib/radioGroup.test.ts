import { describe, expect, it } from 'vitest';
import { nextRadioIndex, radioTabIndex } from './radioGroup';

describe('nextRadioIndex', () => {
  it('moves forward and wraps with ArrowRight and ArrowDown', () => {
    expect(nextRadioIndex('ArrowRight', 0, 3)).toBe(1);
    expect(nextRadioIndex('ArrowDown', 2, 3)).toBe(0);
  });
  it('moves back and wraps with ArrowLeft and ArrowUp', () => {
    expect(nextRadioIndex('ArrowLeft', 1, 3)).toBe(0);
    expect(nextRadioIndex('ArrowUp', 0, 3)).toBe(2);
  });
  it('jumps with Home and End', () => {
    expect(nextRadioIndex('Home', 2, 4)).toBe(0);
    expect(nextRadioIndex('End', 0, 4)).toBe(3);
  });
  it('treats an unknown current radio as the first', () => {
    expect(nextRadioIndex('ArrowRight', -1, 3)).toBe(1);
  });
  it('ignores other keys and empty groups', () => {
    expect(nextRadioIndex('Tab', 0, 3)).toBeNull();
    expect(nextRadioIndex(' ', 0, 3)).toBeNull();
    expect(nextRadioIndex('ArrowRight', 0, 0)).toBeNull();
  });
});

describe('radioTabIndex', () => {
  it('makes only the selected radio tabbable', () => {
    expect([0, 1, 2].map((i) => radioTabIndex(i, 1))).toEqual([-1, 0, -1]);
  });
  it('falls back to the first radio when nothing is selected', () => {
    expect([0, 1, 2].map((i) => radioTabIndex(i, -1))).toEqual([0, -1, -1]);
  });
});
