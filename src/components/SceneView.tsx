import { useEffect, useId, useState } from 'react';
import {
  Activity, AlertTriangle, Bell, CheckCircle2, Clock, Cloud, Cpu, Crown, Database, FileText, Filter, Gauge, GitMerge, Globe, HardDrive, Hash, Inbox, KeyRound, Layers,
  ListOrdered, Lock, Mail, Maximize2, MessageSquare, Monitor, Network, RefreshCw, Scale, Search, Server, Shield, Smartphone, Timer, Trash2, User, Users, Zap, type LucideIcon,
} from 'lucide-react';
import type { Scene, SceneTone } from '../types';
import { CHIP_HEIGHT, CHIP_ROW, chipRows, edgeGeometry, edgeLabelWidth, nodeBox } from '../lib/sceneLayout';

/** Diagram icons available to scenes by name. Anything else is drawn as text (an emoji). */
const ICONS: Record<string, LucideIcon> = {
  activity: Activity, alert: AlertTriangle, bell: Bell, check: CheckCircle2, clock: Clock, cloud: Cloud, cpu: Cpu, crown: Crown, database: Database, file: FileText,
  filter: Filter, gauge: Gauge, merge: GitMerge, globe: Globe, disk: HardDrive, hash: Hash, inbox: Inbox, key: KeyRound, layers: Layers, queue: ListOrdered, lock: Lock,
  mail: Mail, message: MessageSquare, monitor: Monitor, network: Network, refresh: RefreshCw, scale: Scale, search: Search, server: Server, shield: Shield,
  phone: Smartphone, timer: Timer, trash: Trash2, user: User, users: Users, zap: Zap,
};

const TONE: Record<SceneTone | 'default', { stroke: string; fill: string; text: string }> = {
  default: { stroke: 'var(--border)', fill: 'var(--surface)', text: 'var(--text)' },
  primary: { stroke: 'var(--primary)', fill: 'var(--primary-soft)', text: 'var(--primary)' },
  accent: { stroke: 'var(--accent)', fill: 'var(--accent-soft)', text: 'var(--accent-strong)' },
  warn: { stroke: 'var(--warn)', fill: 'color-mix(in srgb, var(--warn) 14%, var(--surface))', text: 'var(--warn)' },
  danger: { stroke: 'var(--danger)', fill: 'color-mix(in srgb, var(--danger) 12%, var(--surface))', text: 'var(--danger)' },
  muted: { stroke: 'var(--border)', fill: 'var(--surface-2)', text: 'var(--muted)' },
};


function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduced;
}

function NodeIcon({ icon, x, y, color }: { icon: string; x: number; y: number; color: string }) {
  const Icon = ICONS[icon];
  if (Icon) return <Icon x={x - 17} y={y - 17} width={34} height={34} color={color} strokeWidth={1.8} aria-hidden />;
  return (
    <text x={x} y={y + 13} textAnchor="middle" fontSize={36} style={{ fontFamily: "'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif" }} aria-hidden>
      {icon}
    </text>
  );
}

function Chips({ chips, cx, top }: { chips: string[]; cx: number; top: number }) {
  const rows = chipRows(chips);
  return (
    <g>
      {rows.map((row, r) => {
        const total = row.reduce((a, c) => a + c.w + 4, -4);
        let x = cx - total / 2;
        return row.map(({ chip, w }) => {
          const el = (
            <g key={`${r}-${chip}-${x}`}>
              <rect x={x} y={top + r * CHIP_ROW} width={w} height={CHIP_HEIGHT} rx={CHIP_HEIGHT / 2} fill="var(--surface-2)" stroke="var(--border)" />
              <text x={x + w / 2} y={top + r * CHIP_ROW + 17} textAnchor="middle" fontSize={13} fill="var(--text)" style={{ fontFamily: 'var(--font-mono)' }}>
                {chip}
              </text>
            </g>
          );
          x += w + 4;
          return el;
        });
      })}
    </g>
  );
}

/** `activeStep` fades everything that does not belong to that step of a walkthrough. */
export function SceneView({ scene, label, expandable = true, activeStep }: { scene: Scene; label?: string; expandable?: boolean; activeStep?: number }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  const uid = useId().replace(/:/g, '');
  const reduced = usePrefersReducedMotion();
  const height = scene.height ?? 520;
  const boxes = new Map(scene.nodes.map((n) => [n.id, nodeBox(n)]));
  const activeNodes = activeStep ? new Set((scene.edges ?? []).filter((e) => e.step === activeStep).flatMap((e) => [e.from, e.to])) : null;
  const arrows = (scene.edges ?? []).flatMap((edge, key) => {
    const from = boxes.get(edge.from);
    const to = boxes.get(edge.to);
    if (!from || !to) return [];
    const tone: SceneTone | 'default' = edge.tone ?? 'default';
    const stroke = tone === 'default' || tone === 'muted' ? 'var(--muted)' : TONE[tone].stroke;
    const faded = activeStep !== undefined && activeStep > 0 && edge.step !== activeStep;
    return [{ edge, key, tone, stroke, faded, ...edgeGeometry(edge, from, to) }];
  });
  const ariaLabel = `${label ? `${label}: ` : ''}${scene.caption} Shows ${scene.nodes.map((n) => n.label).join(', ')}.`;

  return (
    <figure className="relative overflow-hidden rounded-2xl border border-line bg-surface">
      {expandable && (
        <button type="button" onClick={() => setOpen(true)} aria-label={`Expand ${label ?? 'diagram'}`} className="absolute top-2 right-2 z-10 rounded-lg border border-line bg-surface/90 p-1.5 text-muted hover:border-primary hover:text-primary">
          <Maximize2 className="size-4" aria-hidden />
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-3" role="dialog" aria-modal="true" aria-label={label ?? 'Diagram'} onClick={() => setOpen(false)}>
          <div className="max-h-full w-full max-w-6xl overflow-auto rounded-2xl bg-surface" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 left-0 z-10 flex justify-end border-b border-line bg-surface p-2">
              <button type="button" autoFocus onClick={() => setOpen(false)} className="rounded-lg border border-line px-3 py-1 text-sm font-medium text-ink hover:border-primary">
                Close
              </button>
            </div>
            <div className="min-w-[800px]">
              <SceneView scene={scene} label={label} expandable={false} activeStep={activeStep} />
            </div>
          </div>
        </div>
      )}
      <div className="max-sm:overflow-x-auto">
        <svg viewBox={`0 0 1000 ${height}`} className="block w-full max-sm:min-w-[640px]" role="img" aria-label={ariaLabel}>
          <defs>
            {(['default', 'primary', 'accent', 'warn', 'danger', 'muted'] as const).map((t) => (
              <marker key={t} id={`${uid}-arrow-${t}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M 0 0 L 10 5 L 0 10 z" fill={t === 'default' ? 'var(--muted)' : TONE[t].stroke} />
              </marker>
            ))}
            <pattern id={`${uid}-dots`} width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="var(--border)" />
            </pattern>
          </defs>
          <rect width="1000" height={height} fill={`url(#${uid}-dots)`} />

          {scene.zones?.map((z) => {
            const t = TONE[z.tone ?? 'default'];
            return (
              <g key={z.label}>
                <rect x={z.x} y={z.y} width={z.w} height={z.h} rx={18} fill={z.tone ? t.fill : 'transparent'} fillOpacity={0.45} stroke={z.tone ? t.stroke : 'var(--border)'} strokeDasharray="6 6" />
                <text x={z.x + 16} y={z.y + 25} fontSize={15} fontWeight={600} fill={z.tone ? t.text : 'var(--muted)'}>
                  {z.label}
                </text>
              </g>
            );
          })}

          {arrows.map(({ edge, key, d, tone, stroke, faded }) => (
            <g key={key} opacity={faded ? 0.12 : 1}>
              <path d={d} fill="none" stroke={stroke} strokeWidth={2.2} strokeDasharray={edge.dashed ? '7 6' : undefined} markerEnd={`url(#${uid}-arrow-${tone === 'muted' ? 'default' : tone})`} opacity={tone === 'muted' ? 0.55 : 1} />
              {edge.flow && !reduced && !faded &&
                [0, 0.66, 1.33].map((delay) => (
                  <circle key={delay} r={5} fill={tone === 'default' ? 'var(--primary)' : stroke}>
                    <animateMotion dur="2s" begin={`${delay}s`} repeatCount="indefinite" path={d} />
                  </circle>
                ))}
            </g>
          ))}

          {/* Labels go on after every line, so a later arrow cannot strike through an earlier label. */}
          {arrows.map(({ edge, key, label: lp, tone, stroke, faded }) => {
            if (!edge.label) return null;
            const lw = edgeLabelWidth(edge.label);
            return (
              <g key={key} opacity={faded ? 0.12 : 1}>
                <rect x={lp.x - lw / 2} y={lp.y - 13} width={lw} height={26} rx={13} fill="var(--surface)" stroke={stroke} strokeOpacity={0.5} />
                <text x={lp.x} y={lp.y + 5} textAnchor="middle" fontSize={13} fontWeight={600} fill={tone === 'default' || tone === 'muted' ? 'var(--muted)' : TONE[tone].text}>
                  {edge.label}
                </text>
              </g>
            );
          })}

          {[...boxes.values()].map(({ node, w, h, sub }) => {
            const t = TONE[node.tone ?? 'default'];
            const left = node.x - w / 2;
            const top = node.y - h / 2;
            return (
              <g key={node.id} opacity={activeNodes && !activeNodes.has(node.id) ? 0.3 : node.tone === 'muted' ? 0.75 : 1}>
                <rect x={left} y={top} width={w} height={h} rx={16} fill={t.fill} stroke={t.stroke} strokeWidth={node.tone && node.tone !== 'muted' ? 2 : 1.5} strokeDasharray={node.tone === 'muted' ? '5 5' : undefined} />
                <NodeIcon icon={node.icon} x={node.x} y={top + 34} color={node.tone ? t.text : 'var(--primary)'} />
                <text x={node.x} y={top + 76} textAnchor="middle" fontSize={17} fontWeight={700} fill="var(--text)">
                  {node.label}
                </text>
                {sub.map((line, i) => (
                  <text key={i} x={node.x} y={top + 95 + i * 17} textAnchor="middle" fontSize={13.5} fill="var(--muted)">
                    {line}
                  </text>
                ))}
                {node.chips && node.chips.length > 0 && <Chips chips={node.chips} cx={node.x} top={top + h + 6} />}
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption className="border-t border-line bg-surface-2 px-4 py-2.5 text-sm text-muted">{scene.caption}</figcaption>
    </figure>
  );
}
