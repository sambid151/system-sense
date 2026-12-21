import type { Scene } from '../types';

export interface SceneText {
  /** Every box in the picture, with the caption written under it when it has one. */
  parts: { label: string; detail: string }[];
  /** Every arrow as a sentence, in step order when the picture is a walkthrough. */
  links: string[];
}

/**
 * A reading of a picture that does not depend on seeing it: the boxes, then what connects to what.
 * Arrow labels often start with their step ("1 · token"); that prefix is kept so the order is audible.
 */
export function describeScene(scene: Scene): SceneText {
  const name = new Map(scene.nodes.map((n) => [n.id, n.label]));
  const parts = scene.nodes.map((n) => ({ label: n.label, detail: n.sub ?? '' }));
  const edges = (scene.edges ?? []).map((edge, index) => ({ edge, index }));
  edges.sort((a, b) => (a.edge.step ?? Infinity) - (b.edge.step ?? Infinity) || a.index - b.index);
  const links = edges.flatMap(({ edge }) => {
    const from = name.get(edge.from);
    const to = name.get(edge.to);
    if (!from || !to) return [];
    return [`${from} to ${to}${edge.label ? `: ${edge.label}` : ''}`];
  });
  return { parts, links };
}
