import { Arrow, Badge, Caption, IllustrationFrame } from './kit';

/** A ship with watertight compartments, one of them flooded. Numbers match the mapping table. */
export function ShipIllustration() {
  return (
    <IllustrationFrame
      label="A ship divided into compartments: one is flooded through a leak, the others stay dry and the ship stays afloat."
      caption="A leak (1) floods one compartment of the ship (2). The walls keep the water in that section (4), so the others, including the most important one (3), stay dry and the ship stays afloat (5)."
    >
      {(t) => (
        <>
          <path d="M60 180 H740 L660 340 H150 Z" fill="var(--surface-2)" stroke="var(--primary)" strokeWidth="4" />
          <rect x="300" y="100" width="180" height="80" rx="8" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <rect x="350" y="60" width="36" height="40" fill="var(--primary)" />
          <Caption x={390} y={145}>{t('The ship', 'Your service')}</Caption>
          <Badge x={300} y={100} n={2} />

          {/* Compartment walls, then the water in the flooded one. */}
          <path d="M300 180 V340 M490 180 V340" stroke="var(--primary-strong)" strokeWidth="8" />
          <path d="M494 250 q20 -12 40 0 t40 0 t40 0 t40 0 t40 0 L660 336 H494 Z" fill="#38bdf8" opacity="0.75" />

          <Caption x={205} y={250}>{t('Compartment A', 'Checkout pool')}</Caption>
          <text x="205" y="300" textAnchor="middle" fontSize="30" fill="var(--accent-strong)">✓</text>
          <Badge x={100} y={200} n={3} />

          <Caption x={395} y={250} size={14}>{t('Dry cargo', 'Other features')}</Caption>
          <text x="395" y="300" textAnchor="middle" fontSize="30" fill="var(--accent-strong)">✓</text>

          <Caption x={585} y={220}>{t('Compartment B', 'Reports pool')}</Caption>
          <Badge x={505} y={200} n={4} />

          <path d="M722 232 l-30 18 26 6 -28 22" fill="none" stroke="var(--danger)" strokeWidth="4" />
          <Caption x={725} y={130} color="var(--danger)">{t('Leak', 'Slow dependency')}</Caption>
          <Badge x={770} y={180} n={1} />
          <Arrow d="M730 145 L712 222" color="var(--danger)" />

          <path d="M0 340 q40 -16 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 V460 H0 Z" fill="#38bdf8" opacity="0.35" />
          <Caption x={400} y={400}>{t('Still afloat', 'Other features keep working')}</Caption>
          <Badge x={240} y={394} n={5} />
        </>
      )}
    </IllustrationFrame>
  );
}
