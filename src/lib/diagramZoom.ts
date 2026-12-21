import { SCENE_MIN_WIDTH } from './sceneLayout';

/** 'fit' fills the viewer; a number is a multiple of the 1000-unit canvas (1 draws it 1000 px wide). */
export type Zoom = 'fit' | number;

const STEPS = [1, 1.5, 2, 3] as const;

/** Below SCENE_MIN_WIDTH, "fit" would shrink the text under the readable floor, so it is not offered. */
export const canFit = (viewerWidth: number) => viewerWidth >= SCENE_MIN_WIDTH;

export const zoomLevels = (viewerWidth: number): Zoom[] => (canFit(viewerWidth) ? ['fit', ...STEPS] : [...STEPS]);

/** Wide viewers start fitted; narrow ones start at actual size, where every label is at its designed size. */
export const defaultZoom = (viewerWidth: number): Zoom => (canFit(viewerWidth) ? 'fit' : 1);

/** The next level in a direction, staying put at either end. A level that is no longer offered (Fit on a narrow viewer) snaps to the smallest one. */
export function stepZoom(current: Zoom, direction: 1 | -1, viewerWidth: number): Zoom {
  const levels = zoomLevels(viewerWidth);
  const at = levels.indexOf(current);
  if (at === -1) return levels[0];
  return levels[Math.min(levels.length - 1, Math.max(0, at + direction))];
}

export const zoomLabel = (zoom: Zoom) => (zoom === 'fit' ? 'Fit' : `${Math.round(zoom * 100)}%`);

/** Drawing width in CSS pixels, or undefined to let it fill the viewer. */
export const zoomWidth = (zoom: Zoom) => (zoom === 'fit' ? undefined : Math.round(zoom * 1000));
