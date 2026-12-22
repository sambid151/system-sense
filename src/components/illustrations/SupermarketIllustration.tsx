import { Badge, IllustrationFrame, Person } from './kit';

/** Flat isometric-style supermarket. Numbers 1-5 match the mapping table of the load balancing lesson. */

function Cart({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="var(--text)" strokeWidth="1.8" fill="none">
      <path d="M0 0 H6 L10 14 H28 L32 3 H8" fill="var(--primary-soft)" />
      <circle cx="12" cy="19" r="2.6" />
      <circle cx="26" cy="19" r="2.6" />
    </g>
  );
}

/** A checkout counter drawn as a small 3D box with a till. */
function Counter({ x, y, closed, busy }: { x: number; y: number; closed?: boolean; busy?: boolean }) {
  const top = closed ? 'var(--surface-2)' : busy ? '#fde8c2' : 'var(--accent-soft)';
  const front = closed ? 'var(--border)' : busy ? '#f59e0b' : 'var(--accent)';
  return (
    <g transform={`translate(${x} ${y})`} opacity={closed ? 0.85 : 1}>
      <path d="M0 14 L22 0 H118 L96 14 Z" fill={top} />
      <path d="M0 14 H96 V46 H0 Z" fill={front} />
      <path d="M96 14 L118 0 V32 L96 46 Z" fill={front} opacity="0.7" />
      <rect x="66" y="-18" width="24" height="18" rx="3" fill="var(--surface)" stroke="var(--text)" strokeWidth="1.6" />
      <rect x="70" y="-14" width="16" height="8" fill={closed ? 'var(--border)' : 'var(--primary)'} />
    </g>
  );
}

const LANES = [
  { y: 66, name: ['Counter 1', 'Server 1'], queue: 1 },
  { y: 176, name: ['Counter 2', 'Server 2'], queue: 4, busy: true },
  { y: 286, name: ['Counter 3', 'Server 3'], queue: 1 },
  { y: 396, name: ['Counter 4', 'Server 4'], queue: 0, closed: true },
];

export function SupermarketIllustration() {
  return (
    <IllustrationFrame
      label="Supermarket checkout lanes"
      description="A supermarket: shoppers enter, a floor manager directs them to open checkout counters, one counter is busy and one is closed."
      height={500}
      caption="The manager (3) sends each shopper (1) to an open counter (2), eases off the busy one (4), and sends nobody to the closed one (5)."
    >
      {(t) => (
        <>
          <rect width="800" height="500" fill="var(--surface)" />
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${i * 110 - 180} 500 L${i * 110 + 140} 0`} stroke="var(--border)" strokeWidth="1" />
          ))}
          {Array.from({ length: 5 }, (_, i) => (
            <path key={i} d={`M0 ${i * 110 + 40} H800`} stroke="var(--border)" strokeWidth="1" />
          ))}

          {/* Entrance and arriving shoppers */}
          <rect x="14" y="140" width="118" height="220" rx="14" fill="var(--primary-soft)" stroke="var(--primary)" strokeDasharray="6 5" />
          <text x="73" y="165" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--primary)">{t('Entrance', 'Clients')}</text>
          <Person x={48} y={206} color="#7c3aed" />
          <Cart x={66} y={204} />
          <Person x={48} y={266} color="#0ea5e9" />
          <Cart x={66} y={264} />
          <Person x={48} y={326} color="#ec4899" />
          <Cart x={66} y={324} />
          <text x="73" y="385" textAnchor="middle" fontSize="14" fill="var(--muted)">{t('Shoppers', 'Requests')}</text>
          <Badge x={128} y={146} n={1} />

          {/* Floor manager */}
          <ellipse cx="268" cy="296" rx="62" ry="16" fill="var(--primary-soft)" />
          <Person x={268} y={252} color="#6d28d9" scale={1.6} />
          <rect x="286" y="242" width="18" height="24" rx="2" fill="#fff" stroke="#6d28d9" strokeWidth="2" />
          <text x="268" y="330" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--text)">{t('Floor manager', 'Load balancer')}</text>
          <Badge x={240} y={196} n={3} />
          <path d="M140 262 H202" stroke="var(--primary)" strokeWidth="3" markerEnd="url(#sm-arrow)" />

          <defs>
            <marker id="sm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="var(--primary)" />
            </marker>
            <marker id="sm-arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="var(--danger)" />
            </marker>
          </defs>

          {LANES.map((lane, i) => (
            <g key={i}>
              {!lane.closed ? (
                <path d={`M322 250 C 380 250, 380 ${lane.y + 30}, 440 ${lane.y + 30}`} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeDasharray={lane.busy ? '7 6' : undefined} markerEnd="url(#sm-arrow)" />
              ) : (
                <>
                  <path d={`M322 270 C 380 290, 380 ${lane.y + 30}, 430 ${lane.y + 30}`} fill="none" stroke="var(--danger)" strokeWidth="2.5" strokeDasharray="6 6" />
                  <text x="385" y={lane.y + 24} fontSize="20" fontWeight="700" fill="var(--danger-text)">✗</text>
                </>
              )}
              {Array.from({ length: lane.queue }, (_, q) => (
                <Person key={q} x={462 + q * 27} y={lane.y + 24} color={['#10b981', '#0ea5e9', '#f97316', '#a855f7'][q % 4]} scale={0.82} />
              ))}
              {/* The cashier stands behind the counter, so the counter is drawn over their legs. */}
              {!lane.closed && <Person x={606} y={lane.y - 2} color="var(--primary-strong)" />}
              <Counter x={576} y={lane.y} closed={lane.closed} busy={lane.busy} />
              {lane.closed && (
                <g>
                  <rect x="588" y={lane.y - 34} width="66" height="22" rx="4" fill="var(--danger-fill)" />
                  <text x="621" y={lane.y - 19} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">CLOSED</text>
                </g>
              )}
              <text x="752" y={lane.y + 24} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text)">
                {t(lane.name[0], lane.name[1])}
              </text>
            </g>
          ))}
          <Badge x={700} y={66} n={2} />
          <Badge x={566} y={176} n={4} />
          <Badge x={578} y={396} n={5} />
          <text x="500" y="238" textAnchor="middle" fontSize="13" fill="var(--warn-text)" fontWeight="700">{t('Long queue', 'High load')}</text>
        </>
      )}
    </IllustrationFrame>
  );
}
