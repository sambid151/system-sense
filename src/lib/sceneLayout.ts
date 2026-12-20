import type { SceneEdge, SceneNode } from '../types';

/** Geometry shared by the scene renderer and the layout tests. Units are canvas units (canvas is 1000 wide). */
export const NODE_WIDTH = { sm: 170, md: 200, lg: 230 } as const;
export const CHIP_HEIGHT = 25;
export const CHIP_ROW = 29;
const CHIP_ROW_MAX = 260;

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

export const chipWidth = (chip: string) => Math.max(32, chip.length * 8 + 16);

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

export interface NodeBox {
  node: SceneNode;
  w: number;
  h: number;
  sub: string[];
}

export function nodeBox(node: SceneNode): NodeBox {
  const w = NODE_WIDTH[node.size ?? 'md'];
  const sub = node.sub ? wrap(node.sub, Math.floor(w / 8)) : [];
  return { node, w, h: 96 + sub.length * 17, sub };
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
  return { d, label };
}

export const edgeLabelWidth = (label?: string) => (label ? label.length * 7.4 + 20 : 0);
export const EDGE_LABEL_HEIGHT = 26;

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
