import type { SceneEdge, SceneNode } from '../../types';

/** Shorthand for a scene node: id, centre x/y (canvas is 1000 wide), icon, label, extras. */
export const n = (id: string, x: number, y: number, icon: string, label: string, extra: Partial<SceneNode> = {}): SceneNode => ({ id, x, y, icon, label, ...extra });

/** Shorthand for a scene edge. */
export const e = (from: string, to: string, label?: string, extra: Partial<SceneEdge> = {}): SceneEdge => ({ from, to, label, ...extra });
