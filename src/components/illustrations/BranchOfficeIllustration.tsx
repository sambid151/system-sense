import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

function Building({ x, y, w, color }: { x: number; y: number; w: number; color: string }) {
  return (
    <g>
      <path d={`M${x - 8} ${y} L${x + w / 2} ${y - 32} L${x + w + 8} ${y} Z`} fill={color} />
      <rect x={x} y={y} width={w} height="86" fill="var(--surface-2)" stroke={color} strokeWidth="2.5" />
    </g>
  );
}

function Board({ x, y, version, color }: { x: number; y: number; version: string; color: string }) {
  return (
    <g>
      <rect x={x} y={y} width="78" height="52" rx="4" fill="#fff" stroke={color} strokeWidth="3" />
      <text x={x + 39} y={y + 22} textAnchor="middle" fontSize="12" fill="#1c1530">Price list</text>
      <text x={x + 39} y={y + 42} textAnchor="middle" fontSize="18" fontWeight="800" fill={color}>{version}</text>
    </g>
  );
}

export function BranchOfficeIllustration() {
  return (
    <IllustrationFrame
      label="A head office couriers updated price lists to two branches. One branch has the new list and one is still waiting."
      caption="Head office (1) takes every change and couriers copies (3) to the branches (2). Until the courier arrives, a branch shows the old list, so you see stale information (4). Asking head office just after your own change avoids that (5)."
    >
      {(t) => (
        <>
          <Building x={320} y={70} w={160} color="#7c3aed" />
          <Board x={361} y={86} version="v2" color="#7c3aed" />
          <Caption x={400} y={180}>{t('Head office', 'Leader database')}</Caption>
          <Badge x={492} y={62} n={1} />

          <Building x={70} y={300} w={150} color="#10b981" />
          <Board x={106} y={316} version="v2" color="#059669" />
          <Caption x={145} y={412}>{t('Branch A (updated)', 'Follower 1')}</Caption>
          <Badge x={226} y={292} n={2} />

          <Building x={580} y={300} w={150} color="#f59e0b" />
          <Board x={616} y={316} version="v1" color="#b45309" />
          <Caption x={655} y={412}>{t('Branch B (waiting)', 'Follower 2')}</Caption>

          <Arrow d="M320 150 C 240 180, 190 220, 165 262" color="var(--accent)" />
          <Arrow d="M480 150 C 570 180, 620 220, 645 262" color="var(--warn)" dashed />
          <g transform="translate(548 176)">
            <rect x="0" y="0" width="54" height="30" rx="4" fill="#f59e0b" />
            <rect x="54" y="9" width="22" height="21" rx="3" fill="#b45309" />
            <circle cx="14" cy="34" r="7" fill="var(--text)" />
            <circle cx="62" cy="34" r="7" fill="var(--text)" />
          </g>
          <Caption x={640} y={170} size={13} color="var(--warn)">{t('courier still driving', 'replication lag')}</Caption>
          <Badge x={545} y={170} n={3} />

          <Person x={520} y={350} color="#ec4899" scale={1.4} />
          <Arrow d="M536 345 H 572" color="var(--danger)" />
          <Caption x={510} y={412} size={13} color="var(--danger)">{t('reads old list', 'stale read')}</Caption>
          <Badge x={488} y={352} n={4} />

          <Arrow d="M505 315 C 470 260, 440 230, 420 200" color="var(--accent)" dashed />
          <Caption x={380} y={270} size={13} color="var(--accent-strong)">{t('just changed it? ask head office', 'read-your-writes')}</Caption>
          <Badge x={250} y={265} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}
