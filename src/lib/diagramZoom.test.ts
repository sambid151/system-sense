import { describe, expect, it } from 'vitest';
import { SCENE_MIN_WIDTH } from './sceneLayout';
import { canFit, defaultZoom, stepZoom, zoomLabel, zoomLevels, zoomWidth } from './diagramZoom';

describe('diagram zoom', () => {
  it('offers Fit only when fitting would not shrink the text below its readable size', () => {
    expect(canFit(SCENE_MIN_WIDTH)).toBe(true);
    expect(canFit(SCENE_MIN_WIDTH - 1)).toBe(false);
    expect(zoomLevels(1400)).toEqual(['fit', 1, 1.5, 2, 3]);
    expect(zoomLevels(390)).toEqual([1, 1.5, 2, 3]);
  });

  it('starts fitted on wide viewers and at actual size on narrow ones', () => {
    expect(defaultZoom(1400)).toBe('fit');
    expect(defaultZoom(390)).toBe(1);
  });

  it('steps up and down and stops at each end', () => {
    expect(stepZoom('fit', 1, 1400)).toBe(1);
    expect(stepZoom(1, -1, 1400)).toBe('fit');
    expect(stepZoom('fit', -1, 1400)).toBe('fit');
    expect(stepZoom(3, 1, 1400)).toBe(3);
    expect(stepZoom(1, -1, 390)).toBe(1);
    expect(stepZoom(1.5, 1, 390)).toBe(2);
  });

  it('moves a level that is no longer offered to the smallest one', () => {
    expect(stepZoom('fit', 1, 390)).toBe(1);
    expect(stepZoom('fit', -1, 390)).toBe(1);
  });

  it('labels levels and gives pixel widths', () => {
    expect(zoomLabel('fit')).toBe('Fit');
    expect(zoomLabel(1.5)).toBe('150%');
    expect(zoomWidth('fit')).toBeUndefined();
    expect(zoomWidth(1.5)).toBe(1500);
  });
});
