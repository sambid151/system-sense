import type { ReactNode } from 'react';

/**
 * Small isometric scenes for the home page. Drawn with SVG and the theme colours,
 * so they weigh a few kilobytes, follow dark mode, and need no image files.
 * The names on them are HTML laid over the drawing, so they stay 13 px however small the drawing gets.
 */

type Pt = [number, number];

/** Isometric projection: x runs down-right, y runs down-left, z goes up. */
function projector(ox: number, oy: number, s: number) {
  return (x: number, y: number, z = 0): Pt => [ox + (x - y) * 0.866 * s, oy + (x + y) * 0.5 * s - z * s];
}
type Project = ReturnType<typeof projector>;

const pts = (list: Pt[]) => list.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ');

interface BoxProps {
  p: Project;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  top: string;
  left: string;
  right: string;
  stroke?: string;
}

/** A box seen from the front corner: top face plus the two visible sides. */
function IsoBox({ p, x, y, w, d, h, top, left, right, stroke = 'none' }: BoxProps) {
  return (
    <g stroke={stroke} strokeWidth="0.8" strokeLinejoin="round">
      <polygon points={pts([p(x, y + d, 0), p(x + w, y + d, 0), p(x + w, y + d, h), p(x, y + d, h)])} fill={left} />
      <polygon points={pts([p(x + w, y, 0), p(x + w, y + d, 0), p(x + w, y + d, h), p(x + w, y, h)])} fill={right} />
      <polygon points={pts([p(x, y, h), p(x + w, y, h), p(x + w, y + d, h), p(x, y + d, h)])} fill={top} />
    </g>
  );
}

function Floor({ p, w, d, id }: { p: Project; w: number; d: number; id: string }) {
  const lines: ReactNode[] = [];
  for (let i = 0; i <= w; i += 2) lines.push(<line key={`x${i}`} x1={p(i, 0)[0]} y1={p(i, 0)[1]} x2={p(i, d)[0]} y2={p(i, d)[1]} />);
  for (let j = 0; j <= d; j += 2) lines.push(<line key={`y${j}`} x1={p(0, j)[0]} y1={p(0, j)[1]} x2={p(w, j)[0]} y2={p(w, j)[1]} />);
  return (
    <g>
      <polygon points={pts([p(0, 0), p(w, 0), p(w, d), p(0, d)])} fill={`url(#${id}-floor)`} />
      <g stroke="var(--border)" strokeWidth="0.6">{lines}</g>
    </g>
  );
}

/** A standing person; (x, y) is where the feet touch the floor. */
function Person({ p, x, y, body, scale = 1 }: { p: Project; x: number; y: number; body: string; scale?: number }) {
  const [cx, cy] = p(x, y);
  const k = scale;
  return (
    <g>
      <ellipse cx={cx} cy={cy} rx={5 * k} ry={2 * k} fill="var(--text)" opacity="0.12" />
      <path d={`M${cx - 4.5 * k} ${cy} v${-9 * k} q0 ${-5 * k} ${4.5 * k} ${-5 * k} q${4.5 * k} 0 ${4.5 * k} ${5 * k} v${9 * k} z`} fill={body} />
      <circle cx={cx} cy={cy - 17.5 * k} r={3.6 * k} fill="#f2c9a0" />
      <path d={`M${cx - 3.6 * k} ${cy - 18.2 * k} q${0.6 * k} ${-4.4 * k} ${4 * k} ${-3.6 * k} q${3.4 * k} ${0.6 * k} ${3.2 * k} ${3.6 * k} q${-3 * k} ${-2 * k} ${-7.2 * k} 0 z`} fill="#4a3426" />
    </g>
  );
}

/** A shopping trolley with a basket of goods. */
function Trolley({ p, x, y }: { p: Project; x: number; y: number }) {
  const [hx, hy] = p(x, y, 2.2);
  const [bx, by] = p(x + 0.3, y, 1.6);
  const w1 = p(x + 0.4, y + 0.2);
  const w2 = p(x + 1.9, y + 0.2);
  return (
    <g>
      <line x1={hx} y1={hy} x2={bx} y2={by} stroke="var(--muted)" strokeWidth="1.2" strokeLinecap="round" />
      <IsoBox p={p} x={x + 0.3} y={y - 0.6} w={1.8} d={1.2} h={1.2} top="var(--primary-soft)" left="var(--surface)" right="var(--surface-2)" stroke="var(--muted)" />
      <IsoBox p={p} x={x + 0.6} y={y - 0.4} w={0.6} d={0.6} h={1.6} top="#fbbf24" left="#f59e0b" right="#d97706" />
      <IsoBox p={p} x={x + 1.3} y={y - 0.3} w={0.5} d={0.5} h={1.5} top="var(--accent-soft)" left="var(--accent)" right="var(--accent-strong)" />
      <circle cx={w1[0]} cy={w1[1]} r="1.1" fill="var(--text)" />
      <circle cx={w2[0]} cy={w2[1]} r="1.1" fill="var(--text)" />
    </g>
  );
}

interface Name {
  /** Position in the drawing's own units. */
  at: Pt;
  text: string;
  tone?: 'primary' | 'accent';
}

/** A drawing with its names on top. Each name shifts left by its own position, so it never leaves the picture. */
function Labelled({ width, height, names, children }: { width: number; height: number; names: Name[]; children: ReactNode }) {
  return (
    <span className="relative block">
      {children}
      {names.map(({ at: [x, y], text, tone = 'primary' }) => (
        <span
          key={text}
          aria-hidden
          className={`absolute rounded-full border bg-surface/90 px-1.5 text-meta leading-tight font-semibold whitespace-nowrap ${tone === 'primary' ? 'border-primary/50 text-primary' : 'border-accent-strong/50 text-accent-strong'}`}
          style={{ left: `${(x / width) * 100}%`, top: `${(y / height) * 100}%`, transform: `translate(-${(x / width) * 100}%, -50%)` }}
        >
          {text}
        </span>
      ))}
    </span>
  );
}

function Arrowheads({ id }: { id: string }) {
  return (
    <defs>
      <marker id={`${id}-a`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--primary)" />
      </marker>
      <marker id={`${id}-g`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--accent-strong)" />
      </marker>
      <linearGradient id={`${id}-floor`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="var(--surface-2)" />
        <stop offset="1" stopColor="var(--surface-3)" />
      </linearGradient>
    </defs>
  );
}

/* ------------------------------------------------------------------ */
/* Supermarket checkout: the load balancing analogy                    */
/* ------------------------------------------------------------------ */

const LANES = [
  { y: 1.5, queue: 3 },
  { y: 7, queue: 0, best: true },
  { y: 12.5, queue: 2 },
];
const SHIRTS = ['#0ea5e9', '#ec4899', '#f97316', '#14b8a6'];

export function CheckoutLanesScene({ className = '' }: { className?: string }) {
  const p = projector(124, 12, 7.2);
  const manager: Pt = [4, 9];
  const [mx, my] = p(manager[0], manager[1], 2.4);
  const names: Name[] = [
    { at: [p(4, 9)[0] - 10, p(4, 9)[1] - 40], text: 'Floor manager' },
    { at: [p(22, 0, 5)[0], p(22, 0, 5)[1] - 6], text: 'Checkout counters', tone: 'accent' },
  ];

  return (
    <Labelled width={340} height={196} names={names}>
    <svg
      viewBox="0 0 340 196"
      className={`block h-auto w-full ${className}`}
      role="img"
      aria-label="Isometric supermarket: a floor manager points arriving shoppers with trolleys to three checkout counters, each with a cashier. The manager sends the next shopper to the counter with no queue."
    >
      <Arrowheads id="chk" />
      <Floor p={p} w={28} d={17} id="chk" />

      {/* Arrows from the manager to the end of each queue. */}
      {LANES.map((lane) => {
        const end = p(18 - lane.queue * 3.2 - 1.2, lane.y + 1.6);
        return (
          <path
            key={lane.y}
            d={`M${mx + 6} ${my} Q${(mx + end[0]) / 2 + 4} ${Math.min(my, end[1]) - 10} ${end[0]} ${end[1] - 4}`}
            fill="none"
            stroke={lane.best ? 'var(--accent-strong)' : 'var(--primary)'}
            strokeWidth={lane.best ? 2.2 : 1.4}
            strokeDasharray={lane.best ? undefined : '4 3'}
            markerEnd={`url(#chk-${lane.best ? 'g' : 'a'})`}
            opacity={lane.best ? 1 : 0.75}
          />
        );
      })}

      {/* Lanes, back to front so nearer objects overlap farther ones. */}
      {LANES.map((lane, li) => (
        <g key={lane.y}>
          <Person p={p} x={23.2} y={lane.y - 0.5} body="var(--primary-strong)" scale={0.9} />
          <IsoBox p={p} x={20} y={lane.y} w={5.6} d={2.4} h={1.9} top={lane.best ? 'var(--accent-soft)' : 'var(--surface-2)'} left={lane.best ? 'var(--accent)' : 'var(--primary)'} right={lane.best ? 'var(--accent-strong)' : 'var(--primary-strong)'} />
          <IsoBox p={p} x={23.8} y={lane.y + 0.5} w={1.2} d={0.9} h={2.9} top="var(--surface)" left="var(--surface-2)" right="var(--border)" stroke="var(--muted)" />
          {Array.from({ length: lane.queue }, (_, q) => {
            const x = 16.4 - q * 3.2;
            return (
              <g key={q}>
                <Person p={p} x={x} y={lane.y + 1.4} body={SHIRTS[(li + q) % SHIRTS.length]} scale={0.85} />
                <Trolley p={p} x={x + 0.6} y={lane.y + 1.6} />
              </g>
            );
          })}
        </g>
      ))}

      {/* The floor manager, with a clipboard, and the next shopper waiting to be directed. */}
      <Person p={p} x={manager[0]} y={manager[1]} body="var(--primary)" scale={1.15} />
      <rect x={mx + 2} y={my - 9} width="6" height="8" rx="1" fill="var(--surface)" stroke="var(--primary)" strokeWidth="1" />
      <Person p={p} x={0.8} y={14.6} body="#a855f7" scale={0.85} />
      <Trolley p={p} x={1.4} y={14.8} />

    </svg>
    </Labelled>
  );
}

/* ------------------------------------------------------------------ */
/* Learning card scenes                                                */
/* ------------------------------------------------------------------ */

function Server({ p, x, y, tone = 'primary' }: { p: Project; x: number; y: number; tone?: 'primary' | 'accent' }) {
  const lift = p(0, 0)[1] - p(0, 0, 1)[1];
  const c = tone === 'primary' ? ['var(--primary-soft)', 'var(--primary)', 'var(--primary-strong)'] : ['var(--accent-soft)', 'var(--accent)', 'var(--accent-strong)'];
  return (
    <g>
      {[0, 1.6, 3.2].map((z) => (
        <g key={z} transform={`translate(0 ${-z * lift})`}>
          <IsoBox p={p} x={x} y={y} w={3} d={3} h={1.4} top={c[0]} left={c[1]} right={c[2]} />
        </g>
      ))}
      {[0, 1.6, 3.2].map((z) => {
        const [lx, ly] = p(x + 0.6, y + 3, 0.7);
        return <circle key={z} cx={lx} cy={ly - z * lift} r="1" fill="#fff" />;
      })}
    </g>
  );
}

/** Requests arrive at a load balancer, which spreads them across three servers. */
export function ScalingScene() {
  const p = projector(152, 16, 6);
  const lb = p(8.5, 9.5, 2.2);
  const servers = [
    [20, 2],
    [20, 9],
    [20, 16],
  ];
  const names: Name[] = [
    { at: [p(1, 13)[0], p(1, 13)[1] + 17], text: 'Requests' },
    { at: [lb[0], lb[1] - 21], text: 'Load balancer', tone: 'accent' },
    { at: [p(23, 2)[0] + 22, p(23, 2)[1] - 28], text: 'Servers' },
  ];
  return (
    <Labelled width={300} height={160} names={names}>
    <svg viewBox="0 0 300 160" className="block h-auto w-full" role="img" aria-label="Incoming requests reach a load balancer, which spreads them across three backend servers.">
      <Arrowheads id="scl" />
      <Floor p={p} w={26} d={20} id="scl" />
      {[0, 1, 2].map((i) => {
        const a = p(1 + i * 1.6, 13 - i * 1.2, 1.2);
        return <path key={i} d={`M${a[0]} ${a[1]} L${lb[0] - 12} ${lb[1] + 2}`} stroke="var(--primary)" strokeWidth="1.3" markerEnd="url(#scl-a)" opacity="0.7" />;
      })}
      {[0, 1, 2].map((i) => {
        const a = p(1 + i * 1.6, 13 - i * 1.2, 1.2);
        return <circle key={i} cx={a[0]} cy={a[1]} r="3" fill="var(--primary)" />;
      })}
      <IsoBox p={p} x={7} y={8} w={3} d={3} h={2.2} top="var(--accent-soft)" left="var(--accent)" right="var(--accent-strong)" />
      {servers.map(([x, y]) => {
        const t = p(x, y + 1.5, 1);
        return <path key={y} d={`M${lb[0] + 8} ${lb[1]} L${t[0] - 8} ${t[1]}`} stroke="var(--accent-strong)" strokeWidth="1.4" markerEnd="url(#scl-g)" />;
      })}
      {servers.map(([x, y]) => (
        <Server key={y} p={p} x={x} y={y} />
      ))}
    </svg>
    </Labelled>
  );
}

function Cylinder({ cx, cy, rx, h, tone }: { cx: number; cy: number; rx: number; h: number; tone: 'primary' | 'accent' }) {
  const [side, top] = tone === 'primary' ? ['var(--primary)', 'var(--primary-soft)'] : ['var(--accent)', 'var(--accent-soft)'];
  const ry = rx * 0.42;
  return (
    <g>
      <ellipse cx={cx} cy={cy + 2} rx={rx + 2} ry={ry + 1} fill="var(--text)" opacity="0.1" />
      <path d={`M${cx - rx} ${cy - h} V${cy} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy} V${cy - h}`} fill={side} />
      <path d={`M${cx - rx} ${cy - h * 0.5} A${rx} ${ry} 0 0 0 ${cx + rx} ${cy - h * 0.5}`} fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1" />
      <ellipse cx={cx} cy={cy - h} rx={rx} ry={ry} fill={top} stroke={side} strokeWidth="1" />
    </g>
  );
}

/** A primary database copying its changes to three replicas. */
export function ReplicationScene() {
  const p = projector(152, 16, 6);
  const primary = p(6, 10);
  const replicas = [p(19, 2), p(20, 9.5), p(19, 17)];
  const names: Name[] = [
    { at: [primary[0], primary[1] + 18], text: 'Primary' },
    { at: [replicas[2][0] + 46, replicas[2][1] + 2], text: 'Replicas', tone: 'accent' },
  ];
  return (
    <Labelled width={300} height={160} names={names}>
    <svg viewBox="0 0 300 160" className="block h-auto w-full" role="img" aria-label="A primary database sends its changes to three replica databases.">
      <Arrowheads id="rep" />
      <Floor p={p} w={26} d={20} id="rep" />
      {replicas.map(([x, y], i) => (
        <path key={i} d={`M${primary[0] + 20} ${primary[1] - 14} L${x - 18} ${y - 10}`} stroke="var(--accent-strong)" strokeWidth="1.5" strokeDasharray="5 3" markerEnd="url(#rep-g)" />
      ))}
      <Cylinder cx={primary[0]} cy={primary[1]} rx={18} h={34} tone="primary" />
      {replicas.map(([x, y], i) => (
        <Cylinder key={i} cx={x} cy={y} rx={13} h={24} tone="accent" />
      ))}
    </svg>
    </Labelled>
  );
}

/** Producers put messages on a queue; consumers take them off at their own pace. */
export function QueueScene() {
  const p = projector(152, 16, 6);
  const producers = [
    [2, 4],
    [2, 13],
  ];
  const consumers = [
    [21, 4],
    [21, 13],
  ];
  const qIn = p(8, 10, 1.2);
  const qOut = p(17.5, 10, 1.2);
  const names: Name[] = [
    { at: [p(2, 4)[0] - 4, p(2, 4)[1] - 22], text: 'Producers' },
    { at: [p(24, 13)[0] + 4, p(24, 13)[1] + 16], text: 'Consumers', tone: 'accent' },
  ];
  return (
    <Labelled width={300} height={160} names={names}>
    <svg viewBox="0 0 300 160" className="block h-auto w-full" role="img" aria-label="Two producers put messages on a queue, and two consumers take messages from it.">
      <Arrowheads id="que" />
      <Floor p={p} w={26} d={20} id="que" />
      {producers.map(([x, y]) => {
        const a = p(x + 3, y + 1.5, 1.2);
        return <path key={y} d={`M${a[0]} ${a[1]} L${qIn[0] - 4} ${qIn[1]}`} stroke="var(--primary)" strokeWidth="1.4" markerEnd="url(#que-a)" />;
      })}
      {consumers.map(([x, y]) => {
        const b = p(x, y + 1.5, 1.2);
        return <path key={y} d={`M${qOut[0] + 4} ${qOut[1]} L${b[0]} ${b[1]}`} stroke="var(--accent-strong)" strokeWidth="1.4" markerEnd="url(#que-g)" />;
      })}
      {producers.map(([x, y]) => (
        <IsoBox key={y} p={p} x={x} y={y} w={3} d={3} h={2.4} top="var(--primary-soft)" left="var(--primary)" right="var(--primary-strong)" />
      ))}
      {/* The queue: a channel holding a line of messages. */}
      <IsoBox p={p} x={8} y={8.6} w={9.6} d={2.8} h={0.6} top="var(--surface)" left="var(--surface-2)" right="var(--border)" stroke="var(--muted)" />
      {[0, 1, 2, 3].map((i) => (
        <IsoBox key={i} p={p} x={9 + i * 2.1} y={9.2} w={1.6} d={1.6} h={1.5} top="#fde68a" left="#f59e0b" right="#d97706" />
      ))}
      {consumers.map(([x, y]) => (
        <IsoBox key={y} p={p} x={x} y={y} w={3} d={3} h={2.4} top="var(--accent-soft)" left="var(--accent)" right="var(--accent-strong)" />
      ))}
    </svg>
    </Labelled>
  );
}
