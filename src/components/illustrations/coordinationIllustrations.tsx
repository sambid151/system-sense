import { Arrow, Badge, Caption, IllustrationFrame, Person } from './kit';

/** Drawings for failure detection and leases. Numbers match each mapping table. */

const Card = ({ x, y, w, h, color = 'var(--primary)', fill = 'var(--surface-2)', dashed }: { x: number; y: number; w: number; h: number; color?: string; fill?: string; dashed?: boolean }) => (
  <rect x={x} y={y} width={w} height={h} rx="12" fill={fill} stroke={color} strokeWidth="2.5" strokeDasharray={dashed ? '7 6' : undefined} />
);

export function TrekCheckInIllustration() {
  return (
    <IllustrationFrame
      label="A trekking friend sends check-in texts; you watch the clock; a valley blocks the signal and a rescue may be called for nothing."
      caption="A friend on a trek (1) texts every hour. You watch the clock (2) and, past your limit, call rescue (3). A valley with no signal (4) can delay a text although they are fine, so the rescue goes out for nothing (5)."
    >
      {(t) => (
        <>
          <path d="M20 330 L150 120 L260 330 Z" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2" />
          <path d="M190 330 L330 160 L470 330 Z" fill="var(--accent-soft)" stroke="var(--accent-strong)" strokeWidth="2" />
          <Person x={150} y={92} color="#f59e0b" scale={1.2} />
          <Caption x={150} y={40} size={13}>{t('Friend on the trek', 'Node being watched')}</Caption>
          <Badge x={112} y={80} n={1} />

          <Card x={225} y={275} w={145} h={46} color="var(--warn)" fill="var(--surface)" />
          <Caption x={297} y={303} size={13} color="var(--warn)">{t('No signal here', 'Delay or pause')}</Caption>
          <Badge x={225} y={275} n={4} />

          <Card x={240} y={64} w={130} h={44} color="var(--primary)" fill="var(--surface)" />
          <Caption x={305} y={91} size={13}>{t('“All good”', 'Heartbeat')}</Caption>
          <Arrow d="M180 92 H235" />
          <Arrow d="M375 90 Q 470 90 520 170" dashed />

          <Person x={540} y={215} color="#6d28d9" scale={1.8} />
          <circle cx="600" cy="175" r="26" fill="var(--surface)" stroke="var(--primary)" strokeWidth="3" />
          <path d="M600 175 V158 M600 175 L614 182" stroke="var(--primary)" strokeWidth="3" />
          <Caption x={550} y={300}>{t('You, watching the clock', 'Failure detector')}</Caption>
          <Badge x={500} y={170} n={2} />

          <text x="710" y="130" textAnchor="middle" fontSize="54">🚁</text>
          <Caption x={710} y={180} size={14}>{t('Call rescue', 'Failover')}</Caption>
          <Badge x={750} y={80} n={3} />
          <Arrow d="M615 150 Q 650 110 675 110" color="var(--accent)" />

          <Card x={470} y={370} w={290} h={48} color="var(--danger)" fill="var(--surface)" />
          <Caption x={615} y={400} size={14} color="var(--danger)">{t('Rescue called for nothing', 'False positive')}</Caption>
          <Badge x={470} y={370} n={5} />
          <Arrow d="M370 318 Q 430 390 462 392" color="var(--danger)" dashed />
        </>
      )}
    </IllustrationFrame>
  );
}

export function HotelKeyIllustration() {
  return (
    <IllustrationFrame
      label="A hotel front desk issues numbered key cards; an oversleeping guest's older card is refused by the door."
      caption="A guest (1) holds a card from the front desk (2). They oversleep (4) past checkout, so a new guest gets a newer card (3). The door checks the card number (5) and refuses the older one."
    >
      {(t) => (
        <>
          <Person x={90} y={150} color="#f59e0b" scale={1.6} />
          <Card x={115} y={150} w={56} h={36} color="var(--warn)" fill="var(--surface)" />
          <Caption x={143} y={174} size={14} color="var(--warn)">#33</Caption>
          <Caption x={100} y={232}>{t('Guest with a card', 'Client A, lease')}</Caption>
          <Badge x={50} y={105} n={1} />

          <Person x={400} y={90} color="#6d28d9" scale={1.6} />
          <rect x="320" y="118" width="160" height="52" rx="8" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="3" />
          <Caption x={400} y={198}>{t('Front desk', 'Lock service')}</Caption>
          <Badge x={320} y={118} n={2} />
          <Arrow d="M315 135 H185" />
          <Arrow d="M485 135 H615" color="var(--accent)" />

          <Person x={700} y={150} color="#059669" scale={1.6} />
          <Card x={625} y={150} w={56} h={36} color="var(--accent)" fill="var(--surface)" />
          <Caption x={653} y={174} size={14} color="var(--accent-strong)">#34</Caption>
          <Caption x={690} y={232}>{t('Next guest', 'Client B, token 34')}</Caption>
          <Badge x={750} y={110} n={3} />

          <text x="100" y="295" textAnchor="middle" fontSize="44">😴</text>
          <Caption x={100} y={335}>{t('Oversleeps', 'Paused process')}</Caption>
          <Badge x={60} y={260} n={4} />

          <rect x="340" y="240" width="120" height="180" rx="8" fill="var(--surface-2)" stroke="var(--text)" strokeWidth="3" />
          <rect x="356" y="290" width="44" height="34" rx="6" fill="var(--surface)" stroke="var(--primary)" strokeWidth="2.5" />
          <text x="378" y="313" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--primary)">≥34</text>
          <circle cx="440" cy="340" r="6" fill="var(--text)" />
          <Caption x={400} y={445}>{t('Door checks the number', 'Storage checks token')}</Caption>
          <Badge x={340} y={240} n={5} />

          <Arrow d="M150 300 H330" color="var(--danger)" dashed />
          <Caption x={240} y={288} size={13} color="var(--danger)">{t('#33 refused', 'stale write rejected')}</Caption>
          <Arrow d="M650 240 Q 600 330 468 330" color="var(--accent)" />
          <Caption x={600} y={355} size={13} color="var(--accent-strong)">{t('#34 opens', 'write accepted')}</Caption>
        </>
      )}
    </IllustrationFrame>
  );
}
