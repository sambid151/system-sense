import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

const CX = 370;
const CY = 235;
const at = (deg: number, r: number) => ({ x: CX + Math.cos((deg * Math.PI) / 180) * r, y: CY + Math.sin((deg * Math.PI) / 180) * r });

const GUESTS = [
  { deg: -90, color: '#7c3aed', name: 'Asha', node: 'Node A' },
  { deg: -18, color: '#0ea5e9', name: 'Ben', node: 'Node B' },
  { deg: 54, color: '#10b981', name: 'Chen', node: 'Node C' },
  { deg: 126, color: '#ec4899', name: 'Dev', node: 'Node D' },
  { deg: 198, color: '#f59e0b', name: 'Ema', node: 'Node E' },
];
const DISHES = ['🍛', '🥗', '🍲', '🍜', '🍣', '🥟', '🌮', '🍕', '🥘', '🍝', '🍱', '🥙'];

export function RoundTableIllustration() {
  return (
    <IllustrationFrame
      label="Guests around a round table with dishes around the rim, and a new guest pulling up a chair."
      caption="Dishes (2) sit around the table (1). Each guest (3) serves the dishes up to the next guest clockwise. A new guest (4) takes over only one neighbour's slice. One guest holding several chairs is a virtual node (5)."
    >
      {(t) => (
        <>
          <circle cx={CX} cy={CY} r="112" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          <path d={`M ${CX} ${CY} L ${at(20, 110).x} ${at(20, 110).y} A 110 110 0 0 1 ${at(54, 110).x} ${at(54, 110).y} Z`} fill="var(--accent)" opacity="0.35" />
          {DISHES.map((d, i) => {
            const p = at(-75 + i * 30, 90);
            return (
              <text key={i} x={p.x} y={p.y + 8} textAnchor="middle" fontSize="23">{d}</text>
            );
          })}
          <Caption x={CX} y={CY}>{t('Round table', 'Hash ring')}</Caption>
          <Badge x={CX - 60} y={CY + 28} n={1} />
          <Badge x={at(-45, 66).x} y={at(-45, 66).y} n={2} />

          {GUESTS.map((g) => {
            const p = at(g.deg, 175);
            return (
              <g key={g.name}>
                <Person x={p.x} y={p.y} color={g.color} scale={1.25} />
                <Caption x={p.x} y={p.y + 50} size={13}>{t(g.name, g.node)}</Caption>
              </g>
            );
          })}
          <Badge x={at(-90, 175).x + 34} y={at(-90, 175).y - 14} n={3} />

          <Person x={680} y={300} color="#059669" scale={1.5} />
          <rect x="655" y="330" width="50" height="10" rx="3" fill="#a16207" />
          <Caption x={680} y={370}>{t('New guest', 'New node')}</Caption>
          <Badge x={715} y={262} n={4} />
          <Arrow d={`M 650 300 C 600 330, 540 330, ${at(38, 122).x} ${at(38, 122).y}`} color="var(--accent)" dashed />
          <Caption x={590} y={352} size={13} color="var(--accent-strong)">{t('takes this slice only', 'only these keys move')}</Caption>

          <rect x="40" y="370" width="150" height="56" rx="10" fill="var(--surface-2)" stroke="var(--border)" />
          <Person x={70} y={395} color="#f59e0b" scale={0.7} />
          <Person x={110} y={395} color="#f59e0b" scale={0.7} />
          <Person x={150} y={395} color="#f59e0b" scale={0.7} />
          <Caption x={115} y={448} size={13}>{t('One guest, three chairs', 'Virtual nodes')}</Caption>
          <Badge x={190} y={372} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}
