import { describe, expect, it } from 'vitest';
import { CONCEPTS, LESSON_DATA } from '../data/all';
import { EDGE_LABEL_HEIGHT, edgeGeometry, edgeLabelWidth, nodeBounds, nodeBox } from './sceneLayout';

describe('concept pictures', () => {
  const scenes = CONCEPTS.flatMap((c) => [
    { name: `${c.slug} (real life)`, scene: c.analogyScene },
    { name: `${c.slug} (system)`, scene: c.conceptScene },
  ]).concat(Object.entries(LESSON_DATA).map(([slug, lesson]) => ({ name: `${slug} (architecture)`, scene: lesson.architecture })));

  it.each(scenes.map((s) => [s.name, s.scene] as const))('%s has no overlapping boxes and fits the canvas', (_name, scene) => {
    const height = scene.height ?? 520;
    const bounds = scene.nodes.map((node) => ({ id: node.id, ...nodeBounds(node) }));
    for (const b of bounds) {
      expect(b.left, `${b.id} left edge`).toBeGreaterThanOrEqual(0);
      expect(b.right, `${b.id} right edge`).toBeLessThanOrEqual(1000);
      expect(b.top, `${b.id} top edge`).toBeGreaterThanOrEqual(0);
      expect(b.bottom, `${b.id} bottom edge`).toBeLessThanOrEqual(height);
    }
    for (let i = 0; i < bounds.length; i++)
      for (let j = i + 1; j < bounds.length; j++) {
        const a = bounds[i];
        const b = bounds[j];
        const overlap = a.left < b.right - 4 && b.left < a.right - 4 && a.top < b.bottom - 4 && b.top < a.bottom - 4;
        expect(overlap, `${a.id} overlaps ${b.id}`).toBe(false);
      }
  });

  it.each(scenes.map((s) => [s.name, s.scene] as const))('%s keeps arrow labels clear of boxes', (_name, scene) => {
    const boxes = new Map(scene.nodes.map((node) => [node.id, nodeBox(node)]));
    const bounds = scene.nodes.map((node) => ({ id: node.id, ...nodeBounds(node) }));
    const placed = (scene.edges ?? []).filter((edge) => edge.label).map((edge) => {
      const c = edgeGeometry(edge, boxes.get(edge.from)!, boxes.get(edge.to)!).label;
      return { text: edge.label!, x: c.x, y: c.y, w: edgeLabelWidth(edge.label) };
    });
    placed.forEach((a, i) =>
      placed.slice(i + 1).forEach((b) => {
        const covered = Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 2 && Math.abs(a.y - b.y) < EDGE_LABEL_HEIGHT - 2;
        expect(covered, `labels “${a.text}” and “${b.text}” overlap`).toBe(false);
      }),
    );
    for (const edge of scene.edges ?? []) {
      if (!edge.label) continue;
      const { label } = edgeGeometry(edge, boxes.get(edge.from)!, boxes.get(edge.to)!);
      const w = edgeLabelWidth(edge.label);
      const l = { left: label.x - w / 2, right: label.x + w / 2, top: label.y - EDGE_LABEL_HEIGHT / 2, bottom: label.y + EDGE_LABEL_HEIGHT / 2 };
      for (const b of bounds) {
        const overlap = l.left < b.right - 2 && b.left < l.right - 2 && l.top < b.bottom - 2 && b.top < l.bottom - 2;
        expect(overlap, `label “${edge.label}” (${edge.from} → ${edge.to}) covers ${b.id}`).toBe(false);
      }
    }
  });
});

// A large bend can carry an arrow and its label off the drawing even when every box is inside it.
describe('architecture arrows', () => {
  it.each(Object.entries(LESSON_DATA))('%s keeps every arrow on the canvas', (_slug, { architecture }) => {
    const boxes = new Map(architecture.nodes.map((node) => [node.id, nodeBox(node)]));
    const height = architecture.height ?? 520;
    for (const edge of architecture.edges ?? []) {
      const [x0, y0, cx, cy, x1, y1] = edgeGeometry(edge, boxes.get(edge.from)!, boxes.get(edge.to)!).d.match(/-?[\d.]+/g)!.map(Number);
      for (let t = 0; t <= 1; t += 0.05) {
        const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1;
        const y = (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1;
        const inside = x >= 4 && x <= 996 && y >= 4 && y <= height - 4;
        expect(inside, `${edge.from} → ${edge.to} leaves the canvas at ${Math.round(x)},${Math.round(y)}`).toBe(true);
      }
    }
  });
});

// Two arrows between the same boxes can land on the same curve (reversed direction, negated bend),
// which silently hides one of them.
describe('architecture arrows between the same two boxes', () => {
  it.each(Object.entries(LESSON_DATA))('%s draws each one separately', (_slug, { architecture }) => {
    const boxes = new Map(architecture.nodes.map((node) => [node.id, nodeBox(node)]));
    const drawn = (architecture.edges ?? []).map((edge) => ({
      pair: [edge.from, edge.to].sort().join(' – '),
      mid: edgeGeometry(edge, boxes.get(edge.from)!, boxes.get(edge.to)!).label,
    }));
    drawn.forEach((a, i) =>
      drawn.slice(i + 1).forEach((b) => {
        if (a.pair !== b.pair) return;
        expect(Math.hypot(a.mid.x - b.mid.x, a.mid.y - b.mid.y), `two arrows ${a.pair} overlap`).toBeGreaterThan(14);
      }),
    );
  });
});
