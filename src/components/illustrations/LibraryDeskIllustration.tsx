import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

const COLORS = ['#7c3aed', '#10b981', '#0ea5e9', '#f59e0b', '#ec4899'];

export function LibraryDeskIllustration() {
  return (
    <IllustrationFrame
      label="A student with a small desk of five books, a distant library shelf, a return cart and an outdated edition."
      caption="The student (1) reaches to the desk (2) first. Only a miss means the walk to the shelves (3). A full desk sends one book back (4), and a copy left on the desk can go out of date (5)."
    >
      {(t) => (
        <>
          <Person x={90} y={220} color="#6d28d9" scale={1.8} />
          <Caption x={90} y={300}>{t('Student', 'Application')}</Caption>
          <Badge x={60} y={150} n={1} />

          <path d="M210 260 H430 L450 290 H230 Z" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2" />
          <path d="M235 290 V350 M440 290 V350" stroke="var(--accent)" strokeWidth="6" />
          {COLORS.map((c, i) => (
            <rect key={c} x={240 + i * 38} y={214 - (i % 2) * 8} width="28" height={46 + (i % 2) * 8} rx="3" fill={c} />
          ))}
          <Caption x={330} y={380}>{t('Desk: room for 5 books', 'Cache: small and fast')}</Caption>
          <Badge x={440} y={232} n={2} />

          <rect x="590" y="50" width="170" height="220" rx="8" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2" />
          {[0, 1, 2, 3].map((row) => (
            <g key={row}>
              {Array.from({ length: 9 }, (_, i) => (
                <rect key={i} x={600 + i * 17} y={64 + row * 52 + (i % 3) * 3} width="12" height={36 - (i % 3) * 3} rx="2" fill={COLORS[(i + row) % 5]} opacity="0.8" />
              ))}
              <path d={`M596 ${101 + row * 52} H754`} stroke="var(--primary)" strokeWidth="3" />
            </g>
          ))}
          <Caption x={675} y={295}>{t('Library shelves (10 min walk)', 'Database (slow)')}</Caption>
          <Badge x={752} y={56} n={3} />

          <rect x="600" y="350" width="90" height="42" rx="6" fill="var(--surface-2)" stroke="var(--muted)" />
          <circle cx="615" cy="398" r="7" fill="var(--muted)" />
          <circle cx="675" cy="398" r="7" fill="var(--muted)" />
          <rect x="622" y="332" width="46" height="14" rx="2" fill="#f59e0b" />
          <Caption x={645} y={428}>{t('Return cart', 'Eviction')}</Caption>
          <Badge x={702} y={348} n={4} />

          <rect x="240" y="80" width="56" height="70" rx="4" fill="var(--surface-2)" stroke="var(--warn)" strokeWidth="2.5" strokeDasharray="5 4" />
          <text x="268" y="122" textAnchor="middle" fontSize="13" fill="var(--warn-text)" fontWeight="700">2019</text>
          <Caption x={268} y={172} color="var(--warn)">{t('Old edition', 'Stale data')}</Caption>
          <Badge x={300} y={82} n={5} />

          <Arrow d="M125 230 C 160 200, 190 200, 225 228" color="var(--accent)" />
          <Arrow d="M460 240 C 510 190, 540 160, 580 150" color="var(--warn)" dashed />
          <Arrow d="M585 210 C 540 240, 520 262, 462 268" color="var(--primary)" />
          <Arrow d="M430 320 C 480 380, 530 375, 590 372" color="var(--muted)" dashed />
          <Caption x={512} y={150} color="var(--warn)" size={13}>{t('not on desk', 'miss')}</Caption>
          <Caption x={168} y={192} color="var(--accent-strong)" size={13}>{t('grab it', 'hit')}</Caption>
        </>
      )}
    </IllustrationFrame>
  );
}
