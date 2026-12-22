import { describe, expect, it } from 'vitest';
import { CONCEPTS } from '../data/all';
import type { Scene } from '../types';
import { describeScene } from './sceneText';

const scene: Scene = {
  caption: 'A request',
  nodes: [
    { id: 'a', label: 'Client', icon: 'user', x: 100, y: 100, sub: 'Sends the request' },
    { id: 'b', label: 'Server', icon: 'server', x: 500, y: 100 },
  ],
  edges: [
    { from: 'b', to: 'a', label: '2 · reply', step: 2 },
    { from: 'a', to: 'b', label: '1 · request', step: 1 },
    { from: 'a', to: 'ghost' },
  ],
};

describe('describeScene', () => {
  it('lists every box with its caption', () => {
    expect(describeScene(scene).parts).toEqual([
      { label: 'Client', detail: 'Sends the request' },
      { label: 'Server', detail: '' },
    ]);
  });

  it('writes arrows as sentences in step order and skips ones that point nowhere', () => {
    expect(describeScene(scene).links).toEqual(['Client to Server: 1 · request', 'Server to Client: 2 · reply']);
  });

  it('keeps the drawn order when arrows have no step', () => {
    const plain: Scene = { ...scene, edges: [{ from: 'b', to: 'a' }, { from: 'a', to: 'b', label: 'x' }] };
    expect(describeScene(plain).links).toEqual(['Server to Client', 'Client to Server: x']);
  });

  it('describes a picture with no arrows', () => {
    expect(describeScene({ ...scene, edges: undefined }).links).toEqual([]);
  });

  it('gives every real concept picture a non-empty text version', () => {
    for (const c of CONCEPTS) for (const s of [c.analogyScene, c.conceptScene]) expect(describeScene(s).parts.length, c.slug).toBeGreaterThan(0);
  });
});
