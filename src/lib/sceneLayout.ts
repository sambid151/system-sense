import type { Scene, SceneEdge, SceneNode } from '../types';

/** Geometry shared by the scene renderer and the layout tests. Units are canvas units (canvas is 1000 wide). */
export const NODE_WIDTH = { sm: 170, md: 200, lg: 230 } as const;
export const CHIP_HEIGHT = 26;
export const CHIP_ROW = 30;
const CHIP_ROW_MAX = 260;

/**
 * Text sizes in canvas units (the canvas is 1000 wide). A picture is never drawn narrower than SCENE_MIN_WIDTH CSS
 * pixels, so the smallest text renders at SCENE_TEXT.small * SCENE_MIN_WIDTH / 1000 >= 12 px (WCAG-friendly floor,
 * and the project's own rule). The sizes and the box, chip and label metrics below move together: raise one and
 * the layout tests will show which pictures no longer fit.
 */
export const SCENE_TEXT = { title: 17, small: 14, zone: 15 } as const;
export const SCENE_MIN_WIDTH = 860;
export const MIN_RENDERED_TEXT_PX = 12;

export function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if (line && (line + ' ' + word).length > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export const chipWidth = (chip: string) => Math.max(34, chip.length * 8.6 + 17);

/** Splits chips into rows that fit under a node. */
export function chipRows(chips: string[]): { chip: string; w: number }[][] {
  const rows: { chip: string; w: number }[][] = [[]];
  let rowW = 0;
  for (const chip of chips) {
    const w = chipWidth(chip);
    if (rowW + w > CHIP_ROW_MAX && rows[rows.length - 1].length) {
      rows.push([]);
      rowW = 0;
    }
    rows[rows.length - 1].push({ chip, w });
    rowW += w + 4;
  }
  return rows;
}

export const SUB_LINE = 18;

export interface NodeBox {
  node: SceneNode;
  w: number;
  h: number;
  sub: string[];
}

export function nodeBox(node: SceneNode): NodeBox {
  const w = NODE_WIDTH[node.size ?? 'md'];
  const sub = node.sub ? wrap(node.sub, Math.floor(w / 8.5)) : [];
  return { node, w, h: 96 + sub.length * SUB_LINE, sub };
}

/** Point where the line from a box's centre towards (tx, ty) leaves the box. */
function exitPoint(b: NodeBox, tx: number, ty: number) {
  const dx = tx - b.node.x;
  const dy = ty - b.node.y;
  if (dx === 0 && dy === 0) return { x: b.node.x, y: b.node.y };
  const t = Math.min(dx ? b.w / 2 / Math.abs(dx) : Infinity, dy ? b.h / 2 / Math.abs(dy) : Infinity);
  return { x: b.node.x + dx * t, y: b.node.y + dy * t };
}

/** SVG path for an edge (a quadratic curve, straight when bend is 0) and the centre of its label. */
export function edgeGeometry(edge: SceneEdge, from: NodeBox, to: NodeBox) {
  const mx = (from.node.x + to.node.x) / 2;
  const my = (from.node.y + to.node.y) / 2;
  const dx = to.node.x - from.node.x;
  const dy = to.node.y - from.node.y;
  const len = Math.hypot(dx, dy) || 1;
  const cx = mx + (-dy / len) * (edge.bend ?? 0);
  const cy = my + (dx / len) * (edge.bend ?? 0);
  const p0 = exitPoint(from, cx, cy);
  const p2 = exitPoint(to, cx, cy);
  const gap = 6; // leave room for the arrow head
  const toCtrl = Math.hypot(p2.x - cx, p2.y - cy) || 1;
  const ex = p2.x - ((p2.x - cx) / toCtrl) * gap;
  const ey = p2.y - ((p2.y - cy) / toCtrl) * gap;
  const d = `M ${p0.x} ${p0.y} Q ${cx} ${cy} ${ex} ${ey}`;
  const label = { x: 0.25 * p0.x + 0.5 * cx + 0.25 * ex, y: 0.25 * p0.y + 0.5 * cy + 0.25 * ey };
  return { d, label, p0, c: { x: cx, y: cy }, p1: { x: ex, y: ey } };
}

export const edgeLabelWidth = (label?: string) => (label ? label.length * 7.4 + 18 : 0);
export const EDGE_LABEL_HEIGHT = 27;

/** Bounding rectangle of a node including the chips drawn under it. */
export function nodeBounds(node: SceneNode) {
  const box = nodeBox(node);
  const rows = node.chips?.length ? chipRows(node.chips) : [];
  const chipsW = Math.max(0, ...rows.map((r) => r.reduce((a, c) => a + c.w + 4, -4)));
  const w = Math.max(box.w, chipsW);
  const top = node.y - box.h / 2;
  const bottom = node.y + box.h / 2 + (rows.length ? 6 + (rows.length - 1) * CHIP_ROW + CHIP_HEIGHT : 0);
  return { left: node.x - w / 2, right: node.x + w / 2, top, bottom };
}

type Rect = { left: number; right: number; top: number; bottom: number };
const hits = (a: Rect, b: Rect, slack: number) => a.left < b.right - slack && b.left < a.right - slack && a.top < b.bottom - slack && b.top < a.bottom - slack;

/**
 * Where each arrow's label goes. The midpoint of the arrow is the first choice; when a short arrow leaves no room
 * there, the label slides along the arrow, then moves just beside it, to the first spot clear of every box and of the
 * labels already placed. Result is keyed by the edge's index. An arrow with no clear spot keeps its midpoint.
 */
export function placeEdgeLabels(scene: Pick<Scene, 'nodes' | 'edges'> & { height?: number }): Map<number, { x: number; y: number }> {
  const boxes = new Map(scene.nodes.map((n) => [n.id, nodeBox(n)]));
  const bounds = scene.nodes.map(nodeBounds);
  const height = scene.height ?? 520;
  const taken: Rect[] = [];
  const out = new Map<number, { x: number; y: number }>();
  (scene.edges ?? []).forEach((edge, index) => {
    if (!edge.label) return;
    const from = boxes.get(edge.from);
    const to = boxes.get(edge.to);
    if (!from || !to) return;
    const g = edgeGeometry(edge, from, to);
    const w = edgeLabelWidth(edge.label);
    const rectAt = (x: number, y: number): Rect => ({ left: x - w / 2, right: x + w / 2, top: y - EDGE_LABEL_HEIGHT / 2, bottom: y + EDGE_LABEL_HEIGHT / 2 });
    const clear = (x: number, y: number) => {
      const r = rectAt(x, y);
      return r.left >= 0 && r.right <= 1000 && r.top >= 0 && r.bottom <= height && !bounds.some((b) => hits(r, b, 2)) && !taken.some((t) => hits(r, t, 2));
    };
    const at = (t: number) => ({
      x: (1 - t) ** 2 * g.p0.x + 2 * (1 - t) * t * g.c.x + t * t * g.p1.x,
      y: (1 - t) ** 2 * g.p0.y + 2 * (1 - t) * t * g.c.y + t * t * g.p1.y,
    });
    const tangent = (t: number) => ({
      x: 2 * (1 - t) * (g.c.x - g.p0.x) + 2 * t * (g.p1.x - g.c.x),
      y: 2 * (1 - t) * (g.c.y - g.p0.y) + 2 * t * (g.p1.y - g.c.y),
    });
    const ts = [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74];
    const side = EDGE_LABEL_HEIGHT / 2 + 8;
    const candidates = [0, 1, -1].flatMap((dir) =>
      ts.map((t) => {
        const p = at(t);
        const v = tangent(t);
        const len = Math.hypot(v.x, v.y) || 1;
        return { x: p.x + (-v.y / len) * side * dir, y: p.y + (v.x / len) * side * dir };
      }),
    );
    const spot = candidates.find((c) => clear(c.x, c.y)) ?? g.label;
    taken.push(rectAt(spot.x, spot.y));
    out.set(index, spot);
  });
  return out;
}
